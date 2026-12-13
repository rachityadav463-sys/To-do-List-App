import supabase from './db-client.js';

/** Wrap a route handler with CORS + error handling. */
export function withHandler(handler) {
  return async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') return res.status(204).end();
    try {
      return await handler(req, res);
    } catch (err) {
      console.error('API error:', err);
      return res.status(500).json({ error: err?.message || 'Internal server error' });
    }
  };
}

/** Verify the bearer token and return the Supabase user, or respond 401 and return null. */
export async function requireUser(req, res) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return null;
  }
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return null;
  }
  return data.user;
}

export default (req, res) => res.status(404).json({ error: 'Not found' });
