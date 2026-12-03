# Activer le premier compte Admin

Tous les comptes nouvellement inscrits sont **Joueurs** par défaut. Le rôle Admin est conservé dans le schéma privé de la base de données : un joueur ne peut pas se donner lui-même des droits administrateur depuis le site.

## Étapes à effectuer une seule fois

1. Dans [Supabase > Authentication > URL Configuration](https://supabase.com/dashboard/project/pfapvtzhrdkmwaulidc/auth/url-configuration), ajoute `https://fiverouenclub.github.io/five-club/` à la liste **Redirect URLs**, puis enregistre.
2. Ouvre le site : https://fiverouenclub.github.io/five-club/
3. Clique sur **Connexion**, puis **Créer un compte**.
4. Inscris-toi avec l'adresse e-mail que tu souhaites utiliser pour administrer le club.
5. Ouvre l'e-mail de confirmation reçu et confirme ton adresse. Tu reviendras ensuite sur le site.
6. Connecte-toi au [SQL Editor du projet Five Rouen Club](https://supabase.com/dashboard/project/pfapvtzhrdkmwaulidc/sql/new).
7. Colle cette requête et remplace `TON-EMAIL` par l'adresse exacte du compte créé :

```sql
insert into private.admin_users (user_id)
select id
from auth.users
where lower(email) = lower('TON-EMAIL')
on conflict (user_id) do nothing;
```

8. Clique sur **Run**.
9. Déconnecte-toi du site, puis reconnecte-toi. Le badge **ADMIN** et les commandes de gestion apparaîtront.

Les autres comptes resteront Joueurs. Ne communique jamais ton mot de passe ni une clé Supabase `service_role` / `secret`.
