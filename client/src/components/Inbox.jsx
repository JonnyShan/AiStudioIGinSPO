import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import PriorityBadge from './PriorityBadge';

export default function Inbox() {
  const navigate = useNavigate();
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [priorities, setPriorities] = useState({});
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [filter, setFilter] = useState('all');

  const loadEmails = useCallback(
    async (query = '', pageToken = null, append = false) => {
      try {
        if (pageToken) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }

        let gmailQuery = query;
        if (filter === 'unread') gmailQuery += ' is:unread';
        if (filter === 'starred') gmailQuery += ' is:starred';

        const data = await api.getEmails({
          query: gmailQuery.trim(),
          pageToken: pageToken || '',
          maxResults: '20',
        });

        const newMessages = data.messages || [];
        if (append) {
          setEmails((prev) => [...prev, ...newMessages]);
        } else {
          setEmails(newMessages);
        }
        setNextPageToken(data.nextPageToken);

        // Score priorities in background (non-blocking)
        if (newMessages.length > 0) {
          api
            .prioritizeEmails(newMessages)
            .then(({ scores }) => {
              if (scores) {
                const newP = {};
                newMessages.forEach((email, i) => {
                  newP[email.id] = scores[i] || 3;
                });
                setPriorities((prev) => (append ? { ...prev, ...newP } : newP));
              }
            })
            .catch(() => {});
        }
      } catch (error) {
        console.error('Error loading emails:', error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter]
  );

  useEffect(() => {
    loadEmails(activeSearch);
  }, [activeSearch, filter, loadEmails]);

  const handleSearch = (e) => {
    e.preventDefault();
    setActiveSearch(searchQuery);
  };

  const loadMore = () => {
    if (nextPageToken) {
      loadEmails(activeSearch, nextPageToken, true);
    }
  };

  const handleEmailClick = async (email) => {
    if (email.isUnread) {
      try {
        await api.markAsRead(email.id);
        setEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, isUnread: false } : e))
        );
      } catch (_) {}
    }
    navigate(`/email/${email.threadId}`);
  };

  const handleArchive = async (e, emailId) => {
    e.stopPropagation();
    try {
      await api.archiveEmail(emailId);
      setEmails((prev) => prev.filter((em) => em.id !== emailId));
    } catch (error) {
      console.error('Error archiving:', error);
    }
  };

  useKeyboardShortcuts({
    e: () => {
      if (selectedIndex >= 0 && selectedIndex < emails.length) {
        handleArchive(new Event('click'), emails[selectedIndex].id);
      }
    },
    j: () => setSelectedIndex((i) => Math.min(i + 1, emails.length - 1)),
    k: () => setSelectedIndex((i) => Math.max(i - 1, 0)),
    Enter: () => {
      if (selectedIndex >= 0 && selectedIndex < emails.length) {
        handleEmailClick(emails[selectedIndex]);
      }
    },
  });

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    if (diff < 86400000 && date.getDate() === now.getDate()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diff < 604800000) {
      return date.toLocaleDateString([], { weekday: 'short' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function extractName(from) {
    if (!from) return 'Unknown';
    const match = from.match(/^"?([^"<]+)"?\s*</);
    return match ? match[1].trim() : from.split('@')[0];
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center gap-4">
          <form onSubmit={handleSearch} className="flex-1">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search emails..."
                className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
              />
              <span className="absolute left-3 top-2.5 text-gray-400 text-sm">
                &#128269;
              </span>
            </div>
          </form>

          {/* Filter buttons */}
          <div className="flex gap-1">
            {['all', 'unread', 'starred'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  filter === f
                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadEmails(activeSearch)}
            className="px-3 py-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Refresh"
          >
            &#8635; Refresh
          </button>
        </div>
      </div>

      {/* Email list */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : emails.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-4xl mb-2">&#128237;</p>
            <p>No emails found</p>
          </div>
        ) : (
          <>
            {emails.map((email, index) => (
              <div
                key={email.id}
                onClick={() => handleEmailClick(email)}
                className={`group flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 cursor-pointer transition-colors ${
                  selectedIndex === index ? 'bg-blue-50 dark:bg-blue-900/30' : ''
                } ${
                  email.isUnread
                    ? 'bg-white dark:bg-gray-900'
                    : 'bg-gray-50/50 dark:bg-gray-900/50'
                } hover:bg-gray-100 dark:hover:bg-gray-800`}
              >
                {/* Unread dot */}
                <div
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    email.isUnread ? 'bg-blue-600' : 'bg-transparent'
                  }`}
                />

                {/* Priority badge */}
                {priorities[email.id] && (
                  <PriorityBadge score={priorities[email.id]} />
                )}

                {/* Sender */}
                <div
                  className={`w-44 flex-shrink-0 truncate text-sm ${
                    email.isUnread
                      ? 'font-semibold text-gray-900 dark:text-white'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {extractName(email.from)}
                </div>

                {/* Subject + snippet */}
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <span
                    className={`truncate text-sm ${
                      email.isUnread
                        ? 'font-semibold text-gray-900 dark:text-white'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {email.subject || '(no subject)'}
                  </span>
                  <span className="text-gray-400 dark:text-gray-500 text-sm truncate hidden md:inline">
                    &mdash; {email.snippet}
                  </span>
                </div>

                {/* Flags */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {email.hasUnsubscribe && (
                    <span className="text-[10px] bg-orange-100 dark:bg-orange-900 text-orange-600 dark:text-orange-300 px-1.5 py-0.5 rounded font-medium">
                      Mktg
                    </span>
                  )}
                  {email.isStarred && <span className="text-sm">&#11088;</span>}
                </div>

                {/* Date */}
                <div className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0 w-16 text-right">
                  {formatDate(email.date)}
                </div>

                {/* Archive on hover */}
                <button
                  onClick={(e) => handleArchive(e, email.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-opacity text-sm"
                  title="Archive (E)"
                >
                  &#128230;
                </button>
              </div>
            ))}

            {/* Load more */}
            {nextPageToken && (
              <div className="p-4 text-center">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {loadingMore ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
