import { afterEach, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

/** Le script tourne dans un projet jetable, avec un faux wrangler qui note ce qu'on lui envoie. */
let project: string;
const at = (...parts: string[]) => path.join(project, ...parts);
const run = (...args: string[]) => spawnSync(process.execPath, [at('scripts/secrets.mjs'), ...args], { encoding: 'utf8' });
const wrangler = (existing: string[] | null) =>
  writeFileSync(
    at('node_modules/wrangler/bin/wrangler.js'),
    `const { appendFileSync, readFileSync } = require('node:fs');
     const command = process.argv.slice(2).join(' ');
     if (${existing === null}) { console.error('Not logged in.'); process.exit(1); }
     if (command === 'secret list') console.log(${JSON.stringify(JSON.stringify((existing ?? []).map((name) => ({ name, type: 'secret_text' }))))});
     else appendFileSync(${JSON.stringify(at('envoi.jsonl'))}, JSON.stringify({ command, input: readFileSync(0, 'utf8') }) + '\\n');`
  );
const sent = () => (existsSync(at('envoi.jsonl')) ? readFileSync(at('envoi.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line)) : []);

beforeEach(() => {
  project = mkdtempSync(path.join(tmpdir(), 'secrets-'));
  mkdirSync(at('scripts'));
  mkdirSync(at('node_modules/wrangler/bin'), { recursive: true });
  copyFileSync(new URL('../../scripts/secrets.mjs', import.meta.url), at('scripts/secrets.mjs'));
});
afterEach(() => rmSync(project, { recursive: true }));

describe('secrets en ligne', () => {
  test('une première fois, pose la clé maîtresse et le code, et montre les deux', () => {
    wrangler([]);
    const { status, stdout } = run();
    assert.equal(status, 0);
    const [{ command, input }] = sent();
    const { GESTION_MASTER_KEY: key, GESTION_SETUP_CODE: code } = JSON.parse(input);
    assert.equal(command, 'secret bulk');
    assert.match(key, /^[\w-]{43}$/);
    assert.match(code, /^[0-9a-z]{5}(-[0-9a-z]{5}){3}$/);
    assert.ok(stdout.includes(key) && stdout.includes(code));
  });

  test('ensuite, ne touche plus jamais à la clé maîtresse', () => {
    wrangler(['GESTION_MASTER_KEY', 'GESTION_SETUP_CODE']);
    const { stdout } = run();
    const secrets = JSON.parse(sent()[0].input);
    assert.deepEqual(Object.keys(secrets), ['GESTION_SETUP_CODE']);
    assert.ok(stdout.includes(secrets.GESTION_SETUP_CODE));
  });

  test('sans accès à Cloudflare, n’envoie rien et ne montre aucun secret', () => {
    wrangler(null);
    const { status, stdout, stderr } = run();
    assert.equal(status, 1);
    assert.deepEqual(sent(), []);
    assert.equal(stdout, '');
    assert.match(stderr, /wrangler login/);
  });
});

test('--afficher montre deux secrets neufs sans rien envoyer', () => {
  wrangler(null);
  const [first, second] = [run('--afficher').stdout, run('--afficher').stdout];
  assert.match(first, /[\w-]{43}/);
  assert.notEqual(first, second);
  assert.deepEqual(sent(), []);
});

test('--local écrit .dev.vars, puis n’y change que le code', () => {
  assert.equal(run('--local').status, 0);
  const read = () => Object.fromEntries(readFileSync(at('.dev.vars'), 'utf8').trim().split('\n').map((line) => line.split(/=(.*)/).slice(0, 2)));
  const before = read();
  assert.match(before.GESTION_MASTER_KEY, /^[\w-]{43}$/);
  assert.equal(before.DATA_JURISDICTION, '');
  writeFileSync(at('.dev.vars'), `${readFileSync(at('.dev.vars'), 'utf8')}AUTRE=garde\n`);
  run('--local');
  const after = read();
  assert.equal(after.GESTION_MASTER_KEY, before.GESTION_MASTER_KEY);
  assert.notEqual(after.GESTION_SETUP_CODE, before.GESTION_SETUP_CODE);
  assert.equal(after.AUTRE, 'garde');
});
