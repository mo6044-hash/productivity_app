'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, parseISO, differenceInHours, differenceInDays } from 'date-fns';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { AlertCircle, Clock, Plus } from 'lucide-react';
import Link from 'next/link';
import { Deadline } from '@/lib/store';
import FastCaptureModal from '@/components/FastCaptureModal';

export default function DeadlinesPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCapture, setShowCapture] = useState(false);
  const [selectedDeadline, setSelectedDeadline] = useState<Deadline | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    fetchDeadlines();
  }, [isAuthenticated, router]);

  const fetchDeadlines = async () => {
    try {
      setLoading(true);
      const response = await api.get('/deadlines/upcoming', { params: { days: 30 } });
      setDeadlines(response.data);
    } catch (error) {
      console.error('Failed to fetch deadlines:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTimeRemaining = (deadline: string) => {
    const now = new Date();
    const due = parseISO(deadline);
    const hours = differenceInHours(due, now);
    const days = differenceInDays(due, now);

    if (hours < 0) {
      return { text: 'Overdue', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-500' };
    }
    if (hours < 24) {
      return {
        text: `${hours}h remaining`,
        color: 'text-red-600',
        bg: 'bg-red-50',
        border: 'border-red-500',
      };
    }
    if (days < 7) {
      return {
        text: `${days}d remaining`,
        color: 'text-orange-600',
        bg: 'bg-orange-50',
        border: 'border-orange-500',
      };
    }
    return {
      text: `${days}d remaining`,
      color: 'text-gray-600',
      bg: 'bg-gray-50',
      border: 'border-gray-300',
    };
  };

  const getCompletionRate = (deadline: Deadline) => {
    if (!deadline.linkedTasks || deadline.linkedTasks.length === 0) {
      return null;
    }
    const completed = deadline.linkedTasks.filter((t) => t.status === 'DONE').length;
    const total = deadline.linkedTasks.length;
    return { completed, total, rate: (completed / total) * 100 };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const overdue = deadlines.filter((d) => parseISO(d.dueDatetime) < new Date());
  const upcoming = deadlines.filter((d) => parseISO(d.dueDatetime) >= new Date());

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Deadlines</h1>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowCapture(true)}
                className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Deadline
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
        {/* Overdue Section */}
        {overdue.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-red-600 mb-4 flex items-center">
              <AlertCircle className="w-6 h-6 mr-2" />
              Overdue ({overdue.length})
            </h2>
            <div className="space-y-4">
              {overdue.map((deadline) => {
                const timeInfo = getTimeRemaining(deadline.dueDatetime);
                const completion = getCompletionRate(deadline);
                return (
                  <div
                    key={deadline.id}
                    className={`p-6 border-l-4 rounded-lg ${timeInfo.border} ${timeInfo.bg}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900">{deadline.title}</h3>
                        <div className="mt-2 flex items-center space-x-4 text-sm">
                          <span className="text-gray-600">
                            Due: {format(parseISO(deadline.dueDatetime), 'MMM d, yyyy h:mm a')}
                          </span>
                          <span className={`font-medium ${timeInfo.color}`}>{timeInfo.text}</span>
                          <span className="px-2 py-1 bg-white rounded text-gray-700">
                            {deadline.type}
                          </span>
                        </div>
                        {completion && (
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-gray-600">Preparation Progress</span>
                              <span className="font-medium">
                                {completion.completed} / {completion.total} tasks
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  completion.rate < 50 ? 'bg-red-500' : 'bg-green-500'
                                }`}
                                style={{ width: `${completion.rate}%` }}
                              ></div>
                            </div>
                            {completion.rate < 50 && (
                              <p className="text-xs text-red-600 mt-1">
                                ⚠️ At risk: Less than 50% complete
                              </p>
                            )}
                          </div>
                        )}
                        {!completion && (
                          <button
                            onClick={() => setSelectedDeadline(deadline)}
                            className="mt-3 text-sm text-primary-600 hover:text-primary-700"
                          >
                            + Add preparation tasks
                          </button>
                        )}
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            const analysis = await api.get(`/deadlines/${deadline.id}/risk`);
                            setSelectedDeadline(deadline);
                            // Could show a modal with risk analysis
                            console.log('Risk analysis:', analysis.data);
                          } catch (error) {
                            console.error('Failed to get risk analysis:', error);
                          }
                        }}
                        className="ml-4 px-4 py-2 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Upcoming Section */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <Clock className="w-6 h-6 mr-2" />
            Upcoming ({upcoming.length})
          </h2>
          <div className="space-y-4">
            {upcoming.map((deadline) => {
              const timeInfo = getTimeRemaining(deadline.dueDatetime);
              const completion = getCompletionRate(deadline);
              return (
                <div
                  key={deadline.id}
                  className={`p-6 border-l-4 rounded-lg bg-white shadow ${timeInfo.border}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{deadline.title}</h3>
                      <div className="mt-2 flex items-center space-x-4 text-sm">
                        <span className="text-gray-600">
                          Due: {format(parseISO(deadline.dueDatetime), 'MMM d, yyyy h:mm a')}
                        </span>
                        <span className={`font-medium ${timeInfo.color}`}>{timeInfo.text}</span>
                        <span className="px-2 py-1 bg-gray-100 rounded text-gray-700">
                          {deadline.type}
                        </span>
                      </div>
                      {completion && (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-gray-600">Preparation Progress</span>
                            <span className="font-medium">
                              {completion.completed} / {completion.total} tasks
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                completion.rate < 50 ? 'bg-orange-500' : 'bg-green-500'
                              }`}
                              style={{ width: `${completion.rate}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                      {!completion && (
                        <button
                          onClick={() => setSelectedDeadline(deadline)}
                          className="mt-3 text-sm text-primary-600 hover:text-primary-700"
                        >
                          + Add preparation tasks
                        </button>
                      )}
                    </div>
                    <button
                      onClick={async () => {
                        try {
                          const analysis = await api.get(`/deadlines/${deadline.id}/risk`);
                          console.log('Risk analysis:', analysis.data);
                        } catch (error) {
                          console.error('Failed to get risk analysis:', error);
                        }
                      }}
                      className="ml-4 px-4 py-2 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {deadlines.length === 0 && (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-gray-500">No deadlines found. Add your first deadline!</p>
          </div>
        )}
      </main>

      {showCapture && (
        <FastCaptureModal
          onClose={() => setShowCapture(false)}
          onSuccess={() => {
            setShowCapture(false);
            fetchDeadlines();
          }}
          defaultType="deadline"
        />
      )}
    </div>
  );
}

