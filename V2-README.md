# Five Rouen Club 2.0

Interface connectée au projet Supabase existant. Les modules précédents restent disponibles : chat, notices, vocaux, TOP 6, cartes, 7v7, défis, FIVE BET, collecte PC, mode admin/utilisateur, APK et PWA. La branche `backup-v1-before-v2-20261219` conserve le code de la V1.

## V2
- Tableau de bord, navigation responsive, gestion centralisée, profil, XP, badges et comparateur.
- Actualités, notifications intégrées au site, galerie privée, sondages, Hall of Fame, saisons avec classement calculé à partir des résultats TOP 6 publiés sur les dates de la saison.
- Boutique de récompenses PC à achat unique et historique administrateur ; objectifs quotidiens vérifiés par le serveur ; attribution manuelle d'XP et badges.
- Trois objectifs quotidiens initiaux, modifiables/archivables par les admins. Aucune valeur monétaire des PC.
- Notifications push quand l'application est fermée non incluses. Les buts et passes décisives par saison ne sont pas calculables à partir des statistiques historiques cumulées actuelles.

## Recette
- `v2-demo.html` : démonstration autonome sans connexion à la base.
- `node v2-test.cjs` : simulation DOM et parcours de base de la démo.
- `club-v2.sql` : migration additive transactionnelle. `v2-db-test.sql` : contrôle des RLS et RPC dans une transaction qui doit toujours se terminer par ROLLBACK.
- Le stockage de la galerie est privé et les liens sont signés à durée limitée. Vérifier également l'upload et la lecture réelle avec deux comptes lors de la recette sur appareil.
- Ne pas supprimer le registre PC existant, ni la migration SQL, lors d'un retour du front-end vers la V1.
