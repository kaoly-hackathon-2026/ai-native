# Lot G : relances, message du lundi, export

**Dossiers** : `app/bureau/`, `app/lundi/`, `lib/relances/`, `lib/comptabilite/`, `scripts/generer_relances.py`

## À faire
1. **`/bureau`** : une pile de brouillons, le plus utile d'abord. Approuver, corriger ou écarter. Trois familles :
   - **impayés** : ton selon le retard et les relances déjà faites. Une chaîne ou une facture contestée par mail n'est jamais relancée automatiquement ;
   - **devis sans réponse** : rappelle l'objet et propose une date d'appel ;
   - **contrats** : échéance dans les 90 jours ou déjà échus, proposition de renouvellement au tarif 2026.
   Textes par modèles de phrases avec les faits réels. Un modèle d'IA n'est pas nécessaire ici, et aucun montant n'en vient.
2. **Les factures racontées** y arrivent aussi, prêtes à valider.
3. **`/lundi`** : le message de Marion, lisible en 30 secondes. **Trois montants, trois décisions**, chacun avec son calcul en un toucher.
   Il tient compte de ce qui vient d'être fait dans la démo. Écrit comme un message, pas comme un tableau de bord.
4. **Export comptable** : facture validée vers un fichier aux colonnes des exports Sage (Paris) ou EBP (Lyon : point-virgule, virgule décimale, dates françaises).
   Libellé : « Fichier pour Sage » ou « Fichier pour EBP ». Interface `Connecteur` séparée, pour brancher la vraie connexion plus tard.
5. Rien n'est envoyé : clients fictifs. La page le dit une fois, simplement.

## Terminé quand
- [ ] Les totaux retombent sur `scripts/audit_donnees.py` et `audit_leviers.py` : 1,94 M€ TTC échus, 804 k€ jamais relancés
- [ ] Un client avec une contestation en cours n'a pas de relance
- [ ] La facture racontée en démo apparaît au bureau puis dans le message du lundi
- [ ] Les deux fichiers se relisent avec les mêmes fonctions que les exports d'origine
