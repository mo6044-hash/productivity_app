import { prisma } from '../utils/prisma';
import { deadlineService } from './deadlineService';
import { taskService } from './taskService';
import { eventService } from './eventService';

export class SmartFeaturesService {
  /**
   * Suggest tasks for a deadline if none exist
   */
  async suggestTasksForDeadline(userId: string, deadlineId: string) {
    const deadline = await deadlineService.getDeadlineById(userId, deadlineId);

    if (deadline.linkedTasks && deadline.linkedTasks.length > 0) {
      return { suggested: false, message: 'Deadline already has linked tasks' };
    }

    // Generate suggestions based on deadline type
    const suggestions: string[] = [];

    switch (deadline.type) {
      case 'ASSIGNMENT':
        suggestions.push(
          'Review assignment requirements',
          'Research and gather materials',
          'Create outline/draft',
          'Write first draft',
          'Review and edit',
          'Final proofread'
        );
        break;
      case 'EXAM':
        suggestions.push(
          'Review course materials',
          'Create study guide',
          'Practice problems',
          'Review notes',
          'Take practice exam',
          'Final review'
        );
        break;
      case 'APPLICATION':
        suggestions.push(
          'Gather required documents',
          'Write personal statement',
          'Get recommendation letters',
          'Fill out application form',
          'Review and submit'
        );
        break;
      default:
        suggestions.push('Prepare', 'Review', 'Complete');
    }

    return {
      suggested: true,
      suggestions: suggestions.map((title, index) => ({
        title,
        priority: index < 2 ? 'HIGH' : 'MEDIUM',
        estimatedDuration: deadline.type === 'EXAM' ? 60 : 30,
      })),
    };
  }

  /**
   * Detect time conflicts and overload
   */
  async detectTimeConflicts(userId: string, date: Date) {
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

    const conflicts: any[] = [];

    // Check for overlapping events
    for (let i = 0; i < events.length; i++) {
      for (let j = i + 1; j < events.length; j++) {
        const e1 = events[i];
        const e2 = events[j];
        if (
          e1.startDatetime < e2.endDatetime &&
          e1.endDatetime > e2.startDatetime
        ) {
          conflicts.push({
            type: 'event_overlap',
            message: `Events "${e1.title}" and "${e2.title}" overlap`,
            events: [e1, e2],
          });
        }
      }
    }

    // Check if tasks exceed available time
    const totalTaskDuration = tasks
      .filter((t) => t.estimatedDuration && t.status !== 'DONE')
      .reduce((sum, t) => sum + (t.estimatedDuration || 0), 0);

    const totalEventDuration = events.reduce((sum, e) => {
      const duration =
        (e.endDatetime.getTime() - e.startDatetime.getTime()) / (1000 * 60);
      return sum + duration;
    }, 0);

    const availableMinutes = 16 * 60; // 16 waking hours
    const scheduledMinutes = totalEventDuration;
    const remainingMinutes = availableMinutes - scheduledMinutes;

    if (totalTaskDuration > remainingMinutes) {
      conflicts.push({
        type: 'time_shortage',
        message: `You have ${Math.round(totalTaskDuration)} minutes of tasks but only ${Math.round(
          remainingMinutes
        )} minutes available`,
        totalTaskDuration,
        availableTime: remainingMinutes,
        deficit: totalTaskDuration - remainingMinutes,
      });
    }

    return {
      hasConflicts: conflicts.length > 0,
      conflicts,
      stats: {
        totalTaskDuration,
        scheduledEventDuration: totalEventDuration,
        availableTime: remainingMinutes,
      },
    };
  }

  /**
   * Get deadline risk analysis
   */
  async getDeadlineRiskWarnings(userId: string) {
    const deadlines = await deadlineService.getDeadlinesByUser(userId, {
      daysAhead: 7,
    });

    const warnings = [];

    for (const deadline of deadlines) {
      const analysis = await deadlineService.getDeadlineRiskAnalysis(
        userId,
        deadline.id
      );

      if (analysis.isAtRisk || analysis.isUrgent || analysis.isOverdue) {
        warnings.push({
          deadline,
          analysis,
          message: this.generateRiskMessage(analysis),
        });
      }
    }

    return warnings;
  }

  private generateRiskMessage(analysis: any): string {
    if (analysis.isOverdue) {
      return `⚠️ Deadline "${analysis.deadline.title}" is overdue!`;
    }
    if (analysis.isUrgent) {
      return `🚨 "${analysis.deadline.title}" is due in ${Math.round(
        analysis.hoursRemaining
      )} hours`;
    }
    if (analysis.isAtRisk) {
      return `⚠️ "${analysis.deadline.title}" is at risk: only ${Math.round(
        analysis.completionRate * 100
      )}% of tasks complete`;
    }
    return '';
  }
}

export const smartFeaturesService = new SmartFeaturesService();

