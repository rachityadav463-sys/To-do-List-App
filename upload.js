import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

const MAX_BYTES = 6 * 1024 * 1024;

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'POST') {
    const { fileName, fileBase64, contentType } = req.body || {};
    if (!fileName || !fileBase64) return res.status(400).json({ error: 'fileName and fileBase64 are required.' });
    const buffer = Buffer.from(fileBase64, 'base64');
    if (buffer.length > MAX_BYTES) return res.status(400).json({ error: 'File is too large (max 6 MB).' });
    const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-80);
    const path = `${user.id}/${Date.now()}-${safeName}`;
    const { error } = await supabase.storage
      .from('attachments')
      .upload(path, buffer, { contentType: contentType || 'application/octet-stream', upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from('attachments').getPublicUrl(path);
    return res.status(200).json({ url: data.publicUrl, path });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
