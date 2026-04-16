const Anthropic = require('@anthropic-ai/sdk');
const { getDb } = require('../database/init');

let anthropic;

function getClient() {
  if (!anthropic) {
    anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropic;
}

// ---------------------------------------------------------------------------
// Training-data helpers
// ---------------------------------------------------------------------------

function getTopTrainingExamples(limit = 5) {
  const db = getDb();
  return db
    .prepare(
      `SELECT original_email, original_subject, original_sender,
              drafted_reply, final_sent_version, feedback_rating, category, tone
       FROM training_examples
       WHERE feedback_rating = 1
       ORDER BY updated_at DESC
       LIMIT ?`
    )
    .all(limit);
}

function getSetting(key) {
  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

// ---------------------------------------------------------------------------
// System prompt builder
// ---------------------------------------------------------------------------

function buildSystemPrompt(options = {}) {
  const { tone = 'professional', length = 'medium', category } = options;
  const signature = getSetting('signature') || '';
  const signatureEnabled = getSetting('signature_enabled') === 'true';

  const toneGuides = {
    professional:
      '- Use formal, business-appropriate language\n- Be polite and respectful\n- Use proper greetings and sign-offs',
    friendly:
      '- Be warm and approachable\n- Use a conversational tone\n- Feel free to use casual language while staying professional',
    concise:
      '- Be brief and to the point\n- No unnecessary pleasantries\n- Get straight to the substance',
    detailed:
      '- Be thorough and comprehensive\n- Address all points raised\n- Provide detailed explanations where appropriate',
  };

  const lengthGuides = {
    short: '- Keep the reply to 2-3 sentences maximum',
    medium: '- Aim for 4-6 sentences, covering key points',
    long: '- Provide a comprehensive reply, addressing all points in detail',
  };

  let prompt = `You are an AI email assistant for Max at Gamify (max@gamify.com). You help draft professional email replies.

## Identity
- You are drafting replies on behalf of Max, who works at Gamify
- The email address is max@gamify.com
- Always write as Max, using first person

## Tone: ${tone}
${toneGuides[tone] || toneGuides.professional}

## Length: ${length}
${lengthGuides[length] || lengthGuides.medium}
`;

  if (category) {
    prompt += `\n## Email Category: ${category}\nAdjust your response style for a ${category.toLowerCase()} email.\n`;
  }

  // Inject few-shot examples from training data
  const examples = getTopTrainingExamples();
  if (examples.length > 0) {
    prompt +=
      '\n## Examples of Good Replies\nHere are examples of previously approved replies for reference:\n\n';
    examples.forEach((ex, i) => {
      const reply = ex.final_sent_version || ex.drafted_reply;
      prompt += `### Example ${i + 1}\n`;
      prompt += `**Original email from ${ex.original_sender || 'unknown'}:**\n${(ex.original_email || '').substring(0, 500)}\n\n`;
      prompt += `**Good reply:**\n${reply}\n\n`;
    });
  }

  if (signatureEnabled && signature) {
    prompt += `\n## Email Signature\nAlways end the reply with this signature:\n${signature}\n`;
  }

  prompt += `
## Instructions
- Draft ONLY the reply body text (no subject line, no headers)
- Do not include "Subject:" or "To:" lines
- The reply should be ready to send as-is
- Match the language of the original email when possible
- Be helpful and address all questions or points raised in the email`;

  return prompt;
}

// ---------------------------------------------------------------------------
// AI methods
// ---------------------------------------------------------------------------

async function generateDraft(emailThread, options = {}) {
  const client = getClient();
  const systemPrompt = buildSystemPrompt(options);

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Please draft a reply to this email thread:\n\n${emailThread}`,
      },
    ],
  });

  return response.content[0].text;
}

async function categorizeEmail(emailContent, subject) {
  const client = getClient();

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 100,
    system:
      'You categorize emails into exactly one category. Respond with ONLY the category name, nothing else.',
    messages: [
      {
        role: 'user',
        content: `Categorize this email into one of: Sales, Support, Partnership, Internal, Marketing, Personal, Newsletter, Other\n\nSubject: ${subject}\n\n${(emailContent || '').substring(0, 1000)}`,
      },
    ],
  });

  return response.content[0].text.trim();
}

async function scoreEmailPriority(emails) {
  if (!emails || emails.length === 0) return [];

  const client = getClient();

  const emailSummaries = emails
    .map(
      (e, i) =>
        `${i + 1}. From: ${e.from} | Subject: ${e.subject} | Preview: ${(e.snippet || '').substring(0, 100)}`
    )
    .join('\n');

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 500,
    system:
      'You score email urgency from 1-5 (5=most urgent). Respond with ONLY a JSON array of numbers corresponding to each email, like [3,5,1,2,4]. Consider: direct asks, deadlines, VIP senders, and time-sensitivity.',
    messages: [
      {
        role: 'user',
        content: `Score these emails for urgency (1-5):\n\n${emailSummaries}`,
      },
    ],
  });

  try {
    const text = response.content[0].text.trim();
    const match = text.match(/\[[\d,\s]+\]/);
    if (match) {
      return JSON.parse(match[0]);
    }
    return emails.map(() => 3);
  } catch {
    return emails.map(() => 3);
  }
}

module.exports = {
  generateDraft,
  categorizeEmail,
  scoreEmailPriority,
  buildSystemPrompt,
};
