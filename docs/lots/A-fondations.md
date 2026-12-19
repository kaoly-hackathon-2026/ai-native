# Lot A : fondations

**Dossiers** : racine du projet, `app/layout.tsx`, `app/page.tsx`, `app/api/etat`, `app/api/evenements`, `lib/types.ts`, `lib/donnees.ts`, `lib/etat.ts`, `scripts/generer_donnees.py`, `donnees/`
**Débloque tout le monde** : viser un premier déploiement tout de suite, puis enrichir.

## À faire
1. Projet Next.js et **mise en ligne immédiate** d'une page vide. Pousser, pour que les autres lots partent de là.
2. `lib/types.ts` : copie exacte du contrat.
3. `scripts/generer_donnees.py` : clients, machines, contrats, techniciens, pièces, 190 arrêts, historique par machine et par client. Réutiliser les lectures de
   `scripts/audit_donnees.py` : dédoublonnage, `date_mixte`, nombres français, rattachement du contrat à l'appareil. Ne charger en entier que ce qui sert.
4. **Position des clients** : service public `data.geopf.fr/geocodage`, une fois, résultat enregistré. Les adresses sont inventées : n'accepter une réponse que si
   le code postal est le bon et le score d'au moins 0,8. Sinon, centre du code postal, léger décalage stable et `positionApprochee: true`.
5. `jeton` de machine : aléatoire, stable d'une génération à l'autre, impossible à déduire de l'identifiant.
6. `lib/etat.ts` et les deux routes, avec espaces de démo. Valider chaque événement reçu.
7. Variables de couleur, police et espacement dans un seul fichier, à remplir par le mood board.
8. `.env.example` avec les noms des variables, sans valeur.

## Terminé quand
- [ ] L'URL publique s'ouvre en navigation privée, sur ordinateur et téléphone
- [ ] Les trois cas de référence se lisent par `lib/donnees.ts`, accents et dates justes
- [ ] 4 152 clients de Paris, 1 229 de Lyon, 28 580 machines et 190 arrêts retrouvés, ou l'écart est expliqué
- [ ] Un événement posté sur un téléphone avec `?demo=scene` apparaît sur l'ordinateur en moins de 3 s
- [ ] `npm run verifier` passe
