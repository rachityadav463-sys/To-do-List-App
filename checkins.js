import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('habit_checkins')
      .select('*')
      .eq('user_id', user.id)
      .order('checkin_date', { ascending: false });
    if (error) throw error;
    return res.status(200).json(data || []);
  }

  if (req.method === 'POST') {
    const habitId = Number(req.body?.habit_id);
    const date = String(req.body?.date || '');
    if (!habitId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'habit_id and date (YYYY-MM-DD) are required.' });
    }
    const { data: habit, error: habitError } = await supabase
      .from('habits')
      .select('id')
      .eq('id', habitId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (habitError) throw habitError;
    if (!habit) return res.status(404).json({ error: 'Habit not found.' });

    const { data: existing, error: findError } = await supabase
      .from('habit_checkins')
      .select('id')
      .eq('habit_id', habitId)
      .eq('checkin_date', date)
      .maybeSingle();
    if (findError) throw findError;

    if (existing) {
      const { error } = await supabase.from('habit_checkins').delete().eq('id', existing.id);
      if (error) throw error;
      return res.status(200).json({ checked: false, habit_id: habitId, date });
    }

    const { data, error } = await supabase
      .from('habit_checkins')
      .insert({ habit_id: habitId, user_id: user.id, checkin_date: date })
      .select('*')
      .single();
    if (error) throw error;
    return res.status(201).json({ checked: true, checkin: data });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
