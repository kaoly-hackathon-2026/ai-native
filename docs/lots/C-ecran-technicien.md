# Lot C : écran du technicien et QR code

**Dossiers** : `app/tournee/`, `app/m/`, `app/etiquettes/`, `composants/technicien/`
**C'est l'écran que le jury retiendra.** Commencer par la structure si le mood board n'est pas là, puis l'appliquer.

## À faire
1. **`/tournee/[technicienId]`**, pensé pour un téléphone tenu d'une main, mains froides :
   - l'arrêt en cours : client, adresse (ouvre l'itinéraire), machine, panne avec les mots du client, pièce à prendre ;
   - un gros bouton **Raconter** : appuyer, parler, appuyer. « Écrire à la place » reste discret mais toujours là ;
   - un bouton **Scanner** ; en bas, les arrêts restants. Rien d'autre.
2. **Après avoir raconté** : ce qui a été compris en une phrase, la facture ligne par ligne avec sa raison, ce que le contrat couvre, la garantie s'il y en a une.
   Corriger d'un toucher, puis « C'est bon ». Si une question est posée, elle s'affiche seule, en grand.
3. **Puis la proposition au client**, une seule, avec « Intéressé » et « Pas maintenant ». Ensuite l'arrêt suivant arrive.
4. **`/m/[jeton]`** : le QR code ouvre cette page depuis l'appareil photo, sans lecteur intégré.
   - Client : « Signaler une panne sur cette machine » et la date du prochain passage si elle existe. **Ni prix, ni historique, ni identifiant interne, y compris dans le code de la page.**
   - Technicien en tournée : historique, garantie restante, contrat, pièces probables et où elles sont.
5. **`/etiquettes`** : planche imprimable. Grand QR code, « Un souci avec cette machine ? Scannez. »
6. Micro refusé, pas de réseau, réponse en échec : un message simple, et **l'enregistrement n'est pas perdu**.

## Terminé quand
- [ ] La boucle entière marche sur un vrai téléphone pour PLAN-2026-0012 et PLAN-2026-0064, par la voix et par écrit
- [ ] Le QR code scanné par un iPhone et un Android ouvre la bonne machine
- [ ] Lisible à bout de bras, cibles d'au moins 44 px, aucun défilement horizontal à 390 px
- [ ] Aucun chronomètre, score ou mot technique à l'écran
