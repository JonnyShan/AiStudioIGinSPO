import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './components/Login';
import Inbox from './components/Inbox';
import EmailView from './components/EmailView';
import Settings from './components/Settings';
import TrainingExamples from './components/TrainingExamples';
import DraftHistory from './components/DraftHistory';

export default function App() {
  const { authenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!authenticated) {
    return <Login />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Inbox />} />
        <Route path="/email/:threadId" element={<EmailView />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/training" element={<TrainingExamples />} />
        <Route path="/drafts" element={<DraftHistory />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
