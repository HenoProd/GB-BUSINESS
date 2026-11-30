GB BUSINESS — VERSION AVEC AUTHENTIFICATION ADMINISTRATEUR SANS BASE DE DONNÉES

PUBLICATION
1. Importez le contenu du ZIP dans votre dépôt GitHub connecté à Vercel.
2. Dans Vercel > Project > Settings > Environment Variables, ajoutez :
   ADMIN_EMAIL = gbbusiness033@gmail.com
   ADMIN_PASSWORD_HASH = valeur de hachage scrypt fournie séparément
   ADMIN_SESSION_SECRET = une longue valeur aléatoire privée (au moins 32 caractères)
3. Appliquez ces variables à Production (et Preview si nécessaire), sauvegardez puis redéployez le projet.
4. Ne mettez jamais ces valeurs dans index.html, app.js, GitHub ou un fichier public.

CONNEXION ADMIN
Le formulaire demande le Gmail et le mot de passe. La vérification est faite par /api/admin-auth côté serveur Vercel. Seul le hachage scrypt du mot de passe et la clé de session restent dans les variables d'environnement Vercel. Le mot de passe en clair n'est pas stocké dans le projet. Aucune base de données n'est utilisée. La session expire après 8 heures.

GESTION DU CATALOGUE
L'espace admin permet d'ajouter, modifier et supprimer les articles dans le navigateur. Après chaque modification, cliquez sur « Exporter le site ZIP ». Le ZIP généré contient products.js et les photos dans assets/. Remplacez ensuite les fichiers du dépôt GitHub par ceux du ZIP pour publier les changements.

BANNIÈRE
L'image fournie a été ajoutée dans assets/banniere-articles.png. Le carrousel des articles est placé sous la bannière principale.

CULTIVA PRO
Le footer contient une publicité et le contact WhatsApp +243 971 390 573. L'adresse publique de la plateforme Cultiva PRO reste à renseigner dès qu'elle sera communiquée.
