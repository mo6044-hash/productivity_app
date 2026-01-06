import { PrismaClient, DeadlineType, DeadlineSeverity } from '@prisma/client';
import { AppError } from '../middleware/errorHandler';
import { prisma } from '../utils/prisma';

export interface CreateDeadlineInput {
  title: string;
  dueDatetime: string;
  type: DeadlineType;
  severity?: DeadlineSeverity;
  reminderOffsets?: string[];
}

export interface UpdateDeadlineInput extends Partial<CreateDeadlineInput> {
  id: string;
}

export class DeadlineService {
  async createDeadline(userId: string, input: CreateDeadlineInput) {
    const deadline = await prisma.deadline.create({
      data: {
        userId,
        title: input.title,
        dueDatetime: new Date(input.dueDatetime),
        type: input.type,
        severity: input.severity || DeadlineSeverity.SOFT,
        reminderOffsets: input.reminderOffsets || [],
      },
    });

    // Create reminders based on offsets
    if (input.reminderOffsets && input.reminderOffsets.length > 0) {
      await this.createRemindersForDeadline(userId, deadline.id, deadline.dueDatetime, input.reminderOffsets);
    }

    return deadline;
  }

  async getDeadlineById(userId: string, deadlineId: string) {
    const deadline = await prisma.deadline.findFirst({
      where: {
        id: deadlineId,
        userId,
      },
      include: {
        linkedTasks: true,
      },
    });

    if (!deadline) {
      throw new AppError(404, 'Deadline not found');
    }

    return deadline;
  }

  async getDeadlinesByUser(userId: string, filters?: {
    type?: DeadlineType;
    upcoming?: boolean; // Only future deadlines
    daysAhead?: number; // Next N days
  }) {
    const where: any = { userId };

    if (filters?.type) {
      where.type = filters.type;
    }

    if (filters?.upcoming || filters?.daysAhead) {
      const now = new Date();
      where.dueDatetime = { gte: now };
      
      if (filters.daysAhead) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + filters.daysAhead);
        where.dueDatetime.lte = futureDate;
      }
    }

    return prisma.deadline.findMany({
      where,
      include: {
        linkedTasks: true,
      },
      orderBy: {
        dueDatetime: 'asc',
      },
    });
  }

  async updateDeadline(userId: string, deadlineId: string, input: Partial<CreateDeadlineInput>) {
    await this.getDeadlineById(userId, deadlineId);

    const updateData: any = {};
    if (input.title !== undefined) updateData.title = input.title;
    if (input.dueDatetime !== undefined) updateData.dueDatetime = new Date(input.dueDatetime);
    if (input.type !== undefined) updateData.type = input.type;
    if (input.severity !== undefined) updateData.severity = input.severity;
    if (input.reminderOffsets !== undefined) updateData.reminderOffsets = input.reminderOffsets;

    return prisma.deadline.update({
      where: { id: deadlineId },
      data: updateData,
      include: {
        linkedTasks: true,
      },
    });
  }

  async deleteDeadline(userId: string, deadlineId: string) {
    await this.getDeadlineById(userId, deadlineId);
    await prisma.deadline.delete({
      where: { id: deadlineId },
    });
  }

  async linkTaskToDeadline(userId: string, deadlineId: string, taskId: string) {
    await this.getDeadlineById(userId, deadlineId);
    
    // Verify task belongs to user
    const task = await prisma.task.findFirst({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new AppError(404, 'Task not found');
    }

    return prisma.deadline.update({
      where: { id: deadlineId },
      data: {
        linkedTasks: {
          connect: { id: taskId },
        },
      },
      include: {
        linkedTasks: true,
      },
    });
  }

  private async createRemindersForDeadline(
    userId: string,
    deadlineId: string,
    dueDatetime: Date,
    offsets: string[]
  ) {
    const reminders = [];

    for (const offset of offsets) {
      const triggerDate = this.parseOffset(dueDatetime, offset);
      if (triggerDate && triggerDate > new Date()) {
        reminders.push({
          userId,
          triggerDatetime: triggerDate,
          message: `Deadline approaching: ${offset} remaining`,
          linkedType: 'DEADLINE' as const,
          linkedId: deadlineId,
          deliveryMethod: 'IN_APP' as const,
        });
      }
    }

    if (reminders.length > 0) {
      await prisma.reminder.createMany({
        data: reminders,
      });
    }
  }

  private parseOffset(baseDate: Date, offset: string): Date | null {
    const match = offset.match(/^(\d+)([dhms])$/);
    if (!match) return null;

    const value = parseInt(match[1]);
    const unit = match[2];
    const result = new Date(baseDate);

    switch (unit) {
      case 'd':
        result.setDate(result.getDate() - value);
        break;
      case 'h':
        result.setHours(result.getHours() - value);
        break;
      case 'm':
        result.setMinutes(result.getMinutes() - value);
        break;
      case 's':
        result.setSeconds(result.getSeconds() - value);
        break;
      default:
        return null;
    }

    return result;
  }

  async getDeadlineRiskAnalysis(userId: string, deadlineId: string) {
    const deadline = await this.getDeadlineById(userId, deadlineId);
    const linkedTasks = deadline.linkedTasks || [];
    
    const totalTasks = linkedTasks.length;
    const completedTasks = linkedTasks.filter(t => t.status === 'DONE').length;
    const completionRate = totalTasks > 0 ? completedTasks / totalTasks : 0;
    
    const now = new Date();
    const timeRemaining = deadline.dueDatetime.getTime() - now.getTime();
    const hoursRemaining = timeRemaining / (1000 * 60 * 60);
    
    const isOverdue = timeRemaining < 0;
    const isUrgent = hoursRemaining < 24 && !isOverdue;
    const isAtRisk = completionRate < 0.5 && hoursRemaining < 72;

    return {
      deadline,
      totalTasks,
      completedTasks,
      completionRate,
      hoursRemaining: Math.round(hoursRemaining * 10) / 10,
      isOverdue,
      isUrgent,
      isAtRisk,
    };
  }
}

export const deadlineService = new DeadlineService();

