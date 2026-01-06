import { prisma } from '../utils/prisma';
import { taskService } from './taskService';
import { deadlineService } from './deadlineService';
import { eventService } from './eventService';

export class DashboardService {
  async getTodayView(userId: string) {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    // Get today's events
    const todayEvents = await eventService.getEventsByUser(userId, {
      startDate: startOfDay,
      endDate: endOfDay,
    });

    // Get tasks due today or overdue
    const tasks = await taskService.getTasksByUser(userId);
    const todayTasks = tasks.filter(task => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      return dueDate <= endOfDay && task.status !== 'DONE';
    });

    // Get upcoming deadlines (next 7 days)
    const upcomingDeadlines = await deadlineService.getDeadlinesByUser(userId, {
      daysAhead: 7,
    });

    // Calculate time remaining indicators
    const overdueDeadlines = upcomingDeadlines.filter(d => d.dueDatetime < now);
    const urgentDeadlines = upcomingDeadlines.filter(d => {
      const hoursUntil = (d.dueDatetime.getTime() - now.getTime()) / (1000 * 60 * 60);
      return hoursUntil <= 24 && hoursUntil > 0;
    });

    return {
      date: now.toISOString(),
      events: todayEvents,
      tasks: todayTasks,
      deadlines: {
        all: upcomingDeadlines,
        overdue: overdueDeadlines,
        urgent: urgentDeadlines,
      },
      stats: {
        eventsCount: todayEvents.length,
        tasksCount: todayTasks.length,
        overdueDeadlinesCount: overdueDeadlines.length,
        urgentDeadlinesCount: urgentDeadlines.length,
      },
    };
  }

  async getUpcomingDeadlines(userId: string, daysAhead: number = 30) {
    return deadlineService.getDeadlinesByUser(userId, {
      daysAhead,
    });
  }

  async getTimeConflictWarnings(userId: string, date: Date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const events = await eventService.getEventsByUser(userId, {
      startDate: startOfDay,
      endDate: endOfDay,
    });

    const tasks = await taskService.getTasksByUser(userId, {
      dueDateFrom: startOfDay,
      dueDateTo: endOfDay,
    });

    // Check for event overlaps
    const conflicts: any[] = [];
    for (let i = 0; i < events.length; i++) {
      for (let j = i + 1; j < events.length; j++) {
        const e1 = events[i];
        const e2 = events[j];
        if (
          (e1.startDatetime < e2.endDatetime && e1.endDatetime > e2.startDatetime)
        ) {
          conflicts.push({
            type: 'event_overlap',
            event1: e1,
            event2: e2,
          });
        }
      }
    }

    // Check if tasks exceed available time
    const totalTaskDuration = tasks
      .filter(t => t.estimatedDuration && t.status !== 'DONE')
      .reduce((sum, t) => sum + (t.estimatedDuration || 0), 0);

    const totalEventDuration = events.reduce((sum, e) => {
      const duration = (e.endDatetime.getTime() - e.startDatetime.getTime()) / (1000 * 60);
      return sum + duration;
    }, 0);

    const availableMinutes = 16 * 60; // Assume 16 waking hours
    const scheduledMinutes = totalEventDuration;
    const remainingMinutes = availableMinutes - scheduledMinutes;

    if (totalTaskDuration > remainingMinutes) {
      conflicts.push({
        type: 'time_shortage',
        totalTaskDuration,
        availableTime: remainingMinutes,
        deficit: totalTaskDuration - remainingMinutes,
      });
    }

    return {
      conflicts,
      hasConflicts: conflicts.length > 0,
      stats: {
        totalTaskDuration,
        scheduledEventDuration: totalEventDuration,
        availableTime: remainingMinutes,
      },
    };
  }
}

export const dashboardService = new DashboardService();

