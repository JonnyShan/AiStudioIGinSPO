import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import DraftReply from './DraftReply';
import FeedbackModal from './FeedbackModal';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

export default function EmailView() {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [thread, setThread] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDraft, setShowDraft] = useState(false);
  const [category, setCategory] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [lastDraft, setLastDraft] = useState('');
  const [lastSentVersion, setLastSentVersion] = useState('');
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [reminderDays, setReminderDays] = useState(3);

  const loadThread = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getThread(threadId);
      setThread(data);

      // Auto-categorize based on last message
      if (data.messages.length > 0) {
        const lastMsg = data.messages[data.messages.length - 1];
        api
          .categorizeEmail({
            content: lastMsg.body?.text || lastMsg.snippet,
            subject: lastMsg.subject,
          })
          .then(({ category: cat }) => setCategory(cat))
          .catch(() => {});
      }
    } catch (error) {
      console.error('Error loading thread:', error);
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    loadThread();
  }, [loadThread]);

  const handleSent = (draftContent, sentVersion) => {
    setLastDraft(draftContent);
    setLastSentVersion(sentVersion);
    setShowDraft(false);
    setShowFeedback(true);
  };

  const handleDiscard = (draftContent) => {
    setLastDraft(draftContent);
    setLastSentVersion('');
    setShowDraft(false);
    if (draftContent) {
      setShowFeedback(true);
    }
  };

  const handleSetReminder = async () => {
    if (!thread) return;
    const lastMsg = thread.messages[thread.messages.length - 1];
    const remindAt = new Date();
    remindAt.setDate(remindAt.getDate() + reminderDays);

    try {
      await api.createReminder({
        email_id: lastMsg.id,
        thread_id: thread.id,
        subject: lastMsg.subject,
        sender: lastMsg.from,
        remind_at: remindAt.toISOString(),
      });
      setShowReminderForm(false);
    } catch (error) {
      console.error('Error setting reminder:', error);
    }
  };

  useKeyboardShortcuts({
    r: () => setShowDraft(true),
    Escape: () => {
      if (showDraft) {
        setShowDraft(false);
      } else {
        navigate('/');
      }
    },
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        Email not found
      </div>
    );
  }

  const lastMessage = thread.messages[thread.messages.length - 1];
  const subject = lastMessage?.subject || '(no subject)';

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 p-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
          >
            &larr; Back
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
              {subject}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              {category && (
                <span className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-300 px-2 py-0.5 rounded">
                  {category}
                </span>
              )}
              <span className="text-xs text-gray-400">
                {thread.messages.length} message
                {thread.messages.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Reminder */}
            <div className="relative">
              <button
                onClick={() => setShowReminderForm(!showReminderForm)}
                className="px-3 py-1.5 text-sm bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 rounded-lg hover:bg-yellow-200 dark:hover:bg-yellow-800 transition-colors"
              >
                &#128276; Remind
              </button>
              {showReminderForm && (
                <div className="absolute right-0 top-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 z-10 w-52">
                  <label className="text-sm text-gray-600 dark:text-gray-300">
                    Remind in
                  </label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="number"
                      value={reminderDays}
                      onChange={(e) =>
                        setReminderDays(parseInt(e.target.value) || 1)
                      }
                      min="1"
                      max="90"
                      className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 dark:text-white"
                    />
                    <span className="text-sm text-gray-500">days</span>
                  </div>
                  <button
                    onClick={handleSetReminder}
                    className="mt-2 w-full px-3 py-1.5 bg-yellow-500 text-white rounded text-sm hover:bg-yellow-600 transition-colors"
                  >
                    Set Reminder
                  </button>
                </div>
              )}
            </div>

            {/* Draft Reply button */}
            {!showDraft && (
              <button
                onClick={() => setShowDraft(true)}
                className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Draft Reply (R)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Thread messages */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {thread.messages.map((message, index) => (
          <MessageCard
            key={message.id}
            message={message}
            isLast={index === thread.messages.length - 1}
          />
        ))}

        {/* Draft Reply area */}
        {showDraft && (
          <DraftReply
            thread={thread}
            category={category}
            onSent={handleSent}
            onDiscard={handleDiscard}
            onClose={() => setShowDraft(false)}
          />
        )}
      </div>

      {/* Feedback Modal */}
      {showFeedback && (
        <FeedbackModal
          thread={thread}
          draftContent={lastDraft}
          sentVersion={lastSentVersion}
          category={category}
          onClose={() => setShowFeedback(false)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Single message card within a thread
// ---------------------------------------------------------------------------

function MessageCard({ message, isLast }) {
  const [expanded, setExpanded] = useState(isLast);

  function formatFullDate(dateStr) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleString();
  }

  function extractName(from) {
    if (!from) return 'Unknown';
    const match = from.match(/^"?([^"<]+)"?\s*</);
    return match ? match[1].trim() : from.split('@')[0];
  }

  function extractEmail(from) {
    if (!from) return '';
    const match = from.match(/<([^>]+)>/);
    return match ? match[1] : from;
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      {/* Header (clickable to expand/collapse) */}
      <div
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
      >
        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-sm font-medium text-blue-700 dark:text-blue-300 flex-shrink-0">
          {(extractName(message.from)?.[0] || '?').toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm text-gray-900 dark:text-white">
              {extractName(message.from)}
            </span>
            <span className="text-xs text-gray-400 truncate">
              &lt;{extractEmail(message.from)}&gt;
            </span>
          </div>
          {!expanded && (
            <p className="text-sm text-gray-500 truncate">{message.snippet}</p>
          )}
        </div>
        <span className="text-xs text-gray-400 flex-shrink-0">
          {formatFullDate(message.date)}
        </span>
        <span className="text-gray-400 text-xs">{expanded ? '\u25BC' : '\u25B6'}</span>
      </div>

      {/* Body */}
      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700">
          <div className="text-xs text-gray-400 py-2">
            To: {message.to}
            {message.cc && <span> | Cc: {message.cc}</span>}
          </div>

          {/* Unsubscribe banner */}
          {message.hasUnsubscribe && message.unsubscribeUrl && (
            <div className="mb-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded px-3 py-2 flex items-center justify-between">
              <span className="text-sm text-orange-700 dark:text-orange-300">
                This looks like a marketing email
              </span>
              <a
                href={message.unsubscribeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-orange-600 dark:text-orange-400 hover:underline font-medium"
                onClick={(e) => e.stopPropagation()}
              >
                Unsubscribe
              </a>
            </div>
          )}

          {/* Email body */}
          <div className="prose dark:prose-invert max-w-none text-sm">
            {message.body?.html ? (
              <div dangerouslySetInnerHTML={{ __html: message.body.html }} />
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-gray-800 dark:text-gray-200">
                {message.body?.text || message.snippet}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
