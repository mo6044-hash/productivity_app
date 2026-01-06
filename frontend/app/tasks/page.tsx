'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { Plus, Filter } from 'lucide-react';
import Link from 'next/link';
import { Task } from '@/lib/store';
import FastCaptureModal from '@/components/FastCaptureModal';

export default function TasksPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'status' | 'priority' | 'class'>('status');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCapture, setShowCapture] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    fetchTasks();
  }, [isAuthenticated, router]);

  useEffect(() => {
    applyFilters();
  }, [tasks, statusFilter, view]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await api.get('/tasks');
      setTasks(response.data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...tasks];

    if (statusFilter !== 'all') {
      filtered = filtered.filter((t) => t.status === statusFilter);
    }

    setFilteredTasks(filtered);
  };

  const handleTaskComplete = async (taskId: string) => {
    try {
      await api.patch(`/tasks/${taskId}`, { status: 'DONE' });
      fetchTasks();
    } catch (error) {
      console.error('Failed to update task:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL':
        return 'border-red-500 bg-red-50';
      case 'HIGH':
        return 'border-orange-500 bg-orange-50';
      case 'MEDIUM':
        return 'border-yellow-500 bg-yellow-50';
      default:
        return 'border-gray-300 bg-gray-50';
    }
  };

  const groupByStatus = () => {
    const groups: Record<string, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
      DEFERRED: [],
    };

    filteredTasks.forEach((task) => {
      groups[task.status] = groups[task.status] || [];
      groups[task.status].push(task);
    });

    return groups;
  };

  const groupByPriority = () => {
    const groups: Record<string, Task[]> = {
      CRITICAL: [],
      HIGH: [],
      MEDIUM: [],
      LOW: [],
    };

    filteredTasks.forEach((task) => {
      groups[task.priority] = groups[task.priority] || [];
      groups[task.priority].push(task);
    });

    return groups;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const groupedTasks =
    view === 'status' ? groupByStatus() : view === 'priority' ? groupByPriority() : {};

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowCapture(true)}
                className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                <Plus className="w-5 h-5 mr-2" />
                Quick Add
              </button>
              <Link
                href="/today"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-600"
              >
                Today View
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-5 h-5 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">View:</span>
            </div>
            {(['status', 'priority'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-4 py-2 text-sm font-medium rounded ${
                  view === v
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                By {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ml-auto px-4 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="all">All Status</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DONE">Done</option>
              <option value="DEFERRED">Deferred</option>
            </select>
          </div>
        </div>

        {/* Task Board */}
        {view === 'status' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {Object.entries(groupByStatus()).map(([status, statusTasks]) => (
              <div key={status} className="bg-white rounded-lg shadow">
                <div className="px-4 py-3 border-b">
                  <h2 className="font-semibold text-gray-900">
                    {status.replace('_', ' ')} ({statusTasks.length})
                  </h2>
                </div>
                <div className="p-4 space-y-3">
                  {statusTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`p-4 border-l-4 rounded ${getPriorityColor(task.priority)}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{task.title}</h3>
                          {task.estimatedDuration && (
                            <p className="text-sm text-gray-500 mt-1">
                              {task.estimatedDuration} min
                            </p>
                          )}
                          {task.dueDate && (
                            <p className="text-xs text-gray-500 mt-1">
                              Due: {new Date(task.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        {task.status !== 'DONE' && (
                          <button
                            onClick={() => handleTaskComplete(task.id)}
                            className="ml-2 px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {view === 'priority' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {Object.entries(groupByPriority()).map(([priority, priorityTasks]) => (
              <div key={priority} className="bg-white rounded-lg shadow">
                <div className="px-4 py-3 border-b">
                  <h2 className="font-semibold text-gray-900">
                    {priority} ({priorityTasks.length})
                  </h2>
                </div>
                <div className="p-4 space-y-3">
                  {priorityTasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-4 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{task.title}</h3>
                          <p className="text-xs text-gray-500 mt-1">
                            Status: {task.status.replace('_', ' ')}
                          </p>
                        </div>
                        {task.status !== 'DONE' && (
                          <button
                            onClick={() => handleTaskComplete(task.id)}
                            className="ml-2 px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-gray-500">No tasks found. Create your first task!</p>
          </div>
        )}
      </main>

      {showCapture && (
        <FastCaptureModal
          onClose={() => setShowCapture(false)}
          onSuccess={() => {
            setShowCapture(false);
            fetchTasks();
          }}
        />
      )}
    </div>
  );
}

