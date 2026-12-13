import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return res.status(200).json(data || []);
  }

  if (req.method === 'POST') {
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Habit name is required.' });
    const row = {
      user_id: user.id,
      name: name.slice(0, 60),
      icon: String(req.body?.icon || 'flame').slice(0, 30),
      color: /^#[0-9a-fA-F]{6}$/.test(req.body?.color || '') ? req.body.color : '#8b5cf6',
      target_per_week: Math.max(1, Math.min(7, Number(req.body?.target_per_week) || 7)),
    };
    const { data, error } = await supabase.from('habits').insert(row).select('*').single();
    if (error) throw error;
    return res.status(201).json(data);
  }

  if (req.method === 'PUT') {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Habit id is required.' });
    const patch = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) return res.status(400).json({ error: 'Habit name is required.' });
      patch.name = name.slice(0, 60);
    }
    if (req.body.icon !== undefined) patch.icon = String(req.body.icon).slice(0, 30);
    if (req.body.color !== undefined && /^#[0-9a-fA-F]{6}$/.test(req.body.color)) patch.color = req.body.color;
    if (req.body.target_per_week !== undefined) patch.target_per_week = Math.max(1, Math.min(7, Number(req.body.target_per_week) || 7));
    const { data, error } = await supabase
      .from('habits')
      .update(patch)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (error) throw error;
    return res.status(200).json(data);
  }

  if (req.method === 'DELETE') {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Habit id is required.' });
    const { error } = await supabase.from('habits').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
