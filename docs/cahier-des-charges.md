# Cahier des charges

Issu de la liste de Lenny, des données, puis vérifié contre les demandes de Marion, du comité de direction et des équipes.

**Une mémoire commune, et aucun outil à ouvrir : le travail arrive là où chacun est déjà.**

**Règle d'automatisation** : l'outil prépare tout seul, un humain valide ce qui engage l'entreprise.
L'envoi aux contacts du jeu de données est désactivé (contacts fictifs) et l'interface le dit clairement.

## « Un énième outil que personne n'ouvre »

Marion a raison, et ses propres données le prouvent :
- le portail réservé aux clients Premium a reçu **111 demandes en 24 mois à Paris, moins de 0,5 %** des demandes de clients ;
- au SAV, **30 % des appels décrochés n'ont pas de motif** : « trop de clics » ;
- à Lyon, les techniciens utilisent déjà WhatsApp sans qu'on le leur ait demandé.

**Test à passer pour chaque fonction : la personne doit-elle ouvrir quelque chose de nouveau ? Si oui, on change la fonction.**

| Qui | Où il est déjà | Ce qui change pour lui | Ce qu'il arrête de faire |
|---|---|---|---|
| Technicien | Téléphone, WhatsApp | Un contact de plus, à qui il parle | Bon papier, compte rendu de 5 min, photos du vendredi |
| Client | Téléphone, mail | On décroche et on lui donne son créneau | Rappeler |
| Planificateur | Teams, téléphone | La tournée et les pièces reçues lui sont proposées | Chercher qui est dispo, répondre « il arrive quand ? » |
| Assistante devis, comptable, recouvrement | Outlook | Des brouillons prêts, à envoyer | Rédiger une relance à la fois |
| Marion | Outlook, 120 mails par jour | **Un message le lundi : où l'argent se perd, combien, quoi faire** | Consolider les chiffres |

Le site web ne sert qu'à deux choses : traiter une exception, ouverte depuis un message, et laisser les juges essayer.

**Si le technicien oublie, c'est l'outil qui vient à lui.** Le planning est connu : une intervention finie sans compte rendu déclenche le soir même un message,
« C'est fait chez Pizza Nino ? Raconte-moi. » C'est la réponse aux « bons qui ne reviennent jamais ».

**Mesure d'adoption** : part des interventions racontées le jour même. Pas le nombre de connexions.

## Ce que demande Brévane, et notre réponse

| Demande | Réponse | État |
|---|---|---|
| Marion : « où on perd de l'argent, avec un chiffre, et ce que je fais lundi » | Message du lundi : trois montants, trois décisions | **Ajouté au socle** |
| Marion : « l'IA fait le travail des deux personnes du plateau, je signe demain » | Le standard répond et prend les pannes | **Remonté de la dernière place au socle** |
| Marion : « un énième outil que personne n'ouvre » | Voir ci-dessus | **Plan corrigé : plus d'application à adopter** |
| Comité : pertes chiffrées | Audit, 185 k€ par an prouvés | Couvert |
| Comité : ce qui change dès janvier sans embaucher | Lyon d'abord, 18 techniciens | Couvert |
| Comité : absorber Service client **et** devis | Standard, plus devis de remplacement préparés depuis la phrase du technicien | **Devis à ajouter après le socle** |
| Me Dorval : encours consolidé, échéances des contrats | Un dossier généré depuis la mémoire commune | Après le socle |
| Moins de 10 k€, zéro embauche, zéro licenciement | Abonnement, pas de migration | Couvert |
| Technicien senior : pièces dans le camion | 3 pièces à charger | Couvert |
| Planificateur : « je ne sais jamais quand la pièce arrive » | Alerte dès que la pièce est en magasin | Couvert |
| Lyon : l'appli, et la fin des doublons de clients | Voix à la place du papier, fiche client commune | Couvert |
| 1 M€ par an | Environ 590 k€ avec nos hypothèses, dont 185 prouvés | **Partiel, à dire honnêtement** |

**Combien de travail le standard enlève-t-il ?** Estimation haute, `scripts/charge_standard.py` et durées déclarées en entretien :
733 h de conversation « quand passe le technicien ? », 743 h de rappels au planificateur (14 900 appels × 3 min), 297 h de vérification de contrat
et 650 h de devis simples (25 par semaine × 30 min). Soit **environ 2 400 h par an, 1,5 poste** à 1 600 h. Dire « jusqu'à un poste et demi », pas « deux ».

## Priorités, gel à 14:00

**Socle, la démo en dépend**
| Module | Ce qu'il fait | Terminé quand |
|---|---|---|
| **1. Le technicien raconte** | Une note vocale. L'IA retrouve client, appareil et pièces ; le code applique grille, contrat et stock. Relance s'il oublie. Saisie manuelle possible au bureau. | Le vrai bon LY26-3228 passe de 86 € à 804,11 €, et un bon de Paris sous contrat donne le bon montant |
| **2. Le standard répond** | « Il passe quand ? » : le vrai créneau. « Ma vitrine ne refroidit plus » : la demande est créée et les 3 pièces à charger sont choisies. | Les deux conversations marchent sur un client du planning, et l'agent passe la main quand il ne sait pas |
| **3. Les tournées se regroupent** | Par quartier, date commune, pièces et compétences vérifiées, pièce arrivée signalée. Petite carte. | Les 190 interventions du 1er au 5 décembre sont placées et un regroupement peut être accepté |
| **4. Rien ne reste sans relance** | Impayés, devis et contrats : brouillons triés par euros en jeu, plus le message du lundi de Marion. | Approuver ou corriger change vraiment l'état, et chaque montant du message se vérifie |

Si l'un des quatre prend du retard, on réduit le 3 à une liste, jamais le 1 ni le 2.

**Ensuite, dans cet ordre**
| Module | Ce qu'il fait |
|---|---|
| Garanties | Repère la pièce sous garantie, remplit la demande du bon fabricant, compte à rebours de 60 jours. Sinon, achat manuel. |
| Devis de remplacement | Depuis la phrase du technicien : appareil, équivalent, pose, évacuation. Une assistante valide. |
| Suivi de mission | Une frise par intervention : appel, pièce commandée, reçue, planifiée, réparée, facturée. |
| Dossier de recouvrement | Dernière étape : factures, bons, relances et décompte réunis. **Validation manuelle obligatoire.** |
| Dossier pour Me Dorval | Encours par client et par ancienneté, échéances des contrats, deux agences réunies. |
| Comptabilité | Un connecteur à part : il envoie la facture validée à Sage (Paris) ou EBP (Lyon). Aujourd'hui il produit un fichier prêt à importer ; le branchement réel est décrit plus bas. On ne dit jamais « connecté » tant qu'il ne l'est pas. |
| Maquette 3D | Un écran mural toujours allumé à l'agence, que personne n'a besoin d'ouvrir. Forte pour la vidéo, inutile au quotidien : elle passe donc en dernier. |

**Si le temps le permet** : contrôles d'étanchéité, remplacement des machines usées.

## Les canaux, en vrai et dans la démo

- **Cible** : WhatsApp pour les techniciens, téléphone pour les clients, Teams et Outlook au bureau.
- **Pour la démo** : une page sans connexion où le juge parle au même moteur. On la présente comme un simulateur de conversation, sans prétendre que c'est WhatsApp.
- **À tenter, 30 minutes maximum** : un vrai numéro de test WhatsApp sur le téléphone de Lenny ou Greg. Très fort sur scène. Sinon, on garde la page.
- Teams et Outlook ne sont pas branchés : les brouillons se voient dans la page, et on le dit.

## Décisions

**Appli de Paris : remplacée, mais Lyon d'abord.** Une seule plateforme est plus forte pour les juges et évite deux outils. Mais l'appli a ramené les oublis
de 9,2 % à 1,6 % : on ne la coupe pas le premier jour. Semaine 1, Lyon quitte le papier. Paris bascule quand l'outil fait au moins aussi bien.
Dans la démo, les deux agences fonctionnent déjà sur le même écran.

**Contrôles d'étanchéité : on les vend, on ne les facture pas d'office.** Le client hors contrat est légalement responsable du contrôle, mais il n'a rien commandé.
L'outil lui propose le contrôle (145 € à Paris, 135 € à Lyon) **quand un technicien est déjà dans sa rue**. Il accepte, on fait, on facture.

**Réussir du premier coup : une question au client, pas un interrogatoire.** Le standard demande la panne avec les mots du client et, si deux pièces restent possibles, une seule
question utile ou une photo. Le technicien part avec les bonnes pièces.

**Relances : le ton suit le client.** Rappel, relance, dernier avis, puis dossier. Les chaînes passent par un humain.
Un client en litige sur sa facture n'est jamais relancé automatiquement : on vérifie d'abord son contrat.

**Paiement en retard** : entre professionnels, la loi prévoit 40 € d'indemnité par facture en retard. On l'ajoute seulement au dossier de recouvrement, au choix d'un humain.

**Comptabilité : le branchement réel est possible.** Sage et EBP sont installés sur un serveur : on y accède par un petit agent local, pas par une simple clé web.
[Chift](https://docs.chift.eu/connectors/accounting/sage100.md) propose une API commune aux deux. Conditions : Sage 100 version 7 ou plus, installé sur place ;
[EBP Gestion Commerciale ELITE 24.2 ou plus](https://docs.chift.eu/connectors/invoicing/ebp.md), version licence. Versions de Brévane et tarif de Chift inconnus : à vérifier avant de promettre.
Pas faisable aujourd'hui en vrai : Brévane est fictive, n'a pas de serveur, et l'essai de Sage passe par un intégrateur payant.

## Les détails que les autres ne verront pas

Calculés par `scripts/details_caches.py` et `scripts/prediction_piece.py`.

1. **La pièce est déjà là.** Sur 43 interventions en attente de pièce, au moins **17 ont la pièce en magasin**, dont 6 urgentes, même après avoir réservé les autres retours.
   Pour 3 d'entre elles, elle dort dans l'autre agence. Personne ne prévient le planificateur.
2. **La panne se devine au téléphone.** Avec la phrase du client, le type et la marque, un petit modèle met la bonne référence dans ses 3 premières **68 % du temps**,
   sur les 1 535 dépannages bloqués faute de pièce de juillet à novembre, jamais vus à l'entraînement. Toutes pannes à pièce confondues : 73 %, contre 15 % en proposant les plus courantes.
3. **Les camions se croisent.** 80 % des interventions ont lieu dans un code postal où un autre technicien passe le même jour. Au planning réel, 175 sur 190 partagent leur code postal avec une autre.
   Près de la moitié du préventif (1 782 sur 3 871) est fait à moins de 30 jours d'un autre passage chez le même client.
4. **Aucun devis n'est relancé.** 1 946 e-mails sortants dans la boîte devis, aucune relance trouvée. 66 messages de clients menacent de partir à la concurrence.
5. **Des contrats payés, jamais honorés.** À Paris, 131 contrats actifs sur 927 n'ont reçu aucune visite préventive en 12 mois : 131 k€ par an qui risquent de partir.
6. **Des machines à remplacer.** 671 appareils ont eu au moins 3 pannes en un an, âge médian 15 ans. 420 sont chez un client à qui aucun devis de travaux n'a été fait.
7. **Le 31 décembre, le standard perd une personne.** L'intérimaire part, le renouvellement est refusé (mail « Recrutements plateau et ADV : refusés »). Dans 12 jours, ils seront 9. Et 3 069 e-mails
   sur 24 mois réclament simplement un passage ou une heure d'arrivée.
8. **Deux techniciens, une signature.** Lucas et Laurent Maillard signent LMA, David et Dylan Deschamps DDE.

## Limites à connaître pour les questions

- Le temps gagné par les tournées n'est pas chiffrable : dans les données, le trajet moyen est le même (48 min) que le technicien soit déjà dans le quartier ou non. Donner le nombre de passages, pas des heures.
- Le code postal approxime le quartier ; les adresses devront être géocodées pour la carte.
- Le stock est une photo du 1er décembre et les données sont synthétiques : la prédiction de pièce serait à remesurer sur le terrain.
- Les 68 % mesurent la bonne référence proposée. Il faut encore qu'elle soit en stock.
