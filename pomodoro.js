import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('pomodoro_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('ended_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    return res.status(200).json(data || []);
  }

  if (req.method === 'POST') {
    const minutes = Number(req.body?.duration_minutes);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
      return res.status(400).json({ error: 'Duration must be between 1 and 180 minutes.' });
    }
    const taskId = req.body?.task_id ? Number(req.body.task_id) : null;
    const row = {
      user_id: user.id,
      duration_minutes: Math.round(minutes),
      task_id: taskId,
      mode: String(req.body?.mode || 'focus').slice(0, 20),
      ended_at: new Date().toISOString(),
    };
    const { data, error } = await supabase.from('pomodoro_sessions').insert(row).select('*').single();
    if (error) throw error;
    return res.status(201).json(data);
  }

  res.status(405).json({ error: 'Method not allowed' });
});
