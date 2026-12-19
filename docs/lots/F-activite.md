# Lot F : vue d'activité

**Dossiers** : `app/activite/`, `composants/activite/`, `lib/tournees/`, `tests/tournees/`
Remplace le tableau Excel du planificateur. Hors comptabilité.

## À faire
1. **Carte plein écran** du 1er au 5 décembre, bouton Paris / Lyon / Tout, choix du jour. Un point par arrêt, une couleur par technicien, les urgences ressortent.
   Fond de carte libre, sans clé exposée. Position approchée : le dire au survol.
2. **À côté, ce qui demande une décision**, trié par importance :
   - pièce attendue alors qu'elle est en magasin : « La pièce est à Gennevilliers. Planifier le retour ? » ;
   - arrêts voisins à regrouper ;
   - intervention finie que personne n'a racontée ;
   - panne qui vient d'arriver du standard.
3. **`proposerRegroupements`** : même quartier, jours différents ou techniciens différents. Respecter : P1 jamais retardée, spécialité du technicien, pièce disponible,
   trois à quatre arrêts par jour, créneaux sans chevauchement. Expliquer chaque proposition en une phrase et compter les **passages évités**, pas des heures ni des euros.
4. **Accepter** met à jour la carte, la tournée du technicien et le créneau annoncé par le standard.
5. **En direct** : une intervention racontée sur le téléphone change sur la carte en moins de 3 s. C'est l'instant fort de la démo.

## Terminé quand
- [ ] Les 190 arrêts sont visibles, fluides sur un ordinateur ordinaire
- [ ] Les interventions dont la pièce est en magasin sont trouvées par le calcul : au plus 17 à la fois après réservation des autres retours (`scripts/details_caches.py`)
- [ ] Aucun regroupement ne casse une contrainte : testé sur les cinq jours
- [ ] Accepter un regroupement se voit aussi sur la page du technicien
