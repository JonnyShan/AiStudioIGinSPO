import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const navItems = [
  { to: '/', label: 'Inbox', icon: '\u{1F4E5}' },
  { to: '/drafts', label: 'Draft History', icon: '\u{1F4DD}' },
  { to: '/training', label: 'Training', icon: '\u{1F9E0}' },
  { to: '/settings', label: 'Settings', icon: '\u2699\uFE0F' },
];

export default function Sidebar({ email }) {
  const { logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();

  return (
    <aside className="w-64 bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
          Gamify Mail
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{email}</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`
            }
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Bottom actions */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 space-y-2">
        {/* Shortcuts hint */}
        <div className="px-3 py-2 text-xs text-gray-400 dark:text-gray-500">
          <p className="font-medium mb-1">Shortcuts</p>
          <p>
            <kbd className="px-1 bg-gray-200 dark:bg-gray-700 rounded text-[10px]">R</kbd> Reply
            &nbsp;
            <kbd className="px-1 bg-gray-200 dark:bg-gray-700 rounded text-[10px]">S</kbd> Send
            &nbsp;
            <kbd className="px-1 bg-gray-200 dark:bg-gray-700 rounded text-[10px]">E</kbd> Archive
          </p>
        </div>

        {/* Dark mode */}
        <button
          onClick={toggleDarkMode}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <span>{darkMode ? '\u2600\uFE0F' : '\u{1F319}'}</span>
          {darkMode ? 'Light Mode' : 'Dark Mode'}
        </button>

        {/* Logout */}
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
