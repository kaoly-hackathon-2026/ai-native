# Comment nous travaillons avec l'IA

Deux personnes dirigent des agents. Les humains choisissent le problème, tranchent et valident. Les agents lisent, calculent, codent et vérifient.

## Schéma (état au lancement, complété au fil de la journée)

```mermaid
flowchart LR
    H["Lenny et Greg<br/>objectif, choix, validation"]
    subgraph D["1. Comprendre"]
        A1["Claude Code · Opus 5.5<br/>lit règles, mémos et entretiens"]
        A2["Claude Code · Opus 5.5<br/>écrit l'audit en Python"]
        RAW[("Exports bruts<br/>Paris + Lyon")]
    end
    subgraph V["2. Vérifier"]
        T["Montants recalculés<br/>comparés aux vraies factures"]
    end
    C["AGENTS.md<br/>contexte commun aux deux postes"]
    H --> A1
    RAW --> A2
    A1 -->|"règles de facturation"| A2
    A2 --> T
    T -->|"écart : on corrige le calcul"| A2
    T --> C
    A1 --> C
    H <-->|"décisions"| C
```

## Nos choix

- **Un contexte partagé et versionné.** Les deux postes lisent le même `AGENTS.md` : objectif, règles, chiffres vérifiés, décisions.
- **Le modèle comprend, le code calcule.** Aucun chiffre ne vient de la mémoire d'un modèle : tous sortent de `scripts/audit_donnees.py`.
- **Les paroles sont confrontées aux données.** Les affirmations des entretiens sont testées avant d'être reprises.

## Ce que la vérification a corrigé

- **Des fausses pertes à Lyon.** Le premier calcul donnait 437 k€ de travail non facturé. 1 721 factures avaient simplement perdu leur référence de bon.
  Après rapprochement par client, date et montant, il reste 139 k€.
- **Des doublons à Paris.** 326 lignes identiques étaient comptées deux fois.
- **Une fuite invisible dans les tableaux.** Le texte libre des bons lyonnais cite des pièces absentes des factures : 600 cas, 121 k€.
- **Un chiffre trop flatteur.** La moyenne sur deux ans donnait 250 k€ perdus par an. En isolant l'effet de l'appli de Paris, la perte actuelle est de 185 k€.
- **Des garanties oubliées par notre propre calcul.** Le parc mélange deux formats de date ; les lire tous les deux fait passer les garanties non réclamées de 140 à 161.

## Journal

| Heure | Pilote | Outil | Travail | Vérification |
|---|---|---|---|---|
| 10:15 | Lenny | Claude Code, Opus 5.5 | Lecture des règles, du site, des mémos et des entretiens | Recoupement du site, du repo officiel et de BuilderBase |
| 10:25 | Lenny | Claude Code, Opus 5.5 | Profil des exports et audit des pertes | Règles rejouées sur les factures existantes |
| 10:30 | Lenny | Claude Code, Opus 5.5 | Contexte commun | Relecture par Lenny et Greg à faire |
| 10:40 | Lenny | Claude Code, Opus 5.5 | Comparaison papier et appli, classement des leviers, doublons d'identité | Second script, résultat qui corrige le premier |
| 10:50 | Lenny | Claude Code, Opus 5.5 | Cahier des charges, détails cachés, prédiction de la pièce (régression logistique, scikit-learn) | Test sur cinq mois jamais vus, comparé à une règle naïve |
| 10:57 | Lenny | Claude Code, Opus 5.5 | Revue du plan contre les demandes de Marion : standard remonté dans le socle, application supprimée, 3D repoussée | Chaque demande citée reliée à un module ; charge du standard mesurée |
| 11:06 | Lenny | Claude Code, Opus 5.5 | Choix page web ou WhatsApp, QR code et ventes par le technicien : idées de Lenny, testées sur les données | Script `qr_et_ventes.py`, documentation de WhatsApp |
