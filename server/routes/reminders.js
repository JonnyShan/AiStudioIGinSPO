const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getDb } = require('../database/init');

const router = express.Router();
router.use(requireAuth);

// List reminders
router.get('/', (req, res) => {
  const db = getDb();
  const { status = 'pending' } = req.query;
  const reminders = db
    .prepare('SELECT * FROM reminders WHERE status = ? ORDER BY remind_at ASC')
    .all(status);
  res.json(reminders);
});

// Check for due reminders
router.get('/check', (req, res) => {
  const db = getDb();
  const now = new Date().toISOString();
  const due = db
    .prepare('SELECT * FROM reminders WHERE status = ? AND remind_at <= ?')
    .all('pending', now);
  res.json(due);
});

// Create reminder
router.post('/', (req, res) => {
  const db = getDb();
  const { email_id, thread_id, subject, sender, remind_at } = req.body;

  const result = db
    .prepare(
      `INSERT INTO reminders (email_id, thread_id, subject, sender, remind_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(email_id, thread_id, subject, sender, remind_at);

  res.json({ id: result.lastInsertRowid });
});

// Update reminder status
router.put('/:id', (req, res) => {
  const db = getDb();
  const { status } = req.body;
  db.prepare('UPDATE reminders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// Delete reminder
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM reminders WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
