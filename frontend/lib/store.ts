import { create } from 'zustand';
import api from './api';

export interface User {
  id: string;
  email: string;
  timezone: string;
}

export interface Task {
  id: string;
  title: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'DEFERRED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  estimatedDuration?: number;
  dueDate?: string;
  startTime?: string;
  hardDeadline: boolean;
  classId?: string;
  tags: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Deadline {
  id: string;
  title: string;
  dueDatetime: string;
  type: 'ASSIGNMENT' | 'EXAM' | 'APPLICATION' | 'PAYMENT' | 'PERSONAL';
  severity: 'SOFT' | 'HARD';
  reminderOffsets: string[];
  createdAt: string;
  updatedAt: string;
  linkedTasks?: Task[];
}

export interface Event {
  id: string;
  title: string;
  startDatetime: string;
  endDatetime: string;
  location?: string;
  category: 'CLASS' | 'MEETING' | 'SOCIAL' | 'PERSONAL';
  recurring: boolean;
  recurrenceRule?: string;
  createdAt: string;
  updatedAt: string;
  linkedTasks?: Task[];
}

export interface Class {
  id: string;
  name: string;
  instructor?: string;
  meetingTimes: string[];
  term?: string;
  color: string;
  createdAt: string;
  updatedAt: string;
  tasks?: Task[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, timezone?: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: () => boolean;
}

interface TodayViewState {
  events: Event[];
  tasks: Task[];
  deadlines: {
    all: Deadline[];
    overdue: Deadline[];
    urgent: Deadline[];
  };
  stats: {
    eventsCount: number;
    tasksCount: number;
    overdueDeadlinesCount: number;
    urgentDeadlinesCount: number;
  };
  loading: boolean;
  fetchTodayView: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,

  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    const { user, token } = response.data;
    localStorage.setItem('token', token);
    set({ user, token });
  },

  register: async (email: string, password: string, timezone?: string) => {
    const response = await api.post('/auth/register', { email, password, timezone });
    const { user, token } = response.data;
    localStorage.setItem('token', token);
    set({ user, token });
  },

  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },

  isAuthenticated: () => {
    return typeof window !== 'undefined' && !!localStorage.getItem('token');
  },
}));

export const useTodayViewStore = create<TodayViewState>((set) => ({
  events: [],
  tasks: [],
  deadlines: {
    all: [],
    overdue: [],
    urgent: [],
  },
  stats: {
    eventsCount: 0,
    tasksCount: 0,
    overdueDeadlinesCount: 0,
    urgentDeadlinesCount: 0,
  },
  loading: false,

  fetchTodayView: async () => {
    set({ loading: true });
    try {
      const response = await api.get('/dashboard/today');
      set({
        ...response.data,
        loading: false,
      });
    } catch (error) {
      console.error('Failed to fetch today view:', error);
      set({ loading: false });
    }
  },
}));

