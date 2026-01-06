'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import api from '@/lib/api';

interface FastCaptureModalProps {
  onClose: () => void;
  onSuccess: () => void;
  defaultType?: 'task' | 'deadline' | 'event';
}

export default function FastCaptureModal({
  onClose,
  onSuccess,
  defaultType = 'task',
}: FastCaptureModalProps) {
  const [type, setType] = useState<'task' | 'deadline' | 'event'>(defaultType);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Task fields
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [duration, setDuration] = useState('');

  // Deadline fields
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineType, setDeadlineType] = useState<
    'ASSIGNMENT' | 'EXAM' | 'APPLICATION' | 'PAYMENT' | 'PERSONAL'
  >('ASSIGNMENT');

  // Event fields
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [eventCategory, setEventCategory] = useState<'CLASS' | 'MEETING' | 'SOCIAL' | 'PERSONAL'>(
    'MEETING'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (type === 'task') {
        const payload: any = {
          title,
          priority,
        };
        if (dueDate) payload.dueDate = new Date(dueDate).toISOString();
        if (duration) payload.estimatedDuration = parseInt(duration);

        await api.post('/tasks', payload);
      } else if (type === 'deadline') {
        if (!deadlineDate) {
          setError('Deadline date is required');
          setLoading(false);
          return;
        }
        await api.post('/deadlines', {
          title,
          dueDatetime: new Date(deadlineDate).toISOString(),
          type: deadlineType,
        });
      } else if (type === 'event') {
        if (!startDate || !endDate) {
          setError('Start and end dates are required');
          setLoading(false);
          return;
        }
        await api.post('/events', {
          title,
          startDatetime: new Date(startDate).toISOString(),
          endDatetime: new Date(endDate).toISOString(),
          category: eventCategory,
        });
      }

      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create item');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Quick Add</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Type Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
            <div className="flex space-x-2">
              {(['task', 'deadline', 'event'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`flex-1 px-4 py-2 text-sm font-medium rounded ${
                    type === t
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Enter title..."
              autoFocus
            />
          </div>

          {/* Task Fields */}
          {type === 'task' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Optional"
                  />
                </div>
              </div>
            </>
          )}

          {/* Deadline Fields */}
          {type === 'deadline' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Deadline Date & Time *
                </label>
                <input
                  type="datetime-local"
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={deadlineType}
                  onChange={(e) => setDeadlineType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="ASSIGNMENT">Assignment</option>
                  <option value="EXAM">Exam</option>
                  <option value="APPLICATION">Application</option>
                  <option value="PAYMENT">Payment</option>
                  <option value="PERSONAL">Personal</option>
                </select>
              </div>
            </>
          )}

          {/* Event Fields */}
          {type === 'event' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={eventCategory}
                  onChange={(e) => setEventCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="CLASS">Class</option>
                  <option value="MEETING">Meeting</option>
                  <option value="SOCIAL">Social</option>
                  <option value="PERSONAL">Personal</option>
                </select>
              </div>
            </>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

