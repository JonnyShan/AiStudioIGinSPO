const { google } = require('googleapis');

function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/callback'
  );
}

function getAuthenticatedClient(tokens) {
  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials(tokens);

  // Auto-refresh: update tokens in memory when refreshed
  oauth2Client.on('tokens', (newTokens) => {
    if (newTokens.refresh_token) {
      tokens.refresh_token = newTokens.refresh_token;
    }
    tokens.access_token = newTokens.access_token;
    tokens.expiry_date = newTokens.expiry_date;
  });

  return oauth2Client;
}

function getGmailClient(tokens) {
  const auth = getAuthenticatedClient(tokens);
  return google.gmail({ version: 'v1', auth });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getHeader(headers, name) {
  const h = (headers || []).find(
    (hdr) => hdr.name.toLowerCase() === name.toLowerCase()
  );
  return h ? h.value : '';
}

function getBody(payload) {
  if (!payload) return { text: '', html: '' };

  let text = '';
  let html = '';

  if (payload.mimeType === 'text/plain' && payload.body && payload.body.data) {
    text = Buffer.from(payload.body.data, 'base64').toString('utf-8');
  } else if (payload.mimeType === 'text/html' && payload.body && payload.body.data) {
    html = Buffer.from(payload.body.data, 'base64').toString('utf-8');
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const partBody = getBody(part);
      if (partBody.text && !text) text = partBody.text;
      if (partBody.html && !html) html = partBody.html;
    }
  }

  return { text, html };
}

function extractUnsubscribeUrl(header) {
  if (!header) return null;
  const urlMatch = header.match(/<(https?:\/\/[^>]+)>/);
  return urlMatch ? urlMatch[1] : null;
}

function parseMessage(message) {
  const headers = message.payload ? message.payload.headers : [];
  const body = getBody(message.payload);
  const listUnsubscribe = getHeader(headers, 'List-Unsubscribe');

  return {
    id: message.id,
    threadId: message.threadId,
    snippet: message.snippet || '',
    from: getHeader(headers, 'From'),
    to: getHeader(headers, 'To'),
    cc: getHeader(headers, 'Cc'),
    subject: getHeader(headers, 'Subject'),
    date: getHeader(headers, 'Date'),
    messageId: getHeader(headers, 'Message-ID'),
    inReplyTo: getHeader(headers, 'In-Reply-To'),
    references: getHeader(headers, 'References'),
    labelIds: message.labelIds || [],
    isUnread: (message.labelIds || []).includes('UNREAD'),
    isStarred: (message.labelIds || []).includes('STARRED'),
    body,
    hasUnsubscribe: !!listUnsubscribe,
    unsubscribeUrl: extractUnsubscribeUrl(listUnsubscribe),
  };
}

// ---------------------------------------------------------------------------
// API methods
// ---------------------------------------------------------------------------

async function listMessages(gmail, { query = '', pageToken, maxResults = 20 } = {}) {
  const params = { userId: 'me', maxResults };
  if (query) params.q = query;
  if (pageToken) params.pageToken = pageToken;

  const response = await gmail.users.messages.list(params);
  const messageRefs = response.data.messages || [];

  // Fetch metadata for each message (lightweight – no body)
  const messages = await Promise.all(
    messageRefs.map(async (ref) => {
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id: ref.id,
        format: 'metadata',
        metadataHeaders: ['From', 'To', 'Subject', 'Date', 'List-Unsubscribe'],
      });
      const hdr = msg.data.payload ? msg.data.payload.headers : [];
      return {
        id: msg.data.id,
        threadId: msg.data.threadId,
        snippet: msg.data.snippet || '',
        from: getHeader(hdr, 'From'),
        to: getHeader(hdr, 'To'),
        subject: getHeader(hdr, 'Subject'),
        date: getHeader(hdr, 'Date'),
        labelIds: msg.data.labelIds || [],
        isUnread: (msg.data.labelIds || []).includes('UNREAD'),
        isStarred: (msg.data.labelIds || []).includes('STARRED'),
        hasUnsubscribe: !!getHeader(hdr, 'List-Unsubscribe'),
      };
    })
  );

  return {
    messages,
    nextPageToken: response.data.nextPageToken || null,
    resultSizeEstimate: response.data.resultSizeEstimate || 0,
  };
}

async function getMessage(gmail, messageId) {
  const response = await gmail.users.messages.get({
    userId: 'me',
    id: messageId,
    format: 'full',
  });
  return parseMessage(response.data);
}

async function getThread(gmail, threadId) {
  const response = await gmail.users.threads.get({
    userId: 'me',
    id: threadId,
    format: 'full',
  });

  const messages = (response.data.messages || []).map(parseMessage);
  return {
    id: response.data.id,
    messages,
    snippet: response.data.snippet || '',
  };
}

async function sendMessage(gmail, { to, subject, body, threadId, inReplyTo, references }) {
  const lines = [
    `To: ${to}`,
    `Subject: ${subject}`,
  ];

  if (inReplyTo) {
    lines.push(`In-Reply-To: ${inReplyTo}`);
    const refs = references ? `${references} ${inReplyTo}` : inReplyTo;
    lines.push(`References: ${refs}`);
  }

  lines.push('Content-Type: text/html; charset=utf-8');
  lines.push('MIME-Version: 1.0');
  lines.push('');
  lines.push(body);

  const raw = Buffer.from(lines.join('\r\n')).toString('base64url');

  const params = {
    userId: 'me',
    requestBody: { raw },
  };

  if (threadId) {
    params.requestBody.threadId = threadId;
  }

  const response = await gmail.users.messages.send(params);
  return response.data;
}

async function modifyMessage(gmail, messageId, { addLabelIds = [], removeLabelIds = [] }) {
  const response = await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: { addLabelIds, removeLabelIds },
  });
  return response.data;
}

async function archiveMessage(gmail, messageId) {
  return modifyMessage(gmail, messageId, { removeLabelIds: ['INBOX'] });
}

async function markAsRead(gmail, messageId) {
  return modifyMessage(gmail, messageId, { removeLabelIds: ['UNREAD'] });
}

async function markAsUnread(gmail, messageId) {
  return modifyMessage(gmail, messageId, { addLabelIds: ['UNREAD'] });
}

module.exports = {
  createOAuthClient,
  getAuthenticatedClient,
  getGmailClient,
  listMessages,
  getMessage,
  getThread,
  sendMessage,
  modifyMessage,
  archiveMessage,
  markAsRead,
  markAsUnread,
};
