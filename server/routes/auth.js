const express = require('express');
const { google } = require('googleapis');
const { createOAuthClient } = require('../services/gmail');
const { getDb } = require('../database/init');

const router = express.Router();

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Redirect to Google OAuth consent screen
router.get('/google', (req, res) => {
  const oauth2Client = createOAuthClient();
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
  res.redirect(url);
});

// OAuth callback
router.get('/callback', async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) {
      return res.redirect(`${CLIENT_URL}?error=no_code`);
    }

    const oauth2Client = createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);

    // Store tokens in session
    req.session.tokens = tokens;

    // Fetch user profile
    oauth2Client.setCredentials(tokens);
    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    const profile = await gmail.users.getProfile({ userId: 'me' });
    req.session.email = profile.data.emailAddress;

    // Persist in DB for multi-account support
    const db = getDb();
    db.prepare(
      `INSERT INTO accounts (email, access_token, refresh_token, token_expiry, is_primary)
       VALUES (?, ?, ?, ?, 1)
       ON CONFLICT(email) DO UPDATE SET
         access_token  = excluded.access_token,
         refresh_token = COALESCE(excluded.refresh_token, accounts.refresh_token),
         token_expiry  = excluded.token_expiry,
         updated_at    = datetime('now')`
    ).run(
      profile.data.emailAddress,
      tokens.access_token,
      tokens.refresh_token,
      tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null
    );

    res.redirect(CLIENT_URL);
  } catch (error) {
    console.error('Auth callback error:', error);
    res.redirect(`${CLIENT_URL}?error=auth_failed`);
  }
});

// Check authentication status
router.get('/status', (req, res) => {
  if (req.session && req.session.tokens && req.session.email) {
    res.json({ authenticated: true, email: req.session.email });
  } else {
    res.json({ authenticated: false });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.json({ success: true });
  });
});

module.exports = router;
