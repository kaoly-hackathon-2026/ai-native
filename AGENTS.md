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

Calculé par `scripts/audit_donnees.py` sur les exports bruts. Relancer :
`uv run --with pandas python scripts/audit_donnees.py`.
Contrôle : les montants dus que nous reconstituons tombent à 1 € près sur au moins 99 % des factures d'intervention de Paris.
Pour Lyon, c'est 100 % hors contrat, mais 69 à 82 % sous contrat (Lyon facture à tort des clients couverts).

### Le constat central
**L'argent se perd entre ce que le technicien a fait et ce que le bureau en sait.**

| Fuite | Constat | Montant HT |
|---|---|---:|
| Travail jamais facturé (hors pièces oubliées) | 23 mois, net des factures lyonnaises sans référence rapprochées | **337 k€** : Paris 198, Lyon 139 |
| Pièce écrite dans le compte rendu, absente de la facture | Lyon, 600 bons, la facture correspond exactement au montant sans la pièce | **121 k€** |
| Pièces sur des bons eux-mêmes jamais facturés | Lyon, 70 bons | 15 k€ |
| Garanties constructeur jamais réclamées | 140 sur 198 éligibles (71 %) ; 16 encore dans le délai de 60 jours, soit 4 k€ | 33 k€ |
| Clients sous contrat facturés à tort | 339 cas à Lyon : des litiges, pas un gain | 49 k€ |
| Contrats échus faute de signature | 223 contrats ; 80 autres (106 k€/an) arrivent à échéance sous 90 jours | 306 k€/an |

Les trois premières lignes s'additionnent : **environ 473 k€ sur 22,5 mois, soit 250 k€ par an**. Le reste ne s'additionne pas tel quel.

**L'exemple à montrer : bon `LY26-3228`, Self Les Glycines Nord 46, 27/07/2026.** Le technicien écrit
« compresseur hermétique HS, remplacé (COMP-KAL-114) ». Pièce au catalogue : **718,11 €**. Facture envoyée : **86 €**.

### Paroles contre données
| On nous dit | Les exports montrent |
|---|---|
| PDG : « on facture tout ce qu'on fait » | Non : voir ci-dessus |
| Planificateur : « 9 pannes sur 10 réparées du premier coup » ; opérations : « 80 % » | **69 %** à Paris, 68 % à Lyon |
| Directeur de Lyon : « moitié moins de retours que Paris » | Même taux de réparation au premier passage |
| Commercial : « les devis partent en 48 h » | Médiane de **5 à 7 jours**. Signés à 42 % envoyés sous 2 jours, 24 % au-delà de 20 (corrélation, pas preuve) |
| SAV : « un appel sur trois perdu le lundi » | Vrai : **32 %** le lundi 8h-10h, 15 % en moyenne |

### Autres faits utiles
- Appli à Paris : la facture part en **1 jour** au lieu de 12 à 14. Lyon, au papier : **15 à 16 jours**. La capture terrain marche, la preuve est interne.
- 1 dépannage sur 4 s'arrête faute de pièce : environ 10 600 retours en 24 mois. 60 % des références manquantes ne sont pas dans le kit de 2019.
  **26 références sur 378 couvrent la moitié des manques.**
- 1,94 M€ TTC de factures échues au 01/12/2026, dont 873 k€ depuis plus de 90 jours.
- 3 495 appareils hors contrat semblent soumis à un contrôle d'étanchéité annuel non fait chez nous : potentiel théorique de 501 k€/an,
  à présenter comme un marché à prospecter, jamais comme un gain (un concurrent peut l'avoir fait).
- 1 943 clients sans contrat ont eu au moins 3 dépannages en 12 mois : les meilleurs prospects pour un contrat.

### Pièges des données
- 326 lignes en double dans `interventions_idf.csv` : dédoublonner sur l'identifiant.
- 1 721 factures d'intervention de Lyon n'ont pas de référence de bon : les rapprocher avant de dire « jamais facturé »
  (brut 437 k€, net 139 k€). **Toujours annoncer le net.**
- Un bon non facturé après six semaines ne l'est plus jamais, par règle comptable interne. On parle donc surtout de **stopper la fuite**.
- Date d'export : 01/12/2026. Planning réel du 1er au 5 décembre : 190 interventions dans `interventions_planifiees.csv`.
- Les pièces jointes des e-mails ne sont que des noms de fichiers.
- Ne jamais contacter un numéro ou un e-mail des données.

## 7. Le produit

**Statut : proposition, à valider par Lenny et Greg.**

**« Talkie » : un seul bouton pour toute l'entreprise.** Le technicien appuie, parle en français, relâche. Rien d'autre à apprendre.

1. **Avant** : il appuie en arrivant, l'entreprise lui parle : client, appareil, pannes passées, contrat, pièce probable.
2. **Après** : « Compresseur mort, je l'ai changé, trois quarts d'heure. » L'IA retrouve le client, l'appareil, la pièce et le contrat.
3. **L'effet** : sous les yeux du juge, sa phrase devient une facture juste, une demande de garantie, un stock à jour, un retour planifié ou un devis.
   Chaque ligne montre sa source et son calcul.
4. **La mémoire** : un doute ? Le talkie pose **une** question à voix haute. La réponse est retenue pour tout le monde.
5. **Marion** : elle appuie sur le même bouton et demande où part l'argent.

Pourquoi ça peut gagner :
- une image que tout le monde comprend en 3 secondes, et une interface qui ne ressemble à aucun SaaS ;
- la démo part d'un vrai bon : 86 € facturés, 804 € dus ;
- la capture vocale seule est l'un des exemples des organisateurs, donc d'autres équipes la feront. Notre différence : **la boucle entière
  (l'entreprise répond, agit, apprend) et des euros recalculés depuis les données.**

Principe technique : **le modèle comprend, le code calcule.** L'IA transcrit et extrait ; les montants, délais et droits à garantie
viennent de règles déterministes testées. Un humain valide avant tout envoi.

Périmètre du 14:00 : les étapes 2 et 3 parfaites à Lyon et à Paris. Ensuite 1, puis 4, puis 5. On coupe par la fin.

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
| `docs/pitch-et-video.md` | Trame du pitch de 3 min, de la vidéo et questions probables du jury |
| `scripts/audit_donnees.py` | Tous les chiffres de la section 6 |
| `scripts/check_submission.py` | Contrôle avant dépôt |
| `examples/load_data.py` | Lecture des fichiers sans dépendance |
| `data/SCHEMA.json` | Colonnes, formats et traductions |
| `data/documents/`, `data/entretiens/` | 13 mémos et 15 entretiens (versions anglaises dans `data/context-en/`) |
| `docs/organisateurs/` | Règles et guides officiels |
| `.agents/skills/` | Guides des organisateurs : métier, données, déploiement, démo |

Les documents officiels font foi en cas de doute. Sources : le [repo des organisateurs](https://github.com/abhinxx/kaoly-hackathon-2026)
et la [présentation](https://abhinxx.github.io/kaoly-hackathon-website/presentation.html).
