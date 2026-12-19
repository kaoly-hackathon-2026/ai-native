# Contrat commun

La frontière entre les lots. Le lot A le traduit tel quel dans `lib/types.ts`.

## Choix techniques

- Next.js (App Router), TypeScript strict, un seul projet à la racine, hébergé sur Vercel. Tests avec Vitest. `npm run verifier` = types + lint + tests.
- **Données** : un script Python lit `data/` et écrit des JSON compacts dans `donnees/`, lus **seulement côté serveur**. Pas de base pour l'historique.
- **État vivant** (ce que les gens font dans la démo) : journal d'événements dans Redis, en ajout seul. En local sans Redis : mémoire.
- **« Aujourd'hui » vaut le 1er décembre 2026, 9 h 30**, l'heure de l'export. Constante unique `MAINTENANT`, jamais `new Date()` dans la logique.
- **Le modèle comprend, le code calcule.** Aucun montant, délai ou droit ne sort d'un modèle.

## Espaces de démo

Chaque visiteur a son espace, dans un cookie `demo`, pour que deux juges ne se gênent pas. `?demo=scene` rejoint un espace partagé :
c'est ce qui relie le téléphone du jury à l'écran pendant la finale. Un bouton discret remet l'espace à zéro. Expiration : 24 h.

## Types

```ts
type Agence = "Paris" | "Lyon";
type Formule = "Essentiel" | "Confort" | "Premium";
type TypeVisite = "depannage" | "revisite" | "preventive" | "controle_etancheite" | "installation";

interface Client { id: string; nom: string; agence: Agence; segment: string; adresse: string; codePostal: string; ville: string;
  lat: number; lon: number; positionApprochee: boolean }
interface Machine { id: string; jeton: string; clientId: string; type: string; marque: string; modele: string; miseEnService: string | null;
  fluide: string | null; chargeKg: number | null; contratId: string | null; dernierControle: string | null; emplacement: string }
interface Contrat { id: string; clientId: string; formule: Formule; debut: string; fin: string | null;
  statut: "actif" | "echu" | "resilie"; reconduction: "expresse" | "tacite"; prixAnnuel: number; prochaineEcheance: string | null }
interface Technicien { id: string; prenom: string; nom: string; agence: Agence; specialite: "froid" | "cuisine" }
interface Piece { ref: string; libelle: string; famille: string; marque: string; prixAchat: number; prixVente: number; stockParis: number; stockLyon: number }
interface Arret { id: string; date: string; creneau: string; agence: Agence; clientId: string; machineId: string; type: TypeVisite;
  priorite: "P1" | "P2" | "P3"; technicienId: string; statut: "en_cours" | "planifiee" | "en_attente_piece"; pieceAttendue: string | null; origineId: string | null; note: string }
interface Passage { id: string; machineId: string | null; clientId: string; date: string; type: TypeVisite; symptome: string; resultat: string; compteRendu: string; pieces: string[] }

// Sortie de la voix (lot D). Aucun montant ici.
interface CompteRendu { transcription: string; machineId: string | null; resultat: "resolu" | "piece_a_commander" | "non_resolu" | "devis_a_faire" | "client_absent";
  dureeMin: number | null; pieces: { ref: string | null; citation: string; quantite: number }[]; suite: string | null;
  question: string | null }   // une seule question, quand un élément manque ou hésite

// Sortie du moteur (lot B)
interface LigneFacture { libelle: string; quantite: number; prixUnitaire: number; total: number; regle: string } // règle en français, avec sa source
interface Facture { arretId: string; lignes: LigneFacture[]; totalHT: number; tva: number; totalTTC: number; couvert: LigneFacture[]; aVerifier: string[] }
interface Garantie { eligible: boolean; fabricant: string; finGarantie: string | null; limiteDemande: string | null; montantAttendu: number; raison: string }
interface Proposition { genre: "remplacement" | "reprise_contrat" | "contrat" | "etancheite"; titre: string; raison: string; montantIndicatif: number | null }

type Evenement = { id: string; quand: string; auteur: string } & (
  | { genre: "raconte"; arretId: string; compteRendu: CompteRendu; facture: Facture }
  | { genre: "proposition"; arretId: string; proposition: Proposition; reponse: "interesse" | "plus_tard" }
  | { genre: "panne_signalee"; clientId: string; machineId: string | null; symptome: string; priorite: "P1" | "P2" | "P3"; pieces: string[] }
  | { genre: "regroupement"; arretIds: string[]; date: string; technicienId: string }
  | { genre: "brouillon"; brouillonId: string; action: "approuve" | "corrige" | "ecarte"; texte: string | null });
```

## Fonctions partagées

| Fonction | Fichier | Lot |
|---|---|---|
| `lireArret, lireMachine, machineParJeton, lireClient, passagesDe, arretsDuJour, chercherPieces` | `lib/donnees.ts` | A |
| `lireEtat(demo): Evenement[]`, `ajouter(demo, evenement)`, `remettreAZero(demo)` | `lib/etat.ts` | A |
| `calculerFacture({ arret, compteRendu, machine, contrat, pieces }): Facture` | `lib/moteur/facture.ts` | B |
| `verifierGarantie({ machine, piece, date }): Garantie` | `lib/moteur/garantie.ts` | B |
| `choisirProposition({ machine, client, contrats, passages }): Proposition \| null` | `lib/moteur/proposition.ts` | B |
| `comprendre({ texte, arret }): Promise<CompteRendu>`, `transcrire(audio): Promise<string>` | `lib/voix/` | D |
| `prevoirPieces({ symptome, type, marque }): { ref: string; score: number }[]` | `lib/pieces/prevoir.ts` | E |
| `proposerRegroupements(arrets): Regroupement[]` | `lib/tournees/regrouper.ts` | F |

## Pages et adresses

| Adresse | Pour qui | Lot |
|---|---|---|
| `/` | Accueil : entrer comme technicien, client, bureau ou Marion, en 1 clic | A, habillé par H |
| `/tournee/[technicienId]` | Technicien : son prochain arrêt | C |
| `/m/[jeton]` | QR code d'une machine : vue client, ou technicien s'il est en tournée | C |
| `/etiquettes` | Planche de QR codes à imprimer | C |
| `/appeler` | Client : parler au standard | E |
| `/activite` | Planificateur, direction | F |
| `/bureau` | Brouillons à valider | G |
| `/lundi` | Message de Marion | G |
| `POST /api/raconter`, `/api/transcrire`, `/api/standard` | Réservées à D, D, E | |
| `GET /api/etat`, `POST /api/evenements` | Lecture toutes les 2 s, écriture validée | A |

Les pages publiques appellent des modèles payants : limite par visiteur et par adresse IP sur chaque route d'IA, message clair quand elle est atteinte.

## Cas de référence

Ils servent aux tests, à la démo et à la vidéo. Ne jamais les coder en dur dans l'application.

| Cas | Attendu |
|---|---|
| **LY26-3228**, Self Les Glycines Nord 46, retour hors contrat, 55 min, compresseur `COMP-KAL-114` | 86 + 718,11 = **804,11 € HT**. Facture réelle : 86 € |
| **PLAN-2026-0012**, Laurent Maillard, Grand Hôtel des Voyageurs Sud 49, Lyon, 13:30. Machine à glaçons de 2008, retour hors contrat, pompe `POMPE-FRI-128` | 45 min racontées : 86 + 90,03 = **176,03 € HT**. Proposition : remplacement (3 pannes en un an, 18 ans) |
| **PLAN-2026-0064**, Mathieu Chevalier, Le Saigon Bis 8, Paris, retour sous contrat Essentiel, `ELECV-POL-107` | Main-d'œuvre du retour non due : **55,78 € HT**. Garantie : âge de 41 mois, **dépassée** |

Laurent Maillard est aussi l'un des deux « LMA » de Lyon : il illustre le problème des initiales.
