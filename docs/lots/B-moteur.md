# Lot B : moteur

**Dossiers** : `lib/moteur/`, `tests/moteur/`, `scripts/generer_cas_facture.py`
**Démarre sans attendre A** : fonctions pures, sans réseau, sans écran, sans modèle. En cas de doute sur un type, `contrat.md` décide.

## À faire
1. **`calculerFacture`** : traduire les règles de `data/documents/conditions_contrats_2026.md` et `grille_tarifaire_2026.md`, déjà rejouées dans `scripts/audit_donnees.py`.

   | | Hors contrat | Essentiel | Confort | Premium |
   |---|---|---|---|---|
   | Dépannage, déplacement (79 € Paris, 69 € Lyon) | dû | inclus | inclus | inclus |
   | Dépannage, main-d'œuvre (92 €/h, 86 €/h) | due | due | incluse | incluse |
   | Pièces | dues | dues | dues | incluses |
   | Retour, déplacement | jamais | jamais | jamais | jamais |
   | Retour, main-d'œuvre | due | incluse | incluse | incluse |
   | Client absent, déplacement | dû | inclus | inclus | inclus |
   | Contrôle d'étanchéité (145 €, 135 €) | dû | inclus | inclus | inclus |

   Main-d'œuvre par demi-heure entamée, une heure minimum. Ce qui est inclus va dans `couvert`, pour montrer pourquoi c'est à 0 €. TVA à 20 %.
   Contrat actif **à la date de la visite** et lié **à l'appareil**. Durée inconnue, pièce sans référence ou appareil inconnu : `aVerifier`, jamais une supposition muette.
2. **`verifierGarantie`** : durées de `garanties_fabricants.md`, consommables exclus, 60 jours pour demander, pièce au prix d'achat + 65 €. Sans date de mise en service : non vérifiable.
3. **`choisirProposition`** : une seule, dans cet ordre. Remplacement (10 ans et 3 pannes en un an), reprise d'un contrat échu, contrat (3 pannes, aucun contrat),
   étanchéité (plus de 5 t éq. CO2, pas de contrôle de moins d'un an). Raison en une phrase, avec les faits de la machine.
4. **Tests sur de vraies factures** : le script Python tire 300 interventions réelles déjà facturées, Paris et Lyon, toutes formules. Le moteur doit retrouver le montant.
   Tirage fixe, écarts listés et expliqués. Ne pas retirer un cas parce qu'il échoue.

## Terminé quand
- [ ] Les trois cas de référence donnent 804,11 €, 176,03 € et 55,78 €
- [ ] Au moins 99 % des factures réelles de Paris retrouvées à 1 € près, et 100 % du hors contrat de Lyon
- [ ] Chaque ligne porte une règle compréhensible par un client
- [ ] Montants calculés en centimes, aucun arrondi flottant visible
