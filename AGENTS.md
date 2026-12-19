# Contexte commun de l'équipe

À lire en entier avant de travailler dans ce repo. C'est la référence partagée par Lenny, Greg et leurs agents.
Une décision change ? On modifie ce fichier et on pousse, pour que l'autre poste la voie.

## 1. Objectif

**Finir premiers** du Kaoly Hackathon (Paris, samedi 19 décembre 2026, environ 50 équipes de 2).

On rend AI-native une entreprise à l'ancienne, à effectif constant : **personne n'est recruté, personne n'est licencié**.
Le projet doit être à la fois le plus concret, le plus original et le plus soigné visuellement.

## 2. Notre planning

| Heure | Jalon |
|---|---|
| 11:00 | Idée verrouillée, rôles répartis |
| 11:30 | Squelette déployé sur une URL publique |
| 13:15 | Boucle principale complète sur les vraies données |
| **14:00** | **Gel des fonctionnalités** : l'écran filmé ne bouge plus |
| 14:00 - 15:30 | Vidéo motion design (1h30), et en parallèle QA, README et schéma IA |
| **15:30** | **Tout est fini** : vidéo, déploiement, README |
| 15:30 - 17:00 | Répétition du pitch de 3 min et des questions, corrections mineures |
| 17:00 | Vérification finale et dépôt sur BuilderBase |
| **17:30** | **Fermeture stricte du dépôt** |
| 17:35 - 19:00 | Tour 1 : agents vérificateurs, puis binômes de juges |
| 19:00 | Finale : 8 à 10 équipes, 3 min de démo live + 2 min de questions |
| 20:30 | Résultats |

## 3. Notation (100 points, chaque critère noté de 1 à 5)

| Poids | Critère | Ce que regardent les juges | Conséquence pour nous |
|---:|---|---|---|
| **35** | Demo, Clarity & Live Proof | Produit hébergé, problème et vision limpides, exécution réelle sur les données Brévane | Compris en 20 s, « waouh » en moins de 60 s, sans connexion |
| **30** | Real Business Value | Un vrai effet pour Brévane et son personnel de terrain, ou pour de vrais patrons de PME et Kaoly | Des euros vérifiables, utilisable lundi matin |
| **25** | Creativity and Vision | Réinvente le fonctionnement : second cerveau, capture terrain sans effort, nouvelles communications ou nouveaux revenus | Surtout pas un chatbot sur CSV ni un tableau de bord |
| **10** | AI Workflow Flowchart and Code Architecture | Schéma visuel obligatoire, puis contrôle du code : exécution réelle et compréhension de l'équipe | `ORCHESTRATION.md` tenu à jour toute la journée |

Comment ça se juge : des agents inspectent d'abord le repo et l'URL (vraie exécution ou maquette, exactitude des
chiffres, honnêteté du schéma) et rédigent une note. Les juges la lisent, regardent la vidéo, cliquent sur l'URL et notent.
Un projet au code remarquable mais à la démo inachevée peut être repêché, à condition d'être en ligne.

Jury : Yanis Grigy (Fleuret AI), Ludovic Granger (Leadbay, YC F25), Amaury de Thibault (Stakha),
Julien Chiboune (JAB), Tom Voire et Abhinav Singh (Kaoly). Des fondateurs : parler produit, client et argent.

### Disqualification immédiate
1. Projet qui ne tourne qu'en local.
2. Résultats codés en dur ou simulés, présentés comme réels.
3. Projet commencé avant samedi 10:00.
4. Incapacité à expliquer notre propre système. **Lenny et Greg doivent tous deux savoir tout expliquer.**

## 4. À déposer sur BuilderBase

https://builderbase.com/event/kaoly-hackathon (les deux participants y sont déjà inscrits)

- [ ] Nom d'équipe
- [ ] Live UI / demo link : URL publique, testable en 1 clic
- [ ] GitHub repo : **public** au moment du dépôt (il est privé pour l'instant)
- [ ] Video demo or presentation link : lisible sans demander d'accès, moins de 2 min
- [ ] Nom du projet
- [ ] Description très courte du projet
- [ ] AI Architecture flow : image du schéma, aussi intégrée au README

En haut du `README.md` : URL live, vidéo, schéma. Contrôle : `python3 scripts/check_submission.py --url <URL>`.

Le pitch doit contenir **une diapo commerciale de 20 s**, non notée, où l'on vend à Marion : ce que Brévane obtient
lundi, notre coût réel d'hébergement et d'IA face au prix, et pourquoi elle signe. Repères donnés par les organisateurs :
1 000 €/mois, ou 4 500 € + 300 €/mois, ou 600 à 1 500 €/mois par paliers. Au-delà de 10 k€ d'investissement, il faut l'accord
de l'administratrice judiciaire.

## 5. Brévane Froid & Cuisine

Entreprise fictive de 150 personnes qui installe et répare le froid commercial et les cuisines professionnelles.
5 259 clients (restaurants, boulangeries, hôtels), 62 techniciens en camion, 2 agences jamais fusionnées.

- **1994** création à Gennevilliers. **2015** Marion succède à son père. **2023** rachat de Rhône Froid Service à Lyon, à crédit.
- **14/10/2026** procédure de sauvegarde : la banque a coupé le découvert de 800 k€.
- **Règles absolues** : zéro embauche, zéro licenciement, pas d'investissement de plus de 10 k€ sans accord de Me Dorval.
- **Cible** : environ **1 M€ de résultat en plus par an**, du cash dès le premier semestre, un plan avant le 30/06/2027.

| k€ | 2024 | 2025 | 2026 (prévu) |
|---|---:|---:|---:|
| Chiffre d'affaires | 12 210 | 13 080 | 14 150 |
| Résultat net | −180 | −410 | −660 |

> Piège : les slides annoncent « 14,2 M€ et −410 k€ en 2025 ». Elles mélangent deux années. **On cite toujours les comptes.**

| | Paris (44 camions) | Lyon (18 camions) |
|---|---|---|
| Clients / factures | Sellsy / Sage | EBP / EBP |
| Compte rendu | Appli depuis juin 2025 | **Papier**, photographié ou ramené le vendredi, puis ressaisi |
| Fichiers | `,` ISO, point décimal | `;` UTF-8 BOM, virgule décimale, dates mixtes |
| Technicien | matricule `E111` | 3 initiales, **2 paires d'homonymes : LMA et DDE** |
| Appareil | `EQ-xxxxxx` | 46 % des bons en texte libre (« la vitrine réserve ») |

### Les gens à qui on parle
- **Marion, PDG** : « Je ne veux pas d'un outil de plus que personne n'ouvre. Mes techniciens ont 45 ans en moyenne et un téléphone. »
  « Ce que je veux, c'est qu'on me dise où on perd de l'argent, avec un chiffre, et ce que je dois faire lundi. »
- **Le technicien** : ne parle pas anglais, utilise peu l'ordinateur, mains froides ou grasses, réseau faible en cave.
- **Technicien junior de Lyon** : oublie ses bons dans le camion ; « il n'y a pas de base des pannes, tout est dans la tête des anciens ».
- **Acheteuse garanties** : réclame « quand elle y pense », estime en rater la moitié.
- **SAV** : la moitié des appels demandent quand passe le technicien ; un appel sur trois perdu le lundi matin.

## 6. Ce que disent vraiment les données

Calculé sur les exports bruts par `scripts/audit_donnees.py` (pertes) et `scripts/audit_leviers.py` (appli, leviers, identités).
Relancer : `uv run --with pandas python -W ignore scripts/audit_leviers.py`.
Contrôle : les montants dus que nous reconstituons tombent à 1 € près sur au moins 99 % des factures d'intervention de Paris.
Pour Lyon, c'est 100 % hors contrat, mais 69 à 82 % sous contrat (Lyon facture à tort des clients couverts).

### Le constat central
**L'argent se perd entre ce que le technicien a fait et ce que le bureau en sait.**

| Fuite | Constat | Montant HT |
|---|---|---:|
| Travail jamais facturé (hors pièces oubliées) | 23 mois, net des factures lyonnaises sans référence rapprochées | **337 k€** : Paris 198, Lyon 139 |
| Pièce écrite dans le compte rendu, absente de la facture | Lyon, 600 bons, la facture correspond exactement au montant sans la pièce | **121 k€** |
| Pièces sur des bons eux-mêmes jamais facturés | Lyon, 70 bons | 15 k€ |
| Garanties constructeur jamais réclamées | 161 sur 230 éligibles (70 %) ; 18 encore dans le délai de 60 jours, soit 4,7 k€ | 37 k€ |
| Clients sous contrat facturés à tort | 339 cas à Lyon : des litiges, pas un gain | 49 k€ |
| Contrats échus faute de signature | 223 contrats ; 80 autres (106 k€/an) arrivent à échéance sous 90 jours | 306 k€/an |

Les trois premières lignes s'additionnent : environ 473 k€ sur 22,5 mois. Mais une partie date d'avant l'appli de Paris.
**Le chiffre à citer est celui des 12 derniers mois clos : 185 k€ par an** (Lyon 74, Paris 48, pièces oubliées 63). Ne pas utiliser 250 k€.

**L'exemple à montrer : bon `LY26-3228`, Self Les Glycines Nord 46, 27/07/2026.** Le technicien écrit
« compresseur hermétique HS, remplacé (COMP-KAL-114) ». Pièce au catalogue : **718,11 €**. Facture envoyée : **86 €**.

### Paroles contre données
| On nous dit | Les exports montrent |
|---|---|
| PDG : « on facture tout ce qu'on fait » | Non : voir ci-dessus |
| Planificateur : « 9 pannes sur 10 réparées du premier coup » ; opérations : « 80 % » | **69 %** à Paris, 68 % à Lyon |
| Directeur de Lyon : « moitié moins de retours que Paris » | Même taux de réparation au premier passage |
| Commercial : « les devis partent en 48 h » | Médiane de **5 à 7 jours**. Signés à 42 % envoyés sous 2 jours, 24 % au-delà de 20 (corrélation, pas preuve) |
| SAV : « 30 à 40 appels par jour » et par personne | Environ 15 décrochés par jour ouvré et par personne (11 postes) |
| Planning : « les bons ne reviennent jamais » | Vrai, mais rien ne le signale. D'où la relance du soir |
| SAV : « un appel sur trois perdu le lundi » | Vrai : **32 %** le lundi 8h-10h, 15 % en moyenne |

### L'appli actuelle de Paris : elle marche, mais à moitié
| | Papier | Appli |
|---|---|---|
| Interventions facturables jamais facturées | 9,2 % à Paris, 8,6 % à Lyon | **1,6 %** |
| Délai avant facture | 12 à 16 jours | **1 jour** |
| Garanties éligibles réclamées | 31 % | 29 % : aucun progrès |
| Réparé au premier passage | 70 % à Paris | 69 % : aucun progrès |

Elle fait comptes rendus, photos et signature. Elle ne gère pas le stock du camion et n'est pas reliée à EBP. Licence : 39 € par mois et par technicien.
Nous n'avons que ces informations écrites, pas d'accès à l'appli elle-même.

### Où est l'argent, par ordre d'intérêt
| Levier | Ce qui est mesuré | Nature |
|---|---|---|
| 1. Facturer tout ce qui est fait | 185 k€/an | **Résultat, prouvé** |
| 2. Relancer les impayés | 1,94 M€ TTC échus, dont **804 k€ sans aucune relance** ; 80 factures de plus de 5 k€ font 1,03 M€ | Trésorerie, pas du résultat |
| 3. Relancer les devis | 12,5 M€ sans réponse sur 12 mois ; 1 % signé en plus = 125 k€ de ventes | Potentiel |
| 4. Éviter les retours | 5 705 retours, 9 900 h, 285 k€ de temps par an ; au plus 103 k€ évitables avec les 26 références | Temps libéré, pas du cash direct |
| 5. Contrôles d'étanchéité | 501 k€/an en théorie | Nouveau revenu, à prospecter |
| 6. Renouveler les contrats | 306 k€/an échus ; 179 clients encore dépannés. Écart réel limité : 189 k€ perdus, 146 k€ facturés à la place | Revenu récurrent |
| 7. Garanties | environ 19 k€/an | Petit, mais facile |

- Trace d'une proposition de renouvellement dans la boîte `contrats@` : 38 % des contrats échus contre 91 % des renouvelés.
- **Les contrats sont rentables**, aucun n'est déficitaire en coût direct : il faut en vendre plus, pas les augmenter.
- **Le vrai négatif** : de 2024 à 2026 les ventes gagnent 1,94 M€, mais achats, personnel et autres charges gagnent 2,09 M€.
- Ne pas mettre les 26 pièces dans les 62 camions : 225 k€ d'achat pour 103 k€ de temps gagné. Il faut choisir pièce par camion.
  103 k€ des 131 k€ de stock embarqué concernent des références presque jamais demandées.
- **Scénario prudent, hypothèses à nous** : 185 (facturation) + 103 (retours) + 158 (2 % des devis muets, moins 37 % d'achats)
  + 100 (20 % des contrôles) + 43 (contrats) = **environ 590 k€/an**, soit un peu plus de la moitié du million visé. Seuls les 185 sont prouvés.

### Identités
- Employés : Paris a des matricules. Lyon signe avec 3 initiales : Lucas et Laurent Maillard (LMA), David et Dylan Deschamps (DDE).
  **22 % des bons lyonnais ne disent pas avec certitude qui est venu.** Mais les 150 salariés ont déjà tous un matricule dans `rh/salaries.csv`.
- Clients : 106 comptes parisiens partagent un SIRET avec un autre, et 37 SIRET existent dans les deux agences.

### Autres faits utiles
- 1 dépannage sur 4 s'arrête faute de pièce : environ 10 600 retours en 24 mois. 60 % des références manquantes ne sont pas dans le kit de 2019.
  **26 références sur 378 couvrent la moitié des manques.**
- 1,94 M€ TTC de factures échues au 01/12/2026, dont 873 k€ depuis plus de 90 jours.
- 3 495 appareils hors contrat semblent soumis à un contrôle d'étanchéité annuel non fait chez nous : potentiel théorique de 501 k€/an,
  à présenter comme un marché à prospecter, jamais comme un gain (un concurrent peut l'avoir fait).
- 1 943 clients sans contrat ont eu au moins 3 dépannages en 12 mois : les meilleurs prospects pour un contrat.

### Pièges des données
- Dans `parc_equipements.csv`, les dates mélangent `2010-11-04` et `11/04/12`. Les lire avec `date_mixte()`.
- 326 lignes en double dans `interventions_idf.csv` : dédoublonner sur l'identifiant.
- 1 721 factures d'intervention de Lyon n'ont pas de référence de bon : les rapprocher avant de dire « jamais facturé »
  (brut 437 k€, net 139 k€). **Toujours annoncer le net.**
- Un bon non facturé après six semaines ne l'est plus jamais, par règle comptable interne. On parle donc surtout de **stopper la fuite**.
- Date d'export : 01/12/2026. Planning réel du 1er au 5 décembre : 190 interventions dans `interventions_planifiees.csv`.
- Les pièces jointes des e-mails ne sont que des noms de fichiers.
- Ne jamais contacter un numéro ou un e-mail des données.

## 7. Le produit

**Demande de Lenny** : unifier les deux agences (salariés, clients, factures), remplacer le papier, automatiser au maximum, empêcher les pertes,
et tout montrer dans une visualisation 3D.
**Une seule mémoire. Un écran pour le technicien, une vue pour le bureau.** Modules, priorités et décisions : **[`docs/cahier-des-charges.md`](docs/cahier-des-charges.md)**, qui fait foi.

> **Règle numéro un, celle de Marion : « Je ne veux pas d'un énième outil que personne n'ouvre. »**
> Chaque écran doit remplacer quelque chose et être utile pour finir sa journée. Sinon, on l'enlève.

1. **Le terrain** : une page web, « mon prochain arrêt », avec un gros bouton pour raconter. Elle remplace le papier et l'appli de Paris.
   Il scanne le QR code de la machine et reçoit **une** proposition à faire au client. WhatsApp reste une option, pour raconter seulement.
2. **Le standard** : il répond aux clients, donne le créneau, prend les pannes et prévoit les pièces.
   C'est la condition de Marion : « si l'IA fait le travail des deux personnes, je signe demain ».
3. **Le bureau** : une vue d'activité en direct (carte, blocages, regroupements), hors comptabilité. Factures, relances et devis arrivent en brouillon, un humain valide.
4. **Marion** : un message le lundi. Où l'argent se perd, combien, quoi faire.

La maquette 3D reste une idée d'écran mural pour la vidéo, après tout le reste.

### Choix assumés
- **On remplace l'appli et le papier, pas Sage ni EBP.** Une couche commune lit les deux agences. Migrer la comptabilité coûterait plus de 10 k€ et bloquerait les factures.
- **Pas de mail pour créer un compte.** Le matricule existe déjà : on crée les 150 identités. Au premier message, le technicien confirme une fois « C'est bien vous, Lucas ? »
  et son numéro reste associé (les exports ne contiennent pas les numéros des salariés). Les initiales ambiguës passées sont signalées, jamais devinées.
- **Un bouton Paris / Lyon / Tout** partout, sur les mêmes écrans.
- **Le modèle comprend, le code calcule.** Montants, délais et droits viennent de règles testées. Un humain valide tout envoi. Aucun message réel n'est envoyé
  aux contacts fictifs : l'interface le dit.
- **Prix** : l'appli coûte 39 € par technicien. Au même tarif supposé, 62 techniciens = 2 418 € par mois. C'est notre repère face à Marion.

### Ordre de construction
Voir les priorités du cahier des charges. Gel à 14:00, on coupe par la fin. Répartition proposée : un poste sur le moteur, la voix et la file du bureau,
l'autre sur le standard, les tournées et la direction visuelle, avec un format de données commun fixé avant de commencer.

## 8. Exigences de qualité

**Produit**
- Interface en français, avec bascule anglaise simple pour les juges si le temps le permet. Cibles tactiles d'au moins 44 px.
- Paris **et** Lyon. Pas de connexion. Une entrée texte ou des phrases d'exemple en secours si le micro est refusé ou la salle bruyante.
- Aucun bouton mort, aucun faux chargement, aucun chiffre inventé. Ce qui n'est pas fini disparaît de l'écran.
- Jamais de code brut affiché (`piece_a_commander`, `null`, `411LY0580`) : des mots humains.
- Une réponse IA en échec doit se voir et se rattraper, jamais être remplacée en douce par un faux résultat.

**Design**
- Une direction visuelle forte et assumée, une seule action principale par écran.
- À éviter : dégradés violets, néons sur fond noir, grilles de widgets, emojis dans les titres, look de modèle par défaut.
- Vérifier à 1440×900, 1020×800, 768×1024 et 390×844 : pas de défilement horizontal, rien de coupé.

**Textes d'interface**
- Simples, clairs, intuitifs, comme une application grand public, ou minimalistes.
- Décrire ce que fait l'écran ou le bouton. Ne jamais énumérer les fonctionnalités ni recopier ce document.

## 9. Règles du repo

- Commits courts, en français, **avec la seule identité git de leur auteur** : aucun co-auteur, aucune signature d'outil, aucun « generated with ».
  Pareil pour les PR et les issues.
- L'usage de l'IA est expliqué, honnêtement et en détail, dans **`ORCHESTRATION.md`**, et nulle part ailleurs dans nos textes.
- Après chaque étape marquante, ajouter une ligne au journal de `ORCHESTRATION.md` : qui, quel outil ou modèle, pour quoi, comment c'est vérifié.
  N'y écrire que ce qui a vraiment eu lieu : le schéma est comparé au code et aux commits.
- `git pull --rebase` avant de pousser, petits commits fréquents. Ne pas modifier à deux le même fichier.
- Clés d'API dans les variables d'environnement de l'hébergeur, jamais dans le repo, qui deviendra public. Pas d'e-mails personnels non plus.
- Ne pas modifier `data/` : ce sont les exports d'origine. Les fichiers dérivés vont ailleurs et sont produits par un script.

## 10. Où trouver quoi

| Chemin | Contenu |
|---|---|
| `ORCHESTRATION.md` | Notre façon de travailler avec l'IA, schéma et journal |
| `docs/cahier-des-charges.md` | Modules, priorités, décisions et détails cachés |
| `docs/pitch-et-video.md` | Trame du pitch de 3 min, de la vidéo et questions probables du jury |
| `scripts/audit_donnees.py`, `audit_leviers.py`, `charge_standard.py`, `qr_et_ventes.py` | Tous les chiffres de la section 6 |
| `scripts/check_submission.py` | Contrôle avant dépôt |
| `examples/load_data.py` | Lecture des fichiers sans dépendance |
| `data/SCHEMA.json` | Colonnes, formats et traductions |
| `data/documents/`, `data/entretiens/` | 13 mémos et 15 entretiens (versions anglaises dans `data/context-en/`) |
| `docs/organisateurs/` | Règles et guides officiels |
| `.agents/skills/` | Guides des organisateurs : métier, données, déploiement, démo |

Les documents officiels font foi en cas de doute. Sources : le [repo des organisateurs](https://github.com/abhinxx/kaoly-hackathon-2026)
et la [présentation](https://abhinxx.github.io/kaoly-hackathon-website/presentation.html).
