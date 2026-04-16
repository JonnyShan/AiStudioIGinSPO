import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Layout({ children }) {
  const { email } = useAuth();
  const [showReminder, setShowReminder] = useState(null);
  const [reminders, setReminders] = useState([]);

  // Check for due reminders periodically
  useEffect(() => {
    const check = async () => {
      try {
        const due = await api.checkReminders();
        if (due.length > 0) {
          setReminders(due);
          setShowReminder(due[0]);
        }
      } catch (_) {
        // ignore
      }
    };
    check();
    const interval = setInterval(check, 60000);
    return () => clearInterval(interval);
  }, []);

  const dismissReminder = async (id) => {
    try {
      await api.updateReminder(id, { status: 'dismissed' });
    } catch (_) {
      // ignore
    }
    setShowReminder(null);
    const remaining = reminders.filter((r) => r.id !== id);
    setReminders(remaining);
    if (remaining.length > 0) {
      setShowReminder(remaining[0]);
    }
  };

  return (
    <div className="flex h-screen bg-white dark:bg-gray-900">
      <Sidebar email={email} />

      <main className="flex-1 overflow-hidden">{children}</main>

      {/* Reminder toast */}
      {showReminder && (
        <div className="fixed bottom-4 right-4 bg-yellow-50 dark:bg-yellow-900/80 border border-yellow-200 dark:border-yellow-700 rounded-lg shadow-lg p-4 max-w-sm z-50">
          <div className="flex items-start gap-3">
            <span className="text-xl">&#128276;</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-yellow-800 dark:text-yellow-200 text-sm">
                Follow-up Reminder
              </p>
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1 truncate">
                {showReminder.subject}
              </p>
              <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-0.5">
                From: {showReminder.sender}
              </p>
            </div>
            <button
              onClick={() => dismissReminder(showReminder.id)}
              className="text-yellow-600 hover:text-yellow-800 dark:text-yellow-400 text-lg leading-none"
            >
              &times;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
