# Configuration et exploitation — AfriReach

Ce guide concerne exclusivement le projet Supabase AfriReach (jdzseeodhdzbqvvubtnw). Ne jamais exécuter ces commandes dans une base AQUI NET HUB.

## Infrastructure vérifiée
- Projet Supabase dédié, région eu-west-1.
- 8 tables métier et de paramétrage, avec RLS activé.
- Création automatique du profil après inscription.
- Rôles publics limités à participant et creator ; rôle annonceur attribué après vérification.
- Bucket privé afriareach-proofs pour les preuves (5 Mo max, JPEG/PNG/WEBP/PDF).
- Soumission de preuve de frais et validation par administrateur.
- Preuves privées pour les missions et transferts annonceur-participant ; confirmation ou contestation par le participant.
- Protections des transitions de campagnes, candidatures et paiements.
- Journal d'audit des changements administrateur.

## Site et authentification
- Site public : https://kobonaaquilas-alt.github.io/africa-rewards/
- Déploiement : GitHub Pages avec GitHub Actions.
- URL Supabase : https://jdzseeodhdzbqvvubtnw.supabase.co
- Site URL et Redirect URLs Supabase Auth : configurés sur l'URL publique ci-dessus.
- Le compte administrateur initial est confirmé et son rôle est présent dans public.platform_admins.

Le frontend utilise une clé publishable conçue pour le navigateur. Ne jamais placer de clé service_role, de secret ou de mot de passe dans le frontend ou dans Git.

## Paramètres administrateur actuellement enregistrés
- Réception des frais : +228 92244653 (TMoney) et +228 98393862 (Flooz).
- Opérateurs affichés : TMoney / Flooz.
- WhatsApp support : +228 92244653.
- E-mail support : kobonamarc@gmail.com.
- Instruction : envoyer les frais au numéro correspondant à l'opérateur, puis joindre la preuve de paiement.

Ces coordonnées permettent un processus manuel avec preuve et validation administrative ; elles ne signifient pas qu'une API ou une intégration de paiement TMoney/Flooz est active.

## Rôles
- Les rôles publics sont participant et creator.
- Le rôle annonceur doit être attribué après vérification du porteur de campagne par l'administration.
- L'accès administrateur est géré dans public.platform_admins, jamais depuis des métadonnées modifiables par le navigateur.

Après vérification d'un annonceur, l'administrateur peut utiliser « Activer annonceur » dans la section Comptes annonceurs. En secours :

    update public.profiles
    set account_type = 'advertiser', updated_at = now()
    where id = 'UUID_DU_COMPTE_ANNONCEUR';

## Règles financières du pilote
- Frais de service : 10 % du budget des récompenses, arrondis au XOF supérieur, minimum 100 XOF, calculés côté base.
- Les frais de service sont réglés manuellement avec preuve ; l'administration doit vérifier le paiement avant toute activation.
- Les récompenses sont transférées directement par l'annonceur au participant. AfriReach ne conserve pas les fonds des récompenses.
- Aucun paiement automatisé n'est intégré.

## Documents légaux et lancement
Les pages conditions.html et confidentialite.html sont des versions de travail. Elles doivent être complétées et vérifiées avant toute ouverture commerciale. L'inscription exige leur acceptation et la confirmation de l'âge minimum de 18 ans.

Avant toute campagne réelle :
1. Faire vérifier les conditions, la politique de confidentialité et les obligations réglementaires/fiscales applicables.
2. Définir les règles de modération, les critères d'annonceurs, les preuves acceptées et les procédures de litige.
3. Tester avec des comptes distincts participant, créateur, annonceur et administrateur.
4. Tester les permissions RLS, les téléversements privés, l'accès aux preuves et toutes les transitions de statut.
5. Vérifier que chaque mission respecte les règles des plateformes tierces : aucune incitation artificielle aux vues, likes, commentaires, abonnements ou abonnés.
6. N'accepter aucun fonds et ne pas lancer de campagnes commerciales tant que ces contrôles ne sont pas terminés.
