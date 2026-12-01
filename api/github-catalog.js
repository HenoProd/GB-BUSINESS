const crypto = require('crypto');

const OWNER = 'HenoProd';
const REPO = 'GB-BUSINESS-';
const API = 'https://api.github.com';
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || '';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function verifySession(token) {
  try {
    const [body, signature] = String(token || '').split('.');
    if (!body || !signature || !SESSION_SECRET || !EMAIL) return false;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    if (!safeEqual(signature, expected)) return false;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return payload.exp > Date.now() && payload.email === EMAIL;
  } catch (_) {
    return false;
  }
}

async function github(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `GitHub a répondu avec le statut ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function isSafeAssetPath(path) {
  return typeof path === 'string' &&
    path.length <= 220 &&
    /^assets\/[^/\\\u0000-\u001F]+$/.test(path) &&
    path !== 'assets/.' &&
    path !== 'assets/..';
}

function cleanProducts(input) {
  if (!Array.isArray(input) || input.length > 300) throw new Error('Catalogue invalide ou trop volumineux.');
  return input.map((p) => {
    if (!p || !Number.isFinite(Number(p.id)) || !String(p.name || '').trim()) throw new Error('Un article contient des informations invalides.');
    const image = String(p.image || 'assets/logo.jpg');
    if (!isSafeAssetPath(image)) throw new Error('Chemin d’image non autorisé.');
    return {
      id: Number(p.id),
      name: String(p.name).slice(0, 140),
      category: String(p.category || 'Autres').slice(0, 100),
      price: p.price === null || p.price === '' || p.price === undefined ? null : Number(p.price),
      currency: p.currency === 'CDF' ? 'CDF' : 'USD',
      description: String(p.description || '').slice(0, 1200),
      image
    };
  });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée.' });
  if (!GITHUB_TOKEN) return res.status(500).json({ error: 'La variable GITHUB_TOKEN manque dans les paramètres Vercel.' });

  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (_) { return {}; } })() : (req.body || {});
  if (!verifySession(body.token)) return res.status(401).json({ error: 'Session administrateur expirée. Reconnectez-vous.' });

  try {
    const products = cleanProducts(body.products);
    const uploads = Array.isArray(body.uploads) ? body.uploads : [];
    const requestedDeletes = Array.isArray(body.deletePaths) ? body.deletePaths : [];
    if (uploads.length > 10) throw new Error('Maximum 10 images par synchronisation.');

    const uploadEntries = [];
    for (const upload of uploads) {
      const path = String(upload.path || '');
      const data = String(upload.data || '');
      if (!/^assets\/[a-z0-9-]+-[0-9]+\.jpg$/i.test(path)) throw new Error('Nom de fichier image non autorisé.');
      const match = data.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
      if (!match) throw new Error('Une image reçue n’est pas au format JPEG valide.');
      const buffer = Buffer.from(match[1], 'base64');
      if (!buffer.length || buffer.length > 2800000) throw new Error('Une image dépasse la taille maximale autorisée (2,8 Mo après compression).');
      uploadEntries.push({ path, content: buffer.toString('base64'), encoding: 'base64' });
    }

    const referenced = new Set(products.map(p => p.image));
    const protectedPaths = new Set(['assets/logo.jpg', 'assets/banniere-articles.png']);
    const deletePaths = [...new Set(requestedDeletes.map(String))].filter(path =>
      isSafeAssetPath(path) && !referenced.has(path) && !protectedPaths.has(path)
    );

    const repo = await github(`/repos/${OWNER}/${REPO}`);
    const branch = repo.default_branch || 'main';
    const ref = await github(`/repos/${OWNER}/${REPO}/git/ref/heads/${encodeURIComponent(branch)}`);
    const parentSha = ref.object.sha;
    const parentCommit = await github(`/repos/${OWNER}/${REPO}/git/commits/${parentSha}`);
    const entries = [];

    for (const upload of uploadEntries) {
      const blob = await github(`/repos/${OWNER}/${REPO}/git/blobs`, {
        method: 'POST', body: JSON.stringify({ content: upload.content, encoding: upload.encoding })
      });
      entries.push({ path: upload.path, mode: '100644', type: 'blob', sha: blob.sha });
    }

    const productsSource = '/* Catalogue GB BUSINESS — images stockées dans assets/. */\nwindow.GB_PRODUCTS = ' + JSON.stringify(products, null, 2) + ';\n';
    const productsBlob = await github(`/repos/${OWNER}/${REPO}/git/blobs`, {
      method: 'POST', body: JSON.stringify({ content: productsSource, encoding: 'utf-8' })
    });
    entries.push({ path: 'products.js', mode: '100644', type: 'blob', sha: productsBlob.sha });
    for (const path of deletePaths) entries.push({ path, mode: '100644', type: 'blob', sha: null });

    const tree = await github(`/repos/${OWNER}/${REPO}/git/trees`, {
      method: 'POST', body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree: entries })
    });
    const commit = await github(`/repos/${OWNER}/${REPO}/git/commits`, {
      method: 'POST', body: JSON.stringify({
        message: `GB BUSINESS: synchronisation du catalogue (${new Date().toISOString()})`,
        tree: tree.sha,
        parents: [parentSha]
      })
    });
    await github(`/repos/${OWNER}/${REPO}/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false })
    });

    return res.status(200).json({
      success: true,
      message: 'Catalogue synchronisé avec GitHub. Vercel va lancer un nouveau déploiement.',
      commit: commit.sha,
      branch,
      productCount: products.length,
      uploadedImages: uploadEntries.length,
      deletedImages: deletePaths.length
    });
  } catch (error) {
    console.error('GitHub catalogue sync:', error);
    const status = error.status === 409 || error.status === 422 ? 409 : 500;
    return res.status(status).json({ error: error.message || 'Impossible de synchroniser le catalogue avec GitHub.' });
  }
};
