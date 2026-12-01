# Configuration et exploitation — AfriReach

Ce guide concerne exclusivement le projet Supabase AfriReach (jdzseeodhdzbqvvubtnw). Ne jamais exécuter ces commandes dans une base AQUI NET HUB.

## Infrastructure vérifiée
- Projet Supabase dédié, région eu-west-1.
- 8 tables métier et de paramétrage, avec RLS activé.
- Création automatique du profil après inscription.
- Le rôle demandé est enregistré à l'inscription ; l'accès annonceur reste attribué par l'administration après vérification.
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
- Les profils enregistrent le rôle demandé (participant, créateur ou annonceur).
- Un compte demandant le rôle annonceur reste participant jusqu'à sa validation manuelle par l'administration.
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

## Durcissement technique du 1er décembre 2026
- La demande de rôle annonceur est conservée séparément du rôle actif ; elle est visible dans l'administration.
- Les privilèges de table dangereux ou inutiles (TRUNCATE, DELETE, REFERENCES, TRIGGER) sont retirés des rôles publics ; le rôle anon ne reçoit plus de droits sur les tables métier.
- Le participant dispose désormais d'un historique des paiements et des actions de confirmation/contestation dans son espace.
- Vérification Supabase : RLS activé sur les tables métier ; bucket de preuves privé ; aucune Edge Function de paiement automatisé n'est déployée.
- Alerte restante : la protection des mots de passe compromis est désactivée dans Supabase Auth. L'activer dans les paramètres Auth avant toute ouverture commerciale.

## Verrouillage du mode pilote
- Le paramètre `commercial_launch_enabled` est à `false` par défaut.
- Tant qu'il reste désactivé, la base refuse le passage d'une campagne en paiement, examen commercial ou activation ; l'insertion d'une preuve de frais est également bloquée.
- Ce verrou doit rester fermé jusqu'à validation juridique, conformité des données personnelles, sécurité et règles des plateformes. Il ne doit pas être activé depuis le navigateur.

## Protection des données et transferts internationaux
- Le stockage Supabase est situé en Europe de l'Ouest, donc hors du Togo.
- La loi togolaise n° 2019-014, articles 6, 10 et 28 à 30, doit être examinée avec l'IPDCP : formalité de déclaration applicable, identité du responsable, finalités, durées de conservation, sous-traitant et transfert vers pays tiers.
- Contact officiel IPDCP : contact@ipdcp.tg ; (+228) 22 25 13 34 / 70 36 33 33.
- Les pages juridiques restent des projets : identité juridique/adresse de l'exploitant et durées de conservation sont encore à compléter.
- La protection Supabase contre les mots de passe compromis est signalée comme désactivée. Cette fonctionnalité est réservée aux offres Pro et supérieures ; ne pas souscrire de forfait uniquement pour le pilote. Utiliser des mots de passe longs et uniques et protéger le compte administrateur par MFA.

## Suspension temporaire des inscriptions
- `signups_enabled=false` par défaut ; le trigger de création de profil refuse aussi les inscriptions directes via l'API Supabase.
- Le site public indique que les inscriptions sont suspendues ; les comptes existants peuvent toujours se connecter.
- Ne passer `signups_enabled` à `true` qu'après confirmation écrite des formalités applicables par l'IPDCP.
