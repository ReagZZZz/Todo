/** Règles de durée et de blocage, sans horloge ni base : tout se teste avec un temps fourni. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const SESSION_IDLE_MS = 30 * MINUTE;
export const SESSION_MAX_MS = 10 * HOUR;

export function sessionAlive(session: { createdAt: number; seenAt: number }, now: number): boolean {
  const age = now - session.createdAt;
  return age >= 0 && age < SESSION_MAX_MS && now - session.seenAt < SESSION_IDLE_MS;
}

export interface FailureState {
  failures: number;
  series: number;
  lastAt: number;
  lockedUntil: number;
}

export const NO_FAILURES: FailureState = { failures: 0, series: 0, lastAt: 0, lockedUntil: 0 };

const FAILURES_PER_SERIES = 5;

/** Cinq échecs bloquent 15 minutes, les cinq suivants 30 minutes, puis le double, 24 h au plus. */
export function registerFailure(state: FailureState, now: number, limit = FAILURES_PER_SERIES): FailureState {
  const base = now - Math.max(state.lastAt, state.lockedUntil) > DAY ? NO_FAILURES : state;
  const failures = base.failures + 1;
  if (failures < limit) return { ...base, failures, lastAt: now };
  return {
    failures: 0,
    series: base.series + 1,
    lastAt: now,
    lockedUntil: now + Math.min(15 * MINUTE * 2 ** base.series, DAY),
  };
}

export const remainingLock = (state: FailureState, now: number): number => Math.max(0, state.lockedUntil - now);

/**
 * Regroupe les tentatives d'un même client. En IPv6 un abonné dispose de tout un /64 :
 * compter adresse par adresse lui offrirait des milliards d'essais.
 */
export function clientBucket(ip: string | null): string {
  if (!ip) return 'inconnu';
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return mapped[1];
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `${groups.slice(0, 4).join(':')}::/64`;
}
