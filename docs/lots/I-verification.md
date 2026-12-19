# Lot I : vérification

**Dossiers** : `tests/parcours/`, corrections ciblées ailleurs, en prévenant le lot H.
Se mettre à la place des agents du jury, qui cherchent du faux, puis d'un juge pressé. **De préférence une session neuve, qui n'a rien construit.**

## À faire
1. **Parcours en ligne**, navigation privée, ordinateur et téléphone : QR code, raconter, facture, proposition, bureau, carte, message du lundi.
2. **Chasse au faux** : montant écrit en dur, faux délai, bouton mort, réponse de secours déguisée, page qui marche seulement pour les cas de référence. Essayer 10 autres arrêts au hasard.
3. **Chiffres** : chaque nombre affiché, dans le README ou dans le pitch, retrouvé dans un script.
4. **Mauvais usages** : micro refusé, phrase absurde, client mécontent, double appui, réseau coupé, deux visiteurs en même temps, limite d'appels atteinte.
5. **Sécurité** : aucune clé dans le code ni dans l'historique Git, aucune donnée interne sur la page du QR code, routes validées.
6. **Traces** : commits à la seule identité de leurs auteurs, outils cités seulement dans `ORCHESTRATION.md`.
7. Lancer `python3 scripts/check_submission.py --url <URL>`.

## Terminé quand
- [ ] Liste des problèmes triée : bloquant, gênant, plus tard. Aucun bloquant restant
- [ ] Chaque correction revérifiée sur le site en ligne, pas seulement en local
