import supabase from './db-client.js';
import { withHandler, requireUser } from './_shared.js';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const RECURRENCES = ['none', 'daily', 'weekly', 'monthly'];

function sanitize(body, userId, { partial = false } = {}) {
  const b = body || {};
  const out = {};
  if (!partial) out.user_id = userId;
  if (b.title !== undefined) out.title = String(b.title).trim();
  if (b.description !== undefined) out.description = b.description ? String(b.description) : null;
  if (b.category_id !== undefined) out.category_id = b.category_id == null || b.category_id === '' ? null : Number(b.category_id);
  if (b.priority !== undefined) out.priority = PRIORITIES.includes(b.priority) ? b.priority : 'medium';
  if (b.status !== undefined) out.status = b.status === 'completed' ? 'completed' : 'pending';
  if (b.due_date !== undefined) out.due_date = b.due_date || null;
  if (b.due_time !== undefined) out.due_time = b.due_time || null;
  if (b.tags !== undefined) out.tags = Array.isArray(b.tags) ? b.tags.map(String).filter(Boolean).slice(0, 12) : [];
  if (b.subtasks !== undefined) out.subtasks = Array.isArray(b.subtasks) ? b.subtasks : [];
  if (b.attachments !== undefined) out.attachments = Array.isArray(b.attachments) ? b.attachments : [];
  if (b.reminders !== undefined) out.reminders = Array.isArray(b.reminders) ? b.reminders : [];
  if (b.notes !== undefined) out.notes = b.notes ? String(b.notes) : null;
  if (b.recurrence !== undefined) out.recurrence = RECURRENCES.includes(b.recurrence) ? b.recurrence : 'none';
  if (b.important !== undefined) out.important = !!b.important;
  if (b.completed_at !== undefined) out.completed_at = b.completed_at || null;
  if (out.status === 'completed' && out.completed_at === undefined) out.completed_at = new Date().toISOString();
  if (out.status === 'pending') out.completed_at = null;
  return out;
}

export default withHandler(async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return res.status(200).json(data || []);
  }

  if (req.method === 'POST') {
    const list = Array.isArray(req.body?.tasks) ? req.body.tasks : [req.body];
    const rows = list
      .map((item) => sanitize(item, user.id))
      .filter((r) => r.title && r.title.length > 0)
      .map((r) => ({ ...r, updated_at: new Date().toISOString() }));
    if (!rows.length) return res.status(400).json({ error: 'A task title is required.' });
    if (rows.length > 500) return res.status(400).json({ error: 'You can import at most 500 tasks at once.' });
    const { data, error } = await supabase.from('tasks').insert(rows).select('*');
    if (error) throw error;
    return res.status(201).json(Array.isArray(req.body?.tasks) ? data : data?.[0]);
  }

  if (req.method === 'PUT') {
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Task id is required.' });
    const patch = sanitize(req.body, user.id, { partial: true });
    if (patch.title !== undefined && !patch.title) return res.status(400).json({ error: 'Task title cannot be empty.' });
    patch.updated_at = new Date().toISOString();
    const { data, error } = await supabase
      .from('tasks')
      .update(patch)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (error) throw error;
    return res.status(200).json(data);
  }

  if (req.method === 'DELETE') {
    if (req.body?.all) {
      const { error } = await supabase.from('tasks').delete().eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true, cleared: true });
    }
    const { id } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Task id is required.' });
    const { error } = await supabase.from('tasks').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
});
