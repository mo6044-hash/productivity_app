'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, isToday, parseISO } from 'date-fns';
import { useAuthStore, useTodayViewStore } from '@/lib/store';
import { Calendar, Clock, AlertCircle, CheckCircle2, Circle } from 'lucide-react';
import Link from 'next/link';
import QuickAddButton from './components/QuickAddButton';

export default function TodayPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { events, tasks, deadlines, stats, loading, fetchTodayView } = useTodayViewStore();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    fetchTodayView();
    // Refresh every 5 minutes
    const interval = setInterval(fetchTodayView, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [isAuthenticated, router, fetchTodayView]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL':
        return 'text-red-600 bg-red-50';
      case 'HIGH':
        return 'text-orange-600 bg-orange-50';
      case 'MEDIUM':
        return 'text-yellow-600 bg-yellow-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'DONE':
        return <CheckCircle2 className="w-5 h-5 text-green-600" />;
      case 'IN_PROGRESS':
        return <Circle className="w-5 h-5 text-blue-600 fill-blue-600" />;
      default:
        return <Circle className="w-5 h-5 text-gray-400" />;
    }
  };

  const formatTime = (dateString: string) => {
    return format(parseISO(dateString), 'h:mm a');
  };

  const getTimeUntilDeadline = (deadline: string) => {
    const now = new Date();
    const due = parseISO(deadline);
    const diff = due.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (diff < 0) {
      return 'Overdue';
    }
    if (days > 0) {
      return `${days}d ${hours % 24}h`;
    }
    return `${hours}h`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Today</h1>
              <p className="text-sm text-gray-500">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
            </div>
            <nav className="flex space-x-4">
              <Link
                href="/calendar"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-600"
              >
                Calendar
              </Link>
              <Link
                href="/tasks"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-600"
              >
                Tasks
              </Link>
              <Link
                href="/deadlines"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-600"
              >
                Deadlines
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <Calendar className="w-8 h-8 text-primary-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">Events</p>
                <p className="text-2xl font-bold">{stats.eventsCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <CheckCircle2 className="w-8 h-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">Tasks</p>
                <p className="text-2xl font-bold">{stats.tasksCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <AlertCircle className="w-8 h-8 text-red-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">Overdue</p>
                <p className="text-2xl font-bold">{stats.overdueDeadlinesCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <Clock className="w-8 h-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">Urgent</p>
                <p className="text-2xl font-bold">{stats.urgentDeadlinesCount}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Today's Events */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b">
              <h2 className="text-lg font-semibold">Today's Events</h2>
            </div>
            <div className="p-6">
              {events.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No events scheduled for today</p>
              ) : (
                <div className="space-y-4">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-start p-4 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{event.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {formatTime(event.startDatetime)} - {formatTime(event.endDatetime)}
                        </p>
                        {event.location && (
                          <p className="text-sm text-gray-500">{event.location}</p>
                        )}
                      </div>
                      <span className="px-2 py-1 text-xs font-medium rounded bg-primary-100 text-primary-800">
                        {event.category}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Today's Tasks */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b">
              <h2 className="text-lg font-semibold">Tasks Due Today</h2>
            </div>
            <div className="p-6">
              {tasks.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No tasks due today</p>
              ) : (
                <div className="space-y-3">
                  {tasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-start p-4 border rounded-lg hover:bg-gray-50"
                    >
                      {getStatusIcon(task.status)}
                      <div className="flex-1 ml-3">
                        <h3 className="font-medium text-gray-900">{task.title}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded ${getPriorityColor(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                          {task.estimatedDuration && (
                            <span className="text-xs text-gray-500">
                              {task.estimatedDuration} min
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b">
            <h2 className="text-lg font-semibold">Upcoming Deadlines (Next 7 Days)</h2>
          </div>
          <div className="p-6">
            {deadlines.all.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No upcoming deadlines</p>
            ) : (
              <div className="space-y-4">
                {deadlines.all.map((deadline) => {
                  const isOverdue = deadline.dueDatetime < new Date().toISOString();
                  return (
                    <div
                      key={deadline.id}
                      className={`flex items-start p-4 border rounded-lg ${
                        isOverdue ? 'border-red-300 bg-red-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <AlertCircle
                        className={`w-5 h-5 mt-0.5 ${
                          isOverdue ? 'text-red-600' : 'text-orange-600'
                        }`}
                      />
                      <div className="flex-1 ml-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-gray-900">{deadline.title}</h3>
                          <span className="text-sm font-medium text-gray-700">
                            {getTimeUntilDeadline(deadline.dueDatetime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-2 py-1 text-xs font-medium rounded bg-gray-100 text-gray-800">
                            {deadline.type}
                          </span>
                          <span className="text-xs text-gray-500">
                            {format(parseISO(deadline.dueDatetime), 'MMM d, h:mm a')}
                          </span>
                        </div>
                        {deadline.linkedTasks && deadline.linkedTasks.length > 0 && (
                          <p className="text-xs text-gray-500 mt-2">
                            {deadline.linkedTasks.filter((t) => t.status === 'DONE').length} /{' '}
                            {deadline.linkedTasks.length} tasks completed
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
      <QuickAddButton />
    </div>
  );
}

