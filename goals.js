import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('daily_goals')
      .select('*')
      .eq('user_id', user.id)
      .order('goal_date', { ascending: false });
    if (error) throw error;
    return res.status(200).json(data || []);
  }

  if (req.method === 'POST') {
    const goalDate = String(req.body?.goal_date || '');
    const target = Number(req.body?.target_count);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(goalDate)) return res.status(400).json({ error: 'goal_date must be YYYY-MM-DD.' });
    if (!Number.isFinite(target) || target < 0 || target > 100) {
      return res.status(400).json({ error: 'Target must be between 0 and 100.' });
    }
    const { data: existing, error: findError } = await supabase
      .from('daily_goals')
      .select('id')
      .eq('user_id', user.id)
      .eq('goal_date', goalDate)
      .maybeSingle();
    if (findError) throw findError;

    if (target === 0) {
      if (existing) await supabase.from('daily_goals').delete().eq('id', existing.id);
      return res.status(200).json({ goal_date: goalDate, target_count: 0, removed: true });
    }

    if (existing) {
      const { data, error } = await supabase
        .from('daily_goals')
        .update({ target_count: target })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    const { data, error } = await supabase
      .from('daily_goals')
      .insert({ user_id: user.id, goal_date: goalDate, target_count: target })
      .select('*')
      .single();
    if (error) throw error;
    return res.status(201).json(data);
  }

  res.status(405).json({ error: 'Method not allowed' });
});
