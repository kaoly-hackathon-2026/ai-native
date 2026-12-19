# Cahier des charges

Issu de la liste de Lenny (10:40) et de ce que les données confirment. Une mémoire commune, trois faces : talkie (terrain), bureau, maquette (direction).

**Règle d'automatisation** : l'outil prépare tout seul, un humain valide ce qui engage l'entreprise.
L'envoi aux contacts du jeu de données est désactivé (contacts fictifs) et l'interface le dit clairement.

## Priorités, gel à 14:00

**Socle, la démo en dépend**
| Module | Ce qu'il fait | Terminé quand |
|---|---|---|
| **Facture à la voix** | Le technicien parle. L'IA retrouve client, appareil et pièces ; le code applique grille, contrat et stock. Saisie manuelle possible sur le même écran. | Le vrai bon LY26-3228 passe de 86 € à 804,11 €, et un bon de Paris sous contrat donne le bon montant |
| **Pièce prévue avant de partir** | La phrase du client au téléphone donne les 3 pièces à charger. | Les 3 pièces et leur disponibilité s'affichent pour une panne réelle |
| **Tournées par zone** | Regroupe par quartier, propose une date commune, vérifie pièces et compétences. Carte. | Les 190 interventions du 1er au 5 décembre sont sur la carte et un regroupement peut être accepté |
| **File du bureau** | Relances d'impayés, de devis et de contrats rédigées, triées par euros en jeu. | Approuver ou corriger change vraiment l'état |

**Ensuite, dans cet ordre**
| Module | Ce qu'il fait |
|---|---|
| Suivi de mission | Une frise par intervention : appel, pièce commandée, reçue, planifiée, réparée, facturée. Le client a un lien de suivi. |
| Garanties | Repère la pièce sous garantie, remplit la demande du bon fabricant, compte à rebours de 60 jours. Sinon, achat manuel. |
| Dossier de recouvrement | Dernière étape : factures, bons, relances et décompte réunis. **Validation manuelle obligatoire.** |
| Comptabilité | Un connecteur à part : il envoie la facture validée à Sage (Paris) ou EBP (Lyon). Aujourd'hui il produit un fichier prêt à importer ; le branchement réel est décrit plus bas. On ne dit jamais « connecté » tant qu'il ne l'est pas. |
| Maquette 3D | Les mêmes données en volume : agences, camions, chantiers, argent coincé. Carte 2D en secours. |

**Si le temps le permet** : agent vocal qui répond au client, contrôles d'étanchéité, remplacement des machines usées.

## Décisions

**Appli de Paris : remplacée, mais Lyon d'abord.** Une seule plateforme est plus forte pour les juges et évite deux outils. Mais l'appli a ramené les oublis
de 9,2 % à 1,6 % : on ne la coupe pas le premier jour. Semaine 1, Lyon quitte le papier. Paris bascule quand l'outil fait au moins aussi bien.
Dans la démo, les deux agences fonctionnent déjà sur le même écran.

**Contrôles d'étanchéité : on les vend, on ne les facture pas d'office.** Le client hors contrat est légalement responsable du contrôle, mais il n'a rien commandé.
L'outil lui propose le contrôle (145 € à Paris, 135 € à Lyon) **quand un technicien est déjà dans sa rue**. Il accepte, on fait, on facture.

**Réussir du premier coup : une question au client, pas un interrogatoire.** L'agent demande la panne avec les mots du client et, si deux pièces restent possibles, une seule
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
