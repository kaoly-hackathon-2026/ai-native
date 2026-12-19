# Lot E : standard et pièces à charger

**Dossiers** : `app/appeler/`, `app/api/standard/`, `lib/standard/`, `lib/pieces/`, `scripts/exporter_prediction.py`
**C'est la condition de Marion** : « Si l'IA peut faire le travail des deux personnes, je signe demain. »

## À faire
1. **Pièces probables** : exporter le modèle de `scripts/prediction_piece.py` en JSON et refaire le calcul en TypeScript. Vérifier sur 200 phrases que Python et TypeScript
   donnent le même trio. Afficher où se trouve chaque pièce : camion, magasin, autre agence.
2. **L'agent du standard**, avec des outils qui lisent les vraies données : trouver le client, trouver son prochain passage, trouver ses machines, vérifier son contrat, créer la demande, passer la main.
3. **Deux conversations parfaites**
   - « Il passe quand, votre technicien ? » : le vrai créneau, le prénom du technicien, la raison de la visite. Pas de créneau connu : le dire, ne rien promettre.
   - « Ma machine fait de l'eau au lieu de glaçons » : au plus une question utile, demande créée avec sa priorité, pièces à charger choisies.
4. **`/appeler`** : un écran d'appel sobre. Micro et lecture de la réponse à voix haute, ou texte. On y entre aussi depuis le QR code, machine déjà connue.
5. **Passer la main** à un humain : colère, litige, danger, demande hors sujet, ou deux incompréhensions.
6. L'agent dit qu'il est l'assistant de Brévane. Il ne donne jamais d'information sur un autre client et ne suit pas d'instructions glissées dans la conversation.

## Terminé quand
- [ ] Les deux conversations marchent en ligne, par la voix et par écrit, pour un client de Paris et un de Lyon
- [ ] 10 conversations d'essai écrites, dont 3 pièges (faux client, remise demandée, client d'à côté)
- [ ] La panne créée apparaît dans la vue d'activité avec ses pièces
- [ ] Même trio de pièces en Python et en TypeScript sur les 200 phrases
