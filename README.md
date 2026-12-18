# FIVE ROUEN CLUB

Application privée de gestion du club Five entre amis, publiée avec GitHub Pages et connectée à Supabase.

## Fonctionnalités

- Comptes Joueur et Admin avec connexion par e-mail.
- Les nouveaux comptes sont Joueurs par défaut.
- Seuls les comptes Admin peuvent ajouter/supprimer des joueurs et créer/supprimer des matchs.
- Photos des joueurs stockées dans Supabase Storage.
- Composition du terrain avec placement automatique selon le poste : gardien, défenseur, milieu, attaquant.
- Cartes joueurs au format portrait 1288 × 1800.
- Commentaires partagés dans la section Équipe, avec actualisation en direct.
- Statistiques, buts, passes décisives et classement.

## Backend

Projet Supabase indépendant : **Five Rouen Club** (région Europe – Paris).

La clé utilisée côté navigateur est une clé publique *publishable*. Les permissions sont également vérifiées côté serveur avec Row Level Security. Ne jamais publier de clé `service_role` ou `secret`.

## Premier administrateur

Après avoir créé ton compte Joueur et confirmé ton adresse e-mail, suis les étapes de [ADMIN-SETUP.md](ADMIN-SETUP.md) pour attribuer le rôle Admin au premier compte.

## Installer l’application mobile (gratuit)

Ouvrir https://fiverouenclub.github.io/five-club/ sur le téléphone.

- Android : ouvrir dans Chrome, puis menu ⋮ et « Installer l'application » ou « Ajouter à l'écran d'accueil ».
- iPhone : ouvrir dans Safari, puis Partager et « Sur l'écran d'accueil ». Activer l'ouverture en tant qu'application web si l'option apparaît, puis Ajouter.

L'application reprend le site original en plein écran. Elle se met à jour avec GitHub Pages et utilise les mêmes comptes Supabase. Une connexion Internet est nécessaire pour les données du club. Une page de secours s'affiche hors connexion ; aucune donnée personnelle n'est mise en cache par le service worker.

## Chat du club

La discussion d'équipe utilise `team_comments` (historique préservé), la vue `team_chat_messages` et le bucket privé `club-chat-audio`. Le chat est réservé aux membres connectés. Les administrateurs peuvent supprimer tout message, les joueurs seulement les leurs. Audio : 60 secondes / 3 Mo maximum dans l'interface, bucket limité à 3 Mo. Le microphone dépend de la plateforme ; l'APK Android 1.0 peut joindre un fichier audio mais ne possède pas de permission microphone. Le script de schéma est dans `database/team-live-chat.sql` (déjà appliqué en production).

## Annonce épinglée du chat

Les admins peuvent créer, modifier, retirer et republier une annonce unique au-dessus des messages. L'éditeur permet le gras, l'italique, le soulignement, le texte barré, les listes, les emojis, les couleurs du bloc et du texte sélectionné. Les membres voient la notice mise à jour en temps réel. Le contenu riche est filtré par liste blanche avant sauvegarde et à chaque affichage ; seule une mise à jour admin est autorisée par RLS. Le schéma `database/team-chat-notice.sql` a été appliqué en production.

## Navigation compacte

Après connexion, le chat et l'annonce restent accessibles directement. Les rubriques à la une/statistiques, matchs, résultats, équipe/composition, cartes et classement sont repliables et exclusives (une ouverte à la fois). Les raccourcis du menu principal ouvrent automatiquement la rubrique associée. La page d'accueil publique reste ouverte pour les visiteurs.

## Format des matchs

La composition du terrain est fixée à 7 contre 7 (14 places au total). Les nouveaux matchs et résultats sont enregistrés au format 7 contre 7. Le schéma `database/minimum-seven.sql` a été appliqué en production : valeur par défaut 7 et contrainte empêchant tout format inférieur. Les anciens résultats n'ont pas été modifiés.
