# Le site du cabinet et Diétia

Un seul site, servi par un seul Worker Cloudflare (`dietia`).

| Adresse | Ce qu'on y trouve | Qui entre |
| --- | --- | --- |
| `/` | La vitrine : consultations, tarifs, plan, formulaire | tout le monde |
| `/mentions-legales`, `/confidentialite` | Les textes obligatoires | tout le monde |
| `/gestion` | Diétia : agenda, dossiers, plans, honoraires, messages | mot de passe et code du téléphone |

## Où sont les données

| Quoi | Où |
| --- | --- |
| Dossiers, rendez-vous, plans, honoraires | Dans **un seul navigateur, sur un seul ordinateur**, chiffrés. Ils ne sont jamais envoyés au serveur. |
| Messages du formulaire | Sur le serveur, dans l'Union européenne, chiffrés. Effacés après douze mois. |
| Mot de passe, clé du téléphone, codes de secours, sessions | Au même endroit, en empreintes ou chiffrés. |
| Journal des accès | Au même endroit, en clair : dates, gestes, type de navigateur. Aucune adresse IP. |

Ce que cela implique :

- Sur un autre ordinateur, ou dans un autre navigateur, Diétia s'ouvre vide. On y apporte ses dossiers avec une sauvegarde.
- Effacer les données du navigateur efface les dossiers. Seule une sauvegarde les fait revenir.
- Aucun hébergement de dossiers en ligne n'est prévu. Pour en ajouter un, il faudrait un hébergeur certifié « données de santé » (article L. 1111-8 du Code de la santé publique).

## Mettre en service

1. **Vérifier l'identité** dans `src/cabinet/practice.ts` : nom, RPPS, SIRET, adresse, téléphone, e-mail, horaires, tarifs, diplômes. Remplacer `bookingUrl`, qui ouvre pour l'instant l'accueil de Doctolib et non la fiche du cabinet. Remplir `mediator` (le médiateur de la consommation, obligatoire).
2. **Envoyer sur `main`.** Cloudflare construit et publie le site. La vitrine marche tout de suite. `/gestion` reste fermée et le formulaire invite à téléphoner, tant que l'étape 3 n'est pas faite.
3. **Poser les deux secrets.** Depuis un terminal :

   ```
   npx wrangler login --device
   npm run secrets
   ```

   Ou sans terminal relié à Cloudflare : `npm run secrets -- --afficher`, puis, dans le tableau de bord Cloudflare, Workers & Pages → `dietia` → Settings → Variables and Secrets → Add. Choisir le type « Secret », ajouter `GESTION_MASTER_KEY` et `GESTION_SETUP_CODE`, puis Deploy.
4. **Ranger la clé maîtresse** dans un gestionnaire de mots de passe. Si elle est perdue ou remplacée, ni les dossiers, ni leurs sauvegardes, ni les messages ne se rouvrent.
5. **Ouvrir `/gestion`** : saisir le code d'installation, scanner le code avec une application d'authentification, choisir un mot de passe, imprimer les huit codes de secours.

## Au quotidien

**Sauvegarder.** RGPD & sécurité → « Télécharger une sauvegarde ». Le fichier est chiffré et ne s'ouvre que dans Diétia, avec la même clé maîtresse. Le garder ailleurs que sur l'ordinateur du cabinet.

**Téléphone oublié.** Sur la page de connexion, « Utiliser un code de secours ».

**Téléphone changé ou mot de passe perdu.** `npm run secrets` pose un nouveau code d'installation, sans toucher à la clé maîtresse. `/gestion` propose alors de refaire l'étape 5. Les dossiers et les messages restent.

**Changer d'adresse, par exemple pour un nom de domaine.** Le navigateur range les dossiers par adresse de site : à la nouvelle, Diétia paraîtra vide.

1. À l'ancienne adresse, télécharger une sauvegarde.
2. Rattacher le domaine au Worker, corriger `siteUrl` dans `src/cabinet/practice.ts`, publier.
3. À la nouvelle adresse, se connecter puis choisir « Restaurer une sauvegarde ».

## Où changer quoi

| Pour changer | Fichier |
| --- | --- |
| Identité, horaires, tarifs, sujets du formulaire | `src/cabinet/practice.ts` |
| Textes de la vitrine | `src/site/Home.tsx`, `src/site/Legal.tsx` |
| Motifs de consultation | `src/cabinet/reasons.ts` |
| Photo de l'accueil et des liens partagés | `public/images/portrait-dieteticienne.jpg` |
| Icône | `public/icon.svg` et `public/icon-180.png` |
| Couleurs et caractères | `src/site/site.css` (vitrine), `src/styles/tokens.css` (Diétia et sa connexion) |
| Aliments et valeurs nutritionnelles | `src/gestion/model/foods.ts` |
| Plan du quartier, après un déménagement | `coordinates` dans `practice.ts`, puis `npm run map`. Le texte « Venir au cabinet » est dans `src/site/Home.tsx`. |
| Durée des sessions, blocage après des échecs | `src/worker/policy.ts` et `src/gestion/session/rules.ts` |
| En-têtes de sécurité | `public/_headers` (vitrine), `src/worker/headers.ts` (le reste) |

## Ce que la sécurité couvre

- **Diétia n'a pas d'adresse publique.** Son code est embarqué dans le Worker, qui ne l'envoie qu'à une session ouverte.
- **Deux preuves pour entrer** : le mot de passe et un code à usage unique du téléphone. Cinq échecs bloquent quinze minutes, puis le double à chaque série, jusqu'à vingt-quatre heures.
- **Une session se ferme** après trente minutes sans activité, et au bout de dix heures dans tous les cas.
- **Aucun service extérieur**, ni sur la vitrine ni dans Diétia. Le navigateur a l'ordre de refuser tout script, style ou image venu d'ailleurs, et tout script écrit dans la page.
- **Le serveur n'accepte d'écriture que depuis le site lui-même**, avec une taille, un format et une cadence limités.
- **Les adresses de prévisualisation de Cloudflare sont coupées** (`preview_urls`) : elles gardaient en ligne l'ancienne version, qui s'ouvrait sans mot de passe.

## Ce qu'elle ne couvre pas

- **Un ordinateur piraté, ou laissé ouvert pendant une session.** Verrouiller l'écran en quittant le bureau.
- **Les comptes Cloudflare et GitHub.** Qui les tient peut modifier le site, lire les messages et rouvrir l'installation. Y activer la double authentification.
- **Cloudflare lui-même**, qui garde la clé maîtresse dans les secrets du Worker. Le chiffrement protège d'une copie de la base, pas de l'hébergeur.
- **La perte de l'ordinateur sans sauvegarde.**

## Comment c'est construit

`scripts/build.mjs` fabrique deux moitiés étanches : `dist/`, que tout le monde peut lire, et `build/private.js`, qui contient Diétia et que seul le Worker peut servir.

| Dossier | Rôle |
| --- | --- |
| `src/cabinet/` | Ce que la vitrine, Diétia et le serveur savent en commun du cabinet |
| `src/site/` | La vitrine, écrite en HTML une fois pour toutes. Elle fonctionne sans JavaScript. |
| `src/access/` | Les pages devant Diétia : connexion, installation, fermeture |
| `src/gestion/` | Diétia. Les règles sont dans `model/`, le coffre chiffré dans `store/`. |
| `src/ui/`, `src/styles/` | Les icônes, et l'habillage commun à Diétia et à ses pages de connexion |
| `src/worker/` | Le serveur. `index.ts` trie les demandes, `vault.ts` garde le compte, les sessions et les messages. |
| `database/schema.sql` | Un brouillon PostgreSQL de la première version. Rien ne l'utilise. |

## Commandes

Il faut Node 22.19 ou plus récent. Les versions des dépendances sont figées dans `bun.lock` : `npx bun install --frozen-lockfile`.

```
npm run secrets -- --local   une fois, avant le premier npm run dev
npm run dev                  le site complet, sur http://localhost:8787
npm run build                construit dist/ et build/
npm run typecheck            vérifie les types
npm test                     les règles et les calculs
npm run test:worker          le vrai Worker, sur une base vide (après npm run build)
```
