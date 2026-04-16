import React, { useState, useEffect } from 'react';
import { api } from '../api';

const emptyForm = {
  original_email: '',
  original_subject: '',
  original_sender: '',
  drafted_reply: '',
  feedback_rating: 1,
  category: '',
  tone: 'professional',
};

export default function TrainingExamples() {
  const [examples, setExamples] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filterRating, setFilterRating] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });

  const loadExamples = async () => {
    setLoading(true);
    try {
      const params = { page: String(page), limit: '10' };
      if (filterRating) params.rating = filterRating;
      const data = await api.getTrainingExamples(params);
      setExamples(data.examples);
      setTotal(data.total);
    } catch (error) {
      console.error('Error loading examples:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExamples();
  }, [page, filterRating]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.updateTrainingExample(editingId, form);
      } else {
        await api.addTrainingExample(form);
      }
      setShowAddForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      loadExamples();
    } catch (error) {
      console.error('Error saving example:', error);
    }
  };

  const handleEdit = (example) => {
    setForm({
      original_email: example.original_email || '',
      original_subject: example.original_subject || '',
      original_sender: example.original_sender || '',
      drafted_reply: example.drafted_reply || '',
      feedback_rating: example.feedback_rating || 1,
      category: example.category || '',
      tone: example.tone || 'professional',
    });
    setEditingId(example.id);
    setShowAddForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this training example?')) return;
    try {
      await api.deleteTrainingExample(id);
      loadExamples();
    } catch (error) {
      console.error('Error deleting example:', error);
    }
  };

  const totalPages = Math.ceil(total / 10);

  return (
    <div className="max-w-4xl mx-auto p-6 h-full overflow-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Training Examples
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {total} examples &mdash; Good examples are used as few-shot prompts
            for AI drafting
          </p>
        </div>

        <button
          onClick={() => {
            setShowAddForm(true);
            setEditingId(null);
            setForm({ ...emptyForm });
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          + Add Example
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {[
          { value: '', label: 'All' },
          { value: '1', label: 'Good' },
          { value: '-1', label: 'Poor' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => {
              setFilterRating(f.value);
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filterRating === f.value
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Add / Edit Form */}
      {showAddForm && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 mb-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
            {editingId ? 'Edit Example' : 'Add Training Example'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={form.original_subject}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, original_subject: e.target.value }))
                  }
                  className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Sender
                </label>
                <input
                  type="text"
                  value={form.original_sender}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, original_sender: e.target.value }))
                  }
                  className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Original Email
              </label>
              <textarea
                value={form.original_email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, original_email: e.target.value }))
                }
                rows={4}
                required
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white resize-y"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Ideal Reply
              </label>
              <textarea
                value={form.drafted_reply}
                onChange={(e) =>
                  setForm((f) => ({ ...f, drafted_reply: e.target.value }))
                }
                rows={4}
                required
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white resize-y"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Rating
                </label>
                <select
                  value={form.feedback_rating}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      feedback_rating: parseInt(e.target.value),
                    }))
                  }
                  className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white"
                >
                  <option value={1}>Good</option>
                  <option value={-1}>Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value }))
                  }
                  className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white"
                >
                  <option value="">--</option>
                  <option value="Sales">Sales</option>
                  <option value="Support">Support</option>
                  <option value="Partnership">Partnership</option>
                  <option value="Internal">Internal</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tone
                </label>
                <select
                  value={form.tone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, tone: e.target.value }))
                  }
                  className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white"
                >
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="concise">Concise</option>
                  <option value="detailed">Detailed</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingId(null);
                }}
                className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                {editingId ? 'Update' : 'Add'} Example
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : examples.length === 0 ? (
        <div className="text-center py-10 text-gray-400">
          <p>No training examples yet.</p>
          <p className="text-sm mt-1">
            Add examples to improve AI draft quality.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {examples.map((example) => (
            <div
              key={example.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span>
                    {example.feedback_rating === 1 ? '\u{1F44D}' : '\u{1F44E}'}
                  </span>
                  <span className="font-medium text-sm text-gray-900 dark:text-white">
                    {example.original_subject || 'No subject'}
                  </span>
                  {example.category && (
                    <span className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-300 px-2 py-0.5 rounded">
                      {example.category}
                    </span>
                  )}
                  {example.tone && (
                    <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded">
                      {example.tone}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => handleEdit(example)}
                    className="p-1 text-gray-400 hover:text-blue-600 transition-colors text-sm"
                    title="Edit"
                  >
                    &#9998;
                  </button>
                  <button
                    onClick={() => handleDelete(example.id)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors text-sm"
                    title="Delete"
                  >
                    &#128465;
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Original email:
                  </p>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap line-clamp-3">
                    {example.original_email}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Reply:
                  </p>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap line-clamp-3">
                    {example.final_sent_version || example.drafted_reply}
                  </p>
                </div>
              </div>

              {example.feedback_text && (
                <p className="text-xs text-gray-400 mt-2 italic">
                  Feedback: {example.feedback_text}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6 pb-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-white"
          >
            Previous
          </button>
          <span className="px-3 py-1.5 text-sm text-gray-500">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-lg disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-white"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
