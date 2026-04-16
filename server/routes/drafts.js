const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getDb } = require('../database/init');

const router = express.Router();
router.use(requireAuth);

// List draft history
router.get('/', (req, res) => {
  const db = getDb();
  const { page = 1, limit = 20, status } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let query = 'SELECT * FROM draft_history';
  const params = [];

  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const drafts = db.prepare(query).all(...params);
  res.json(drafts);
});

// Get single draft
router.get('/:id', (req, res) => {
  const db = getDb();
  const draft = db.prepare('SELECT * FROM draft_history WHERE id = ?').get(req.params.id);
  if (!draft) return res.status(404).json({ error: 'Draft not found' });
  res.json(draft);
});

// Update draft status
router.put('/:id', (req, res) => {
  const db = getDb();
  const { status } = req.body;
  db.prepare('UPDATE draft_history SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// Delete draft
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM draft_history WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
