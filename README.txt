GB BUSINESS — SYNCHRONISATION DIRECTE AVEC GITHUB, SANS BASE DE DONNÉES

FONCTIONNEMENT
L’espace administrateur ajoute, modifie et supprime directement les articles dans le dépôt GitHub HenoProd/GB-BUSINESS. Les photos sont enregistrées dans assets/ et le catalogue dans products.js. Chaque synchronisation crée un commit GitHub ; le déploiement Vercel connecté au dépôt se déclenche automatiquement.

VARIABLES VERCEL À CONFIGURER
Dans Vercel > Project > Settings > Environment Variables, configurez :
- ADMIN_EMAIL = gbbusiness033@gmail.com
- ADMIN_PASSWORD_HASH = hachage scrypt du mot de passe administrateur (selon le sel défini dans api/admin-auth.js)
- ADMIN_SESSION_SECRET = secret aléatoire privé d’au moins 32 caractères
- GITHUB_TOKEN = jeton GitHub privé avec accès au dépôt HenoProd/GB-BUSINESS et permission Contents: Read and write

CRÉER LE JETON GITHUB
1. Sur GitHub, ouvrez Settings > Developer settings > Personal access tokens > Fine-grained tokens.
2. Générez un jeton limité au dépôt HenoProd/GB-BUSINESS.
3. Donnez la permission Repository permissions > Contents : Read and write. Metadata reste en lecture seule.
4. Copiez le jeton une seule fois et enregistrez-le dans Vercel comme variable GITHUB_TOKEN. Ne le placez jamais dans GitHub, app.js, index.html ou un fichier public.
5. Appliquez les variables à Production et Preview, puis redéployez Vercel.

SÉCURITÉ
L’API /api/github-catalog vérifie la session administrateur signée côté serveur avant tout accès à GitHub. Le jeton GitHub reste uniquement dans les variables d’environnement Vercel. Les images envoyées par le navigateur sont redimensionnées et compressées en JPEG avant leur transfert. Aucune base de données n’est utilisée.

IMPORTANT
Le dépôt configuré dans api/github-catalog.js est HenoProd/GB-BUSINESS. Si le nom du propriétaire, du dépôt ou la branche change, adaptez la configuration serveur. Les mises à jour GitHub déclenchent un nouveau déploiement Vercel ; l’affichage public se met à jour une fois ce déploiement terminé.

AUTHENTIFICATION ADMIN
Configurez ADMIN_EMAIL, ADMIN_PASSWORD_HASH et ADMIN_SESSION_SECRET. Le mot de passe est vérifié par hachage scrypt côté serveur ; ne stockez jamais le mot de passe en clair dans les fichiers publics.
