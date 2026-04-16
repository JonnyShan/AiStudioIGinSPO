import React from 'react';

const colors = {
  1: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
  2: 'bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-300',
  3: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900 dark:text-yellow-300',
  4: 'bg-orange-100 text-orange-600 dark:bg-orange-900 dark:text-orange-300',
  5: 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-300',
};

export default function PriorityBadge({ score }) {
  return (
    <span
      className={`text-xs font-medium px-1.5 py-0.5 rounded ${colors[score] || colors[3]}`}
      title={`Priority: ${score}/5`}
    >
      P{score}
    </span>
  );
}
