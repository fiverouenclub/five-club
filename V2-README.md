# Five Rouen Club 2.0 — branche de recette

Cette branche ne modifie ni `main` ni Supabase en production. L'interface V2 reprend le site original (chat, avis épinglés, vocaux, TOP 6, cartes, 7v7, défis, FIVE BET, PC gratuits, mode admin/utilisateur, APK et PWA). Le nouveau CSS et le module JS sont indépendants. Les fonctions existantes continuent de pointer vers le projet Supabase d'origine : **ne pas effectuer d'opérations de test réelles sur le site connecté**. Utiliser `v2-demo.html` pour la démo autonome, uniquement avec des exemples fictifs, sans accès réseau à la base.

## Nouveautés
- Navigation latérale sur ordinateur, barre mobile, vestiaire et centre de gestion avec liens directs vers les fonctions administratives.
- Profil (bio, thème), progression (100 XP par niveau, 50 XP par défi approuvé), badges attribués, comparateur des cartes existantes.
- Publications, notifications dans le site, galerie privée, sondages uniques avec résultats agrégés, Hall of Fame éditorial, saisons (calendrier éditorial, sans réinitialisation de données), boutique de récompenses PC à achat unique.
- Objectifs quotidiens vérifiés côté serveur (présence, collecte de PC, défi approuvé) et attribution manuelle d'XP/badges.
- Les notifications push système hors site, les saisons avec statistiques historiques automatiquement isolées et un processus de livraison des récompenses physiques ne sont pas inclus. Aucune valeur monétaire des PC.

## Recette
1. Ouvrir `v2-demo.html` avec un serveur HTTP local. Tester les modes admin/membre, le comparateur, le sondage, la boutique et les objectifs. La démo n'enregistre rien en production.
2. Exécuter `node v2-test.cjs` (simulation DOM) et `node --check club-v2.js`.
3. Sur un environnement Supabase de recette avec les migrations existantes, appliquer `club-v2.sql` dans une transaction. Vérifier les RLS avec deux comptes ordinaires et un admin; tester les RPC avec des sessions distinctes, un achat concurrent sur un solde insuffisant, un vote double, une validation d'objectif double, l'attribution admin, le mode de présentation membre, les fichiers de galerie et les URL signées. Vérifier les conseillers de sécurité Supabase.
4. Le client de recette connecté doit pointer vers sa propre URL/clé publiable dans l'index (extérieur et page srcdoc compressée) et awards/reset-password. Ne jamais utiliser de clé service_role dans le navigateur.
5. Avec validation explicite, sauvegarder la production, appliquer la migration additive, fusionner la branche vers main et vérifier la publication GitHub Pages et les sessions Android/iOS. Ne pas supprimer l'ancien registre PC.

Les tests locaux de logique UI ne remplacent pas un test de bout en bout avec Supabase et deux membres réels.
