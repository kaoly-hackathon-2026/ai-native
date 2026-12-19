# Lot D : voix

**Dossiers** : `lib/voix/`, `app/api/raconter/`, `app/api/transcrire/`, `tests/voix/`

## À faire
1. **`transcrire`** : audio d'iPhone (mp4) et d'Android (webm) vers du texte français. Fournisseur selon la clé disponible, isolé dans un seul fichier.
   Lui donner le vocabulaire utile : marques, types de machines, libellés de pièces.
2. **`comprendre`** : texte + contexte de l'arrêt (client, machines du client, pièces compatibles, pièce attendue) vers un `CompteRendu`, par sortie structurée validée.
   - Choisir les références **uniquement** dans la liste fournie. Sinon `ref: null` et la citation exacte.
   - Ne rien inventer : durée non dite = `null`. « Trois quarts d'heure » = 45.
   - **Une seule question**, la plus utile, seulement si la réponse change la facture ou la machine.
3. **`POST /api/raconter`** : comprendre, appeler le moteur (B), renvoyer compte rendu et facture. N'enregistre qu'après confirmation du technicien.
   Réponse en réparation possible : le technicien répond à la question, on complète le même compte rendu.
4. **Jeu d'essai** : 25 phrases parlées écrites à partir de vrais comptes rendus. Argot, hésitations, « euh », deux pièces, deux machines, client absent, pièce manquante, phrase hors sujet.
   Mesurer la part de bonnes pièces, durées, résultats, et le temps de réponse. Écrire les résultats dans `tests/voix/resultats.md`, échecs compris.
5. Panne du fournisseur ou refus du modèle : erreur claire, jamais un faux compte rendu.

## Terminé quand
- [ ] « Bon, la pompe était morte, je l'ai changée, j'y ai passé trois quarts d'heure, ça refait des glaçons » donne le cas PLAN-2026-0012
- [ ] « J'ai changé la pièce » pose la bonne question au lieu de deviner
- [ ] Au moins 23 phrases sur 25 justes, aucune référence inventée
- [ ] Réponse complète en moins de 5 s sur le site en ligne, mesurée sur 10 essais
