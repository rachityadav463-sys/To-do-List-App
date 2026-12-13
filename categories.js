import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

const DEFAULT_CATEGORIES = [
  { name: 'Personal', color: '#6366f1', icon: 'user', sort_order: 1 },
  { name: 'Work', color: '#0ea5e9', icon: 'briefcase', sort_order: 2 },
  { name: 'Study', color: '#8b5cf6', icon: 'book-open', sort_order: 3 },
  { name: 'Shopping', color: '#f59e0b', icon: 'shopping-cart', sort_order: 4 },
  { name: 'Health', color: '#10b981', icon: 'heart-pulse', sort_order: 5 },
  { name: 'Projects', color: '#ec4899', icon: 'folder', sort_order: 6 },
  { name: 'Finance', color: '#14b8a6', icon: 'wallet', sort_order: 7 },
  { name: 'Important', color: '#ef4444', icon: 'gem', sort_order: 8 },
];

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    if (!data || data.length === 0) {
      const rows = DEFAULT_CATEGORIES.map((c) => ({ ...c, user_id: user.id, is_default: true }));
      const { data: created, error: insertError } = await supabase.from('categories').insert(rows).select('*');
      if (insertError) throw insertError;
      return res.status(200).json(created || []);
    }
    return res.status(200).json(data);
  }

  if (req.method === 'POST') {
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Category name is required.' });
    if (name.length > 40) return res.status(400).json({ error: 'Category name is too long (max 40 characters).' });
    const { data: existing } = await supabase
      .from('categories')
      .select('id')
      .eq('user_id', user.id)
      .ilike('name', name)
      .maybeSingle();
    if (existing) return res.status(400).json({ error: 'A category with that name already exists.' });
    const { data: maxRow } = await supabase
      .from('categories')
      .select('sort_order')
      .eq('user_id', user.id)
      .order('sort_order', { ascending: false })
      .limit(1)
      .maybeSingle();
    const row = {
      user_id: user.id,
      name,
      color: /^#[0-9a-fA-F]{6}$/.test(req.body?.color || '') ? req.body.color : '#6366f1',
      icon: String(req.body?.icon || 'folder').slice(0, 30),
      sort_order: (maxRow?.sort_order || 0) + 1,
      is_default: false,
    };
    const { data, error } = await supabase.from('categories').insert(row).select('*').single();
    if (error) throw error;
    return res.status(201).json(data);
  }

  if (req.method === 'PUT') {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Category id is required.' });
    const patch = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) return res.status(400).json({ error: 'Category name is required.' });
      patch.name = name.slice(0, 40);
    }
    if (req.body.color !== undefined && /^#[0-9a-fA-F]{6}$/.test(req.body.color)) patch.color = req.body.color;
    if (req.body.icon !== undefined) patch.icon = String(req.body.icon).slice(0, 30);
    const { data, error } = await supabase
      .from('categories')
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
    if (!id) return res.status(400).json({ error: 'Category id is required.' });
    await supabase.from('tasks').update({ category_id: null }).eq('category_id', id).eq('user_id', user.id);
    const { error } = await supabase.from('categories').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
