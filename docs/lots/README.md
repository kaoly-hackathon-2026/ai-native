# Lots de construction

**Ne rien lancer avant le « go » de Lenny.** Modèle et effort conseillés par lot : tableau dans [`ORCHESTRATION.md`](../../ORCHESTRATION.md).
Avant tout lot : lire `AGENTS.md`, puis [`contrat.md`](contrat.md), puis le fichier du lot.

| Lot | Contenu | Poste | Dépend de | Créneau | État |
|---|---|---|---|---|---|
| [A](A-fondations.md) | Fondations : site en ligne, données, état partagé | Lenny | rien | 11:20 - 11:50 | À faire |
| [B](B-moteur.md) | Moteur : facture, garantie, proposition | Greg | `contrat.md` seul | 11:20 - 12:10 | À faire |
| [C](C-ecran-technicien.md) | Écran du technicien et QR code | Lenny | A, mood board | 11:50 - 13:00 | À faire |
| [D](D-voix.md) | Voix : la phrase devient un compte rendu | Lenny, 2e session | A | 11:50 - 12:50 | À faire |
| [E](E-standard.md) | Standard client et pièces à charger | Greg | A | 12:10 - 13:15 | À faire |
| [F](F-activite.md) | Vue d'activité et regroupements | Greg, 2e session | A, mood board | 11:50 - 13:15 | À faire |
| [G](G-relances.md) | Relances, message du lundi, export comptable | Lenny, après D | A, B | 12:50 - 13:30 | À faire |
| [H](H-finition.md) | Finition visuelle de l'ensemble | Lenny | C à G, mood board | 13:15 - 13:50 | À faire |
| [I](I-verification.md) | Vérification complète | Greg | C à G | 13:15 - 14:00 | À faire |
| [J](J-video-pitch.md) | Vidéo, README, schéma, pitch | Les deux | 14:00, textes dès 13:00 | 13:00 - 15:30 | À faire |

```mermaid
flowchart LR
    A[A Fondations] --> C[C Écran technicien]
    A --> D[D Voix]
    A --> E[E Standard]
    A --> F[F Vue d'activité]
    B[B Moteur] --> G[G Relances]
    A --> G
    M([Mood board]) --> C
    M --> F
    B -.->|branchement| C
    D -.->|branchement| C
    C & D & E & F & G --> H[H Finition]
    C & D & E & F & G --> I[I Vérification]
    H & I --> J[J Vidéo et pitch]
```

## Travailler à deux sans conflit

1. **Un lot, une branche, une session** : `lot-a`, `lot-b`. Deux sessions sur le même ordinateur : un dossier chacune, avec
   `git worktree add ../ai-native-lot-d -b lot-d origin/main`.
2. **Chaque lot ne modifie que ses dossiers** (liste en tête de son fichier). Besoin de changer ailleurs ? On le demande au lot propriétaire.
3. **`lib/types.ts` appartient au lot A.** Un champ manque : petit commit séparé sur `main`, annoncé à l'autre.
4. **Une dépendance pas prête ne bloque pas** : coder contre les signatures de `contrat.md`. Un bouchon reste dans les tests, jamais dans `main`.
5. **Fusion dès que ça marche**, pas à la fin : `git pull --rebase origin main`, `npm run verifier`, puis fusion dans `main`, qui se déploie tout seul.
   Personne ne laisse `main` cassée.
6. Lot terminé : mettre son **État** à jour ici et une ligne au journal de `ORCHESTRATION.md`.

## Si on prend du retard

13:15 est le point de décision. On coupe dans cet ordre : carte de F (liste à la place), export comptable de G, deuxième conversation de E.
**On ne coupe jamais** la boucle B + C + D : raconter, comprendre, facturer juste.

## À fournir par les humains

- [ ] Compte d'hébergement relié au repo GitHub (avant A)
- [ ] Clé du modèle et clé de transcription, saisies **par vous** dans l'hébergeur et dans `.env.local`, avec un plafond de dépense (avant D)
- [ ] Base Redis de l'hébergeur, offre gratuite si disponible (avant A)
- [ ] Mood board dans `docs/moodboard/` : images et quelques mots, **avant 11:50**
- [ ] Nom d'équipe et nom du projet
