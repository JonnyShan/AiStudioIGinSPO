import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api';

export default function DraftReply({ thread, category, onSent, onDiscard, onClose }) {
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [tone, setTone] = useState('professional');
  const [length, setLength] = useState('medium');
  const [showSignature, setShowSignature] = useState(true);
  const [signature, setSignature] = useState('');
  const [hasGenerated, setHasGenerated] = useState(false);
  const textareaRef = useRef(null);

  // Load user defaults
  useEffect(() => {
    api
      .getSettings()
      .then((settings) => {
        if (settings.signature) setSignature(settings.signature);
        if (settings.signature_enabled)
          setShowSignature(settings.signature_enabled === 'true');
        if (settings.default_tone) setTone(settings.default_tone);
        if (settings.default_length) setLength(settings.default_length);
      })
      .catch(() => {});
  }, []);

  const buildEmailThread = () => {
    return thread.messages
      .map((m) => {
        const name =
          m.from?.match(/^"?([^"<]+)"?\s*</)?.[1] || m.from || 'Unknown';
        return `From: ${name}\nDate: ${m.date}\nSubject: ${m.subject}\n\n${m.body?.text || m.snippet}`;
      })
      .join('\n\n---\n\n');
  };

  const generateDraft = async () => {
    setLoading(true);
    try {
      const lastMsg = thread.messages[thread.messages.length - 1];
      const emailThread = buildEmailThread();

      const result = await api.generateDraft({
        emailThread,
        tone,
        length,
        category,
        subject: lastMsg.subject,
        emailId: lastMsg.id,
        threadId: thread.id,
      });

      setDraft(result.draft);
      setHasGenerated(true);

      // Focus the textarea after render
      setTimeout(() => textareaRef.current?.focus(), 100);
    } catch (error) {
      console.error('Error generating draft:', error);
    } finally {
      setLoading(false);
    }
  };

  const regenerateDraft = async () => {
    setLoading(true);
    try {
      const lastMsg = thread.messages[thread.messages.length - 1];
      const emailThread = buildEmailThread();

      const result = await api.regenerateDraft({
        emailThread,
        tone,
        length,
        category,
        subject: lastMsg.subject,
        emailId: lastMsg.id,
        threadId: thread.id,
        previousDraft: draft,
      });

      setDraft(result.draft);
    } catch (error) {
      console.error('Error regenerating draft:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!draft.trim()) return;

    setSending(true);
    try {
      const lastMsg = thread.messages[thread.messages.length - 1];
      const fromEmail =
        lastMsg.from?.match(/<([^>]+)>/)?.[1] || lastMsg.from;

      let body = draft;
      if (showSignature && signature) {
        body += '\n\n' + signature;
      }

      const htmlBody = body.replace(/\n/g, '<br>');

      await api.sendEmail({
        to: fromEmail,
        subject: lastMsg.subject?.startsWith('Re:')
          ? lastMsg.subject
          : `Re: ${lastMsg.subject}`,
        body: htmlBody,
        threadId: thread.id,
        inReplyTo: lastMsg.messageId,
        references: lastMsg.references,
      });

      onSent(draft, body);
    } catch (error) {
      console.error('Error sending email:', error);
    } finally {
      setSending(false);
    }
  };

  const handleDiscard = () => {
    onDiscard(draft);
  };

  // Keyboard shortcut: S to send when draft area is focused
  const handleKeyDown = (e) => {
    if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (draft.trim() && !sending) handleSend();
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 border-2 border-blue-200 dark:border-blue-800 rounded-lg overflow-hidden">
      {/* Header bar */}
      <div className="bg-blue-50 dark:bg-blue-900/30 px-4 py-3 border-b border-blue-200 dark:border-blue-800">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-blue-900 dark:text-blue-200 text-sm">
            AI Draft Reply
          </h3>
          <button
            onClick={onClose}
            className="text-blue-400 hover:text-blue-600 text-lg leading-none"
          >
            &times;
          </button>
        </div>

        {/* Controls row */}
        <div className="flex flex-wrap items-center gap-4 mt-3">
          {/* Tone */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-blue-700 dark:text-blue-300 font-medium">
              Tone:
            </label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="text-xs border border-blue-200 dark:border-blue-700 rounded px-2 py-1 bg-white dark:bg-gray-700 dark:text-white"
            >
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="concise">Concise</option>
              <option value="detailed">Detailed</option>
            </select>
          </div>

          {/* Length */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-blue-700 dark:text-blue-300 font-medium">
              Length:
            </label>
            <select
              value={length}
              onChange={(e) => setLength(e.target.value)}
              className="text-xs border border-blue-200 dark:border-blue-700 rounded px-2 py-1 bg-white dark:bg-gray-700 dark:text-white"
            >
              <option value="short">Short (2-3 sentences)</option>
              <option value="medium">Medium</option>
              <option value="long">Long (detailed)</option>
            </select>
          </div>

          {/* Signature toggle */}
          <label className="flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showSignature}
              onChange={(e) => setShowSignature(e.target.checked)}
              className="rounded border-blue-300"
            />
            Signature
          </label>
        </div>
      </div>

      {/* Body */}
      <div className="p-4" onKeyDown={handleKeyDown}>
        {!hasGenerated ? (
          <div className="text-center py-8">
            <button
              onClick={generateDraft}
              disabled={loading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
                  Generating...
                </span>
              ) : (
                'Generate AI Draft'
              )}
            </button>
            <p className="text-xs text-gray-400 mt-2">
              Claude will read the full thread and draft a contextual reply
            </p>
          </div>
        ) : (
          <>
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={8}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              placeholder="Edit your draft here..."
            />

            {/* Signature preview */}
            {showSignature && signature && (
              <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-900 rounded text-xs text-gray-500 dark:text-gray-400 border-l-2 border-gray-300 dark:border-gray-600">
                <pre className="whitespace-pre-wrap font-sans">{signature}</pre>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={handleSend}
                disabled={sending || !draft.trim()}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors text-sm font-medium"
              >
                {sending ? 'Sending...' : 'Send (S)'}
              </button>

              <button
                onClick={regenerateDraft}
                disabled={loading}
                className="px-4 py-2 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors text-sm"
              >
                {loading ? 'Regenerating...' : 'Regenerate'}
              </button>

              <button
                onClick={handleDiscard}
                className="px-4 py-2 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors text-sm"
              >
                Discard
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
