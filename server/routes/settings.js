const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getDb } = require('../database/init');

const router = express.Router();
router.use(requireAuth);

// Get all settings as key-value object
router.get('/', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const settings = {};
  rows.forEach((row) => {
    settings[row.key] = row.value;
  });
  res.json(settings);
});

// Update one or many settings
router.put('/', (req, res) => {
  const db = getDb();
  const updates = req.body;

  const stmt = db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  );

  const updateMany = db.transaction((entries) => {
    for (const [key, value] of entries) {
      stmt.run(key, String(value));
    }
  });

  updateMany(Object.entries(updates));
  res.json({ success: true });
});

module.exports = router;
