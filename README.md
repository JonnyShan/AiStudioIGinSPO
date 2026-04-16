# Gamify Mail - AI-Powered Gmail Client

An AI-powered Gmail client built for **max@gamify.com** that uses Claude to draft contextually appropriate email replies, learn from feedback, and prioritize your inbox.

## Features

- **Gmail Integration** — Full inbox view with search, filters, read/unread status, and pagination
- **AI Draft Reply** — Claude reads the full email thread and drafts a contextual reply
- **Tone & Length Control** — Choose Professional/Friendly/Concise/Detailed tone and Short/Medium/Long reply length
- **Smart Categorization** — Claude auto-tags emails as Sales, Support, Partnership, Internal, etc.
- **Priority Inbox** — Each email scored 1-5 for urgency by Claude
- **Bot Training System** — Thumbs up/down feedback loop; good examples become few-shot prompts
- **Training Examples Page** — View, edit, delete past examples; seed with custom email/reply pairs
- **Draft History** — See all previously generated drafts with status tracking
- **Email Signature** — Configurable signature auto-appended to drafts
- **Snooze & Reminders** — Set follow-up reminders for emails
- **Unsubscribe Detector** — Flags marketing emails with one-click unsubscribe
- **Dark Mode** — Full dark mode toggle
- **Keyboard Shortcuts** — R (reply), S (send), E (archive), J/K (navigate), Enter (open), Esc (back)
- **Multi-Account Ready** — Database architecture supports multiple Gmail accounts

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Backend  | Node.js + Express                   |
| Frontend | React 18 + Tailwind CSS + Vite      |
| Database | SQLite via better-sqlite3           |
| Gmail    | Google APIs (googleapis)            |
| AI       | Anthropic SDK (claude-sonnet-4-20250514) |
| Auth     | Google OAuth 2.0                    |

## Prerequisites

- Node.js 18+ and npm
- A Google Cloud project with Gmail API enabled
- An Anthropic API key

## Setup

### 1. Google Cloud Console (OAuth Credentials)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. Navigate to **APIs & Services > Library**
4. Search for and enable **Gmail API**
5. Go to **APIs & Services > Credentials**
6. Click **Create Credentials > OAuth client ID**
7. Choose **Web application**
8. Set the following:
   - **Authorized JavaScript origins**: `http://localhost:5173`
   - **Authorized redirect URIs**: `http://localhost:3001/auth/callback`
9. Copy the **Client ID** and **Client Secret**
10. Go to **APIs & Services > OAuth consent screen**
11. Add your email as a test user (required while app is in "Testing" mode)

### 2. Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/callback
ANTHROPIC_API_KEY=sk-ant-your-key
SESSION_SECRET=any-random-string-here
```

### 3. Install & Run

```bash
npm install
npm run dev
```

This starts both the Express server (port 3001) and the Vite dev server (port 5173).

Open **http://localhost:5173** in your browser.

### 4. Seed Training Data (Optional)

Pre-populate the database with example email/reply pairs:

```bash
npm run seed
```

## Project Structure

```
/
├── package.json          # Root workspace (runs both server + client)
├── .env.example          # Environment variable template
├── server/
│   ├── index.js          # Express entry point
│   ├── database/
│   │   ├── init.js       # SQLite schema & initialization
│   │   └── seed.js       # Seed training data script
│   ├── middleware/
│   │   └── auth.js       # Authentication middleware
│   ├── services/
│   │   ├── gmail.js      # Gmail API wrapper
│   │   └── claude.js     # Claude AI service (drafting, categorization, priority)
│   └── routes/
│       ├── auth.js       # OAuth 2.0 flow
│       ├── emails.js     # Email CRUD operations
│       ├── ai.js         # AI draft generation
│       ├── training.js   # Training examples CRUD
│       ├── settings.js   # User settings
│       ├── reminders.js  # Follow-up reminders
│       └── drafts.js     # Draft history
├── client/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api.js        # API client
│       ├── context/      # React contexts (Auth, Theme)
│       ├── hooks/        # Custom hooks (keyboard shortcuts)
│       └── components/   # UI components
└── database/             # SQLite DB file (created at runtime)
```

## How AI Drafting Works

1. User opens an email thread and clicks **Draft Reply**
2. The full thread is sent to Claude along with:
   - A system prompt defining Max's identity, tone preference, and length preference
   - Up to 5 top-rated training examples as few-shot context
   - The user's email signature
3. Claude generates a contextually appropriate reply
4. User can edit the draft, then send it via Gmail API with proper `In-Reply-To` threading
5. After sending, user provides thumbs up/down feedback
6. Good examples are stored and used to improve future drafts

## Keyboard Shortcuts

| Key     | Action          |
|---------|-----------------|
| `R`     | Draft Reply     |
| `S`     | Send Draft      |
| `E`     | Archive Email   |
| `J`/`K` | Navigate Down/Up|
| `Enter` | Open Email      |
| `Esc`   | Go Back / Close |

## API Endpoints

| Method | Endpoint               | Description              |
|--------|------------------------|--------------------------|
| GET    | `/auth/google`         | Start OAuth flow         |
| GET    | `/auth/callback`       | OAuth callback           |
| GET    | `/auth/status`         | Check auth status        |
| POST   | `/auth/logout`         | Logout                   |
| GET    | `/api/emails`          | List emails              |
| GET    | `/api/emails/:id`      | Get single email         |
| GET    | `/api/emails/thread/:id`| Get full thread         |
| POST   | `/api/emails/send`     | Send email               |
| POST   | `/api/emails/:id/archive` | Archive email         |
| POST   | `/api/emails/:id/read` | Mark as read             |
| POST   | `/api/ai/draft`        | Generate AI draft        |
| POST   | `/api/ai/regenerate`   | Regenerate draft         |
| POST   | `/api/ai/categorize`   | Categorize email         |
| POST   | `/api/ai/prioritize`   | Batch priority scoring   |
| GET    | `/api/training`        | List training examples   |
| POST   | `/api/training`        | Add training example     |
| POST   | `/api/training/feedback`| Submit draft feedback   |
| GET    | `/api/settings`        | Get settings             |
| PUT    | `/api/settings`        | Update settings          |
| GET    | `/api/reminders`       | List reminders           |
| POST   | `/api/reminders`       | Create reminder          |
| GET    | `/api/drafts`          | List draft history       |
