const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getDb } = require('../database/init');

const router = express.Router();
router.use(requireAuth);

// List training examples
router.get('/', (req, res) => {
  const db = getDb();
  const { page = 1, limit = 20, rating } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let query = 'SELECT * FROM training_examples';
  const params = [];

  if (rating) {
    query += ' WHERE feedback_rating = ?';
    params.push(parseInt(rating));
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const examples = db.prepare(query).all(...params);

  let countQuery = 'SELECT COUNT(*) as count FROM training_examples';
  const countParams = [];
  if (rating) {
    countQuery += ' WHERE feedback_rating = ?';
    countParams.push(parseInt(rating));
  }
  const { count } = db.prepare(countQuery).get(...countParams);

  res.json({
    examples,
    total: count,
    page: parseInt(page),
    limit: parseInt(limit),
  });
});

// Add training example
router.post('/', (req, res) => {
  const db = getDb();
  const {
    original_email,
    original_subject,
    original_sender,
    drafted_reply,
    final_sent_version,
    feedback_rating,
    feedback_text,
    category,
    tone,
  } = req.body;

  const result = db
    .prepare(
      `INSERT INTO training_examples
         (original_email, original_subject, original_sender, drafted_reply,
          final_sent_version, feedback_rating, feedback_text, category, tone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      original_email,
      original_subject,
      original_sender,
      drafted_reply,
      final_sent_version || null,
      feedback_rating,
      feedback_text || null,
      category || null,
      tone || null
    );

  res.json({ id: result.lastInsertRowid });
});

// Update training example
router.put('/:id', (req, res) => {
  const db = getDb();
  const {
    original_email,
    original_subject,
    original_sender,
    drafted_reply,
    final_sent_version,
    feedback_rating,
    feedback_text,
    category,
    tone,
  } = req.body;

  db.prepare(
    `UPDATE training_examples SET
       original_email   = COALESCE(?, original_email),
       original_subject = COALESCE(?, original_subject),
       original_sender  = COALESCE(?, original_sender),
       drafted_reply    = COALESCE(?, drafted_reply),
       final_sent_version = COALESCE(?, final_sent_version),
       feedback_rating  = COALESCE(?, feedback_rating),
       feedback_text    = COALESCE(?, feedback_text),
       category         = COALESCE(?, category),
       tone             = COALESCE(?, tone),
       updated_at       = datetime('now')
     WHERE id = ?`
  ).run(
    original_email,
    original_subject,
    original_sender,
    drafted_reply,
    final_sent_version,
    feedback_rating,
    feedback_text,
    category,
    tone,
    req.params.id
  );

  res.json({ success: true });
});

// Delete training example
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM training_examples WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Submit feedback after a draft
router.post('/feedback', (req, res) => {
  const db = getDb();
  const {
    original_email,
    original_subject,
    original_sender,
    drafted_reply,
    final_sent_version,
    feedback_rating,
    feedback_text,
    category,
    tone,
  } = req.body;

  const result = db
    .prepare(
      `INSERT INTO training_examples
         (original_email, original_subject, original_sender, drafted_reply,
          final_sent_version, feedback_rating, feedback_text, category, tone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      original_email,
      original_subject,
      original_sender,
      drafted_reply,
      final_sent_version || null,
      feedback_rating,
      feedback_text || null,
      category || null,
      tone || null
    );

  res.json({ id: result.lastInsertRowid, success: true });
});

module.exports = router;
