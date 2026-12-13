import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

const DEFAULT_PROFILE = {
  weekly_goal: 10,
  default_priority: 'medium',
  week_starts_on: 'monday',
  notifications_enabled: true,
  daily_summary: true,
  theme: 'light',
};

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) throw error;
    if (data) return res.status(200).json(data);
    const { data: created, error: insertError } = await supabase
      .from('profiles')
      .insert({
        user_id: user.id,
        full_name: (user.user_metadata?.full_name || user.user_metadata?.name || '').toString().slice(0, 80),
        email: user.email || '',
        ...DEFAULT_PROFILE,
      })
      .select('*')
      .single();
    if (insertError) throw insertError;
    return res.status(200).json(created);
  }

  if (req.method === 'PUT') {
    const patch = {};
    const b = req.body || {};
    if (b.full_name !== undefined) patch.full_name = String(b.full_name).trim().slice(0, 80);
    if (b.weekly_goal !== undefined) {
      const g = Number(b.weekly_goal);
      if (!Number.isFinite(g) || g < 1 || g > 200) return res.status(400).json({ error: 'Weekly goal must be between 1 and 200.' });
      patch.weekly_goal = Math.round(g);
    }
    if (['low', 'medium', 'high', 'urgent'].includes(b.default_priority)) patch.default_priority = b.default_priority;
    if (['sunday', 'monday'].includes(b.week_starts_on)) patch.week_starts_on = b.week_starts_on;
    if (['light', 'dark'].includes(b.theme)) patch.theme = b.theme;
    if (typeof b.notifications_enabled === 'boolean') patch.notifications_enabled = b.notifications_enabled;
    if (typeof b.daily_summary === 'boolean') patch.daily_summary = b.daily_summary;
    if (Object.keys(patch).length === 0) return res.status(400).json({ error: 'No valid fields to update.' });
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (error) throw error;
    return res.status(200).json(data);
  }

  res.status(405).json({ error: 'Method not allowed' });
});
