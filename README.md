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
