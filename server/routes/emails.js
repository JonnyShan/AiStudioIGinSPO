const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  getGmailClient,
  listMessages,
  getMessage,
  getThread,
  sendMessage,
  archiveMessage,
  markAsRead,
  markAsUnread,
} = require('../services/gmail');

const router = express.Router();
router.use(requireAuth);

// List emails with optional search
router.get('/', async (req, res) => {
  try {
    const gmail = getGmailClient(req.session.tokens);
    const { query, pageToken, maxResults } = req.query;
    const result = await listMessages(gmail, {
      query: query || '',
      pageToken: pageToken || undefined,
      maxResults: parseInt(maxResults) || 20,
    });
    res.json(result);
  } catch (error) {
    console.error('Error listing emails:', error.message);
    if (error.code === 401 || error.status === 401) {
      return res.status(401).json({ error: 'Token expired. Please re-authenticate.' });
    }
    res.status(500).json({ error: 'Failed to fetch emails' });
  }
});

// Get single email (full body)
router.get('/:id', async (req, res) => {
  try {
    const gmail = getGmailClient(req.session.tokens);
    const message = await getMessage(gmail, req.params.id);
    res.json(message);
  } catch (error) {
    console.error('Error getting email:', error.message);
    res.status(500).json({ error: 'Failed to fetch email' });
  }
});

// Get full thread
router.get('/thread/:threadId', async (req, res) => {
  try {
    const gmail = getGmailClient(req.session.tokens);
    const thread = await getThread(gmail, req.params.threadId);
    res.json(thread);
  } catch (error) {
    console.error('Error getting thread:', error.message);
    res.status(500).json({ error: 'Failed to fetch thread' });
  }
});

// Send email / reply
router.post('/send', async (req, res) => {
  try {
    const gmail = getGmailClient(req.session.tokens);
    const { to, subject, body, threadId, inReplyTo, references } = req.body;
    const result = await sendMessage(gmail, {
      to,
      subject,
      body,
      threadId,
      inReplyTo,
      references,
    });
    res.json(result);
  } catch (error) {
    console.error('Error sending email:', error.message);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

// Archive
router.post('/:id/archive', async (req, res) => {
  try {
    const gmail = getGmailClient(req.session.tokens);
    await archiveMessage(gmail, req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error archiving email:', error.message);
    res.status(500).json({ error: 'Failed to archive email' });
  }
});

// Mark as read
router.post('/:id/read', async (req, res) => {
  try {
    const gmail = getGmailClient(req.session.tokens);
    await markAsRead(gmail, req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking as read:', error.message);
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

// Mark as unread
router.post('/:id/unread', async (req, res) => {
  try {
    const gmail = getGmailClient(req.session.tokens);
    await markAsUnread(gmail, req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking as unread:', error.message);
    res.status(500).json({ error: 'Failed to mark as unread' });
  }
});

module.exports = router;
