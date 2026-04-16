const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { generateDraft, categorizeEmail, scoreEmailPriority } = require('../services/claude');
const { getDb } = require('../database/init');

const router = express.Router();
router.use(requireAuth);

// Generate AI draft reply
router.post('/draft', async (req, res) => {
  try {
    const { emailThread, tone, length, category, subject, emailId, threadId } = req.body;

    // Auto-categorize if not provided
    let emailCategory = category;
    if (!emailCategory && emailThread) {
      try {
        emailCategory = await categorizeEmail(emailThread, subject);
      } catch (_) {
        emailCategory = null;
      }
    }

    const draft = await generateDraft(emailThread, {
      tone: tone || 'professional',
      length: length || 'medium',
      category: emailCategory,
    });

    // Save to draft history
    if (emailId && threadId) {
      const db = getDb();
      db.prepare(
        `INSERT INTO draft_history (email_id, thread_id, subject, draft_content, tone, length_preference, category)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(emailId, threadId, subject, draft, tone, length, emailCategory);
    }

    res.json({ draft, category: emailCategory });
  } catch (error) {
    console.error('Error generating draft:', error.message);
    res.status(500).json({ error: 'Failed to generate draft' });
  }
});

// Regenerate draft
router.post('/regenerate', async (req, res) => {
  try {
    const { emailThread, tone, length, category, subject, previousDraft, emailId, threadId } =
      req.body;

    const modifiedThread = `${emailThread}\n\n[Note: A previous draft was rejected by the user. Previous draft: "${previousDraft}". Please generate a meaningfully different reply.]`;

    const draft = await generateDraft(modifiedThread, {
      tone: tone || 'professional',
      length: length || 'medium',
      category,
    });

    // Save to draft history
    if (emailId && threadId) {
      const db = getDb();
      db.prepare(
        `INSERT INTO draft_history (email_id, thread_id, subject, draft_content, tone, length_preference, category)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(emailId, threadId, subject, draft, tone, length, category);
    }

    res.json({ draft, category });
  } catch (error) {
    console.error('Error regenerating draft:', error.message);
    res.status(500).json({ error: 'Failed to regenerate draft' });
  }
});

// Categorize an email
router.post('/categorize', async (req, res) => {
  try {
    const { content, subject } = req.body;
    const category = await categorizeEmail(content, subject);
    res.json({ category });
  } catch (error) {
    console.error('Error categorizing:', error.message);
    res.status(500).json({ error: 'Failed to categorize email' });
  }
});

// Batch-prioritize emails
router.post('/prioritize', async (req, res) => {
  try {
    const { emails } = req.body;
    const scores = await scoreEmailPriority(emails);
    res.json({ scores });
  } catch (error) {
    console.error('Error scoring priority:', error.message);
    res.status(500).json({ error: 'Failed to score emails' });
  }
});

module.exports = router;
