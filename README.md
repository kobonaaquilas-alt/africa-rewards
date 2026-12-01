# AfriReach

AfriReach est une plateforme indépendante qui met en relation annonceurs, créateurs et participants autour de campagnes transparentes.

## État actuel
- Site public responsive et installable (PWA) : https://kobonaaquilas-alt.github.io/africa-rewards/
- Déploiement GitHub Pages via GitHub Actions.
- Inscription et connexion Supabase avec confirmation e-mail, consentement légal et âge minimum de 18 ans.
- Espaces participant/créateur et annonceur ; création de campagnes en brouillon.
- Candidatures, preuves privées des missions et des transferts, confirmation ou contestation des paiements directs.
- Espace administrateur, modération, paramètres de paiement et journal d'audit.
- Coordonnées de réception des frais et contacts support configurés dans Supabase.

## Fonctionnement actuel
- Aucun achat artificiel d'abonnés, de likes, de commentaires ou de vues.
- Aucune mission qui manipule les statistiques ou enfreint les conditions des plateformes tierces.
- Frais de service indicatifs du pilote : 10 % du budget des récompenses, arrondis au XOF supérieur, minimum 100 XOF, calculés côté base.
- Les récompenses sont transférées directement par l'annonceur au participant ; AfriReach ne conserve pas ces fonds.
- Les frais de service sont réglés manuellement avec preuve et validation administrative. Aucun paiement automatisé n'est intégré.
- Les coordonnées Flooz/TMoney sont des coordonnées de réception communiquées par l'administrateur ; leur configuration ne constitue pas une intégration opérateur.
- Les paiements sont manuels : frais de service par TMoney/Flooz avec preuve et validation administrative ; récompenses transférées directement par l'annonceur au participant avec preuve. Les intégrations automatisées restent inactives.
- Les formalités juridiques, fiscales et de protection des données applicables restent à vérifier par l'exploitant ; leur vérification ne constitue pas un verrou technique du site.

## Configuration
Lire supabase/SETUP.md pour l'architecture, les rôles, les règles financières, les paramètres actuels et les contrôles avant lancement.

Ne jamais placer une clé service_role, un secret ou un mot de passe dans le frontend ou dans Git.
