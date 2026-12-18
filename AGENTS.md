# Règles du dépôt — WARLIKE ONE

## Ce dépôt

Un jeu qui tourne sur WarLike Engine : la page d'accueil (`index.html`, `src/shell.js`) intègre le lecteur du moteur dans un cadre. `classic.html` est l'ancienne version three.js, gardée pour référence. Le site publié est le dossier `dist/` produit par Vite.

## Avant de proposer un changement

```sh
npm install
npm test
npm run build
```

## Interdit ici

- Recopier dans ce dépôt des règles de jeu, un personnage ou un HUD qui vivent dans WarLike Engine : le jeu est celui du moteur, la page l'intègre.
- Accepter un message (`postMessage`) d'une autre origine que celle de WarLike Engine, ou intégrer un autre site dans le cadre : la politique n'admet que WarLike Engine (cadre, scène, script) et WarLike Asset Stores (modèles).
- Présenter `classic.html` comme la version courante du jeu.
- Ajouter une ressource (modèle, son, portrait) sans en avoir les droits ; la provenance se note à côté du fichier (WL-REPO-004).
- Mettre un fichier à publier ailleurs que là où Vite le prend : `public/` est copié tel quel dans `dist/`, `_headers` compris.
- Modifier la table d'import de `classic.html` sans mettre à jour son empreinte dans `public/_headers` (`npm test` le signale) ; charger une bibliothèque depuis un autre site (WL-WEB-004).

## Autorisations

- Travail sur branche dédiée ; cinq pull requests ouvertes au plus (WL-PR-005).
- Ouvrir une PR, fusionner, modifier `main`, déployer ou toucher à Cloudflare : autorisation explicite du propriétaire (WL-PR-006).

## Règles communes

Ce dépôt suit la bible de production WarLike (dépôt `WarLike-Bible-`). Quand les capacités changent, le README et la version changent dans la même PR (WL-WORK-004).
