'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format, startOfWeek, addDays, isSameDay, parseISO } from 'date-fns';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { Event, Task, Deadline } from '@/lib/store';

export default function CalendarPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<Event[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    fetchData();
  }, [currentDate, isAuthenticated, router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const startDate = startOfWeek(currentDate);
      const endDate = addDays(startDate, view === 'week' ? 7 : view === 'month' ? 31 : 1);

      const [eventsRes, tasksRes, deadlinesRes] = await Promise.all([
        api.get('/events', {
          params: {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
          },
        }),
        api.get('/tasks'),
        api.get('/deadlines/upcoming', { params: { days: 30 } }),
      ]);

      setEvents(eventsRes.data);
      setTasks(tasksRes.data);
      setDeadlines(deadlinesRes.data);
    } catch (error) {
      console.error('Failed to fetch calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    if (view === 'day') {
      setCurrentDate(addDays(currentDate, direction === 'next' ? 1 : -1));
    } else if (view === 'week') {
      setCurrentDate(addDays(currentDate, direction === 'next' ? 7 : -7));
    } else {
      setCurrentDate(addDays(currentDate, direction === 'next' ? 31 : -31));
    }
  };

  const getItemsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayEvents = events.filter((e) => isSameDay(parseISO(e.startDatetime), date));
    const dayTasks = tasks.filter(
      (t) => t.dueDate && isSameDay(parseISO(t.dueDate), date) && t.status !== 'DONE'
    );
    const dayDeadlines = deadlines.filter((d) =>
      isSameDay(parseISO(d.dueDatetime), date)
    );
    return { events: dayEvents, tasks: dayTasks, deadlines: dayDeadlines };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigateDate('prev')}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h1 className="text-2xl font-bold text-gray-900">
                {format(currentDate, view === 'day' ? 'MMMM d, yyyy' : view === 'week' ? 'MMMM yyyy' : 'MMMM yyyy')}
              </h1>
              <button
                onClick={() => navigateDate('next')}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentDate(new Date())}
                className="px-4 py-2 text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                Today
              </button>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex bg-gray-100 rounded-lg p-1">
                {(['day', 'week', 'month'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`px-4 py-2 text-sm font-medium rounded ${
                      view === v
                        ? 'bg-white text-primary-600 shadow'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {v.charAt(0).toUpperCase() + v.slice(1)}
                  </button>
                ))}
              </div>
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
        {view === 'week' && (
          <div className="bg-white rounded-lg shadow">
            <div className="grid grid-cols-7 border-b">
              {Array.from({ length: 7 }).map((_, i) => {
                const date = addDays(startOfWeek(currentDate), i);
                const isToday = isSameDay(date, new Date());
                const { events: dayEvents, tasks: dayTasks, deadlines: dayDeadlines } =
                  getItemsForDate(date);

                return (
                  <div key={i} className="border-r last:border-r-0 p-2">
                    <div
                      className={`text-center font-medium ${
                        isToday ? 'text-primary-600' : 'text-gray-700'
                      }`}
                    >
                      {format(date, 'EEE')}
                    </div>
                    <div
                      className={`text-center text-2xl font-bold mt-1 ${
                        isToday ? 'text-primary-600' : 'text-gray-900'
                      }`}
                    >
                      {format(date, 'd')}
                    </div>
                    <div className="mt-2 space-y-1">
                      {dayDeadlines.map((deadline) => (
                        <div
                          key={deadline.id}
                          className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded truncate"
                        >
                          {deadline.title}
                        </div>
                      ))}
                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded truncate"
                        >
                          {format(parseISO(event.startDatetime), 'h:mm a')} {event.title}
                        </div>
                      ))}
                      {dayTasks.length > 0 && (
                        <div className="text-xs px-2 py-1 bg-gray-100 text-gray-800 rounded">
                          {dayTasks.length} task{dayTasks.length > 1 ? 's' : ''}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'day' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6">
              <h2 className="text-lg font-semibold mb-4">
                {format(currentDate, 'EEEE, MMMM d, yyyy')}
              </h2>
              <div className="space-y-4">
                {getItemsForDate(currentDate).deadlines.map((deadline) => (
                  <div
                    key={deadline.id}
                    className="p-4 border-l-4 border-red-500 bg-red-50 rounded"
                  >
                    <div className="font-medium text-red-900">{deadline.title}</div>
                    <div className="text-sm text-red-700">
                      Due: {format(parseISO(deadline.dueDatetime), 'h:mm a')}
                    </div>
                  </div>
                ))}
                {getItemsForDate(currentDate).events.map((event) => (
                  <div key={event.id} className="p-4 border-l-4 border-blue-500 bg-blue-50 rounded">
                    <div className="font-medium text-blue-900">{event.title}</div>
                    <div className="text-sm text-blue-700">
                      {format(parseISO(event.startDatetime), 'h:mm a')} -{' '}
                      {format(parseISO(event.endDatetime), 'h:mm a')}
                    </div>
                  </div>
                ))}
                {getItemsForDate(currentDate).tasks.map((task) => (
                  <div key={task.id} className="p-4 border-l-4 border-gray-400 bg-gray-50 rounded">
                    <div className="font-medium text-gray-900">{task.title}</div>
                    <div className="text-sm text-gray-700">Task - {task.priority} priority</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

