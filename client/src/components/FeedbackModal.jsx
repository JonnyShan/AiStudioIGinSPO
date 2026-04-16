import React, { useState } from 'react';
import { api } from '../api';

export default function FeedbackModal({
  thread,
  draftContent,
  sentVersion,
  category,
  onClose,
}) {
  const [rating, setRating] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const lastMsg = thread?.messages?.[thread.messages.length - 1];

  const handleSubmit = async () => {
    try {
      await api.submitFeedback({
        original_email: lastMsg?.body?.text || lastMsg?.snippet || '',
        original_subject: lastMsg?.subject || '',
        original_sender: lastMsg?.from || '',
        drafted_reply: draftContent,
        final_sent_version: sentVersion || null,
        feedback_rating: rating,
        feedback_text: feedbackText || null,
        category: category || null,
        tone: null,
      });
      setSubmitted(true);
      setTimeout(onClose, 1200);
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 text-center">
          <p className="text-lg text-gray-700 dark:text-gray-300">
            Thanks for your feedback!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Was this reply good?
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Your feedback helps improve future AI drafts.
        </p>

        {/* Rating */}
        <div className="flex justify-center gap-4 mb-4">
          <button
            onClick={() => setRating(1)}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg border-2 transition-colors ${
              rating === 1
                ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-green-300'
            }`}
          >
            <span className="text-2xl">&#128077;</span>
            Good
          </button>

          <button
            onClick={() => setRating(-1)}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg border-2 transition-colors ${
              rating === -1
                ? 'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-red-300'
            }`}
          >
            <span className="text-2xl">&#128078;</span>
            Poor
          </button>
        </div>

        {/* Optional text */}
        <textarea
          value={feedbackText}
          onChange={(e) => setFeedbackText(e.target.value)}
          placeholder="Optional: What could be improved?"
          rows={3}
          className="w-full border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-4"
        />

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-sm transition-colors"
          >
            Skip
          </button>
          <button
            onClick={handleSubmit}
            disabled={rating === null}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm"
          >
            Submit Feedback
          </button>
        </div>
      </div>
    </div>
  );
}
