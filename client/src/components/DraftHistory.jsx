import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

const statusColors = {
  draft:
    'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  sent: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  discarded:
    'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
};

export default function DraftHistory() {
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');

  const loadDrafts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus) params.status = filterStatus;
      const data = await api.getDrafts(params);
      setDrafts(data);
    } catch (error) {
      console.error('Error loading drafts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrafts();
  }, [filterStatus]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this draft?')) return;
    try {
      await api.deleteDraft(id);
      setDrafts((d) => d.filter((draft) => draft.id !== id));
    } catch (error) {
      console.error('Error deleting draft:', error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 h-full overflow-auto">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Draft History
      </h2>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {[
          { value: '', label: 'All' },
          { value: 'draft', label: 'Unsent' },
          { value: 'sent', label: 'Sent' },
          { value: 'discarded', label: 'Discarded' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilterStatus(f.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filterStatus === f.value
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : drafts.length === 0 ? (
        <div className="text-center py-10 text-gray-400">
          <p>No drafts yet.</p>
          <p className="text-sm mt-1">
            AI-generated drafts will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {drafts.map((draft) => (
            <div
              key={draft.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-medium ${
                      statusColors[draft.status] || ''
                    }`}
                  >
                    {draft.status}
                  </span>
                  <span className="font-medium text-sm text-gray-900 dark:text-white">
                    {draft.subject || 'No subject'}
                  </span>
                  {draft.category && (
                    <span className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-300 px-2 py-0.5 rounded">
                      {draft.category}
                    </span>
                  )}
                  {draft.tone && (
                    <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded">
                      {draft.tone}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => navigate(`/email/${draft.thread_id}`)}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    View Thread
                  </button>
                  <button
                    onClick={() => handleDelete(draft.id)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors text-sm"
                    title="Delete"
                  >
                    &#128465;
                  </button>
                </div>
              </div>

              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap line-clamp-3">
                {draft.draft_content}
              </p>

              <p className="text-xs text-gray-400 mt-2">
                {new Date(draft.created_at).toLocaleString()}
                {draft.length_preference && ` \u00B7 ${draft.length_preference}`}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
