// Vercel Serverless Endpoint: Remote Kill-Switch Controller for Form Studio
// Required env vars in Vercel:
//   FORMSTUDIO_ADMIN_PASSWORD  — Strong admin passphrase
//   GITHUB_TOKEN               — Fine-grained PAT with Contents: Read & Write on pkunakachiri2001/KUNAKATECH
// Optional env vars:
//   GITHUB_REPO                — Defaults to "pkunakachiri2001/KUNAKATECH"
//   GITHUB_BRANCH              — Defaults to "main"

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expectedPassword = process.env.FORMSTUDIO_ADMIN_PASSWORD || '';
  const githubToken = process.env.GITHUB_TOKEN || '';
  const repo = process.env.GITHUB_REPO || 'pkunakachiri2001/KUNAKATECH';
  const branch = process.env.GITHUB_BRANCH || 'main';

  if (!expectedPassword || !githubToken) {
    return res.status(503).json({
      error: 'Remote admin API is not configured. Set FORMSTUDIO_ADMIN_PASSWORD and GITHUB_TOKEN in Vercel environment variables.',
    });
  }

  const { password, active, min_version, blocked_versions, message, download_url } = req.body || {};

  if (!password || password !== expectedPassword) {
    return res.status(401).json({ error: 'Invalid admin password.' });
  }

  const payload = {
    active: Boolean(active),
    min_version: String(min_version || '3.1.0').trim(),
    blocked_versions: Array.isArray(blocked_versions)
      ? blocked_versions.map((v) => String(v).trim()).filter(Boolean)
      : [],
    message: String(
      message || 'Kunaka Tech Form Studio is currently paused for maintenance. Visit kunakatech.tech for updates.'
    ).trim(),
    download_url: String(download_url || 'https://kunakatech.tech/products.html#form-studio').trim(),
  };

  const filePath = 'formstudio-control.json';
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const ghHeaders = {
    Authorization: `Bearer ${githubToken}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'KunakaTech-FormStudio-Admin',
  };

  try {
    const getResp = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers: ghHeaders });
    if (!getResp.ok) {
      return res.status(502).json({ error: `Failed to read control file from GitHub (${getResp.status}).` });
    }
    const existing = await getResp.json();
    const contentBase64 = Buffer.from(JSON.stringify(payload, null, 2) + '\n', 'utf8').toString('base64');

    const putResp = await fetch(apiUrl, {
      method: 'PUT',
      headers: ghHeaders,
      body: JSON.stringify({
        message: `Form Studio control update: active=${payload.active}, min_version=${payload.min_version}`,
        content: contentBase64,
        sha: existing.sha,
        branch,
      }),
    });

    if (!putResp.ok) {
      const errText = await putResp.text().catch(() => '');
      return res.status(502).json({ error: `GitHub update failed (${putResp.status}): ${errText.slice(0, 180)}` });
    }

    return res.status(200).json({ ok: true, control: payload });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Unexpected error updating control file.' });
  }
}
