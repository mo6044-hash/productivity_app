import { PrismaClient, TaskStatus, Priority } from '@prisma/client';
import { AppError } from '../middleware/errorHandler';
import { prisma } from '../utils/prisma';

export interface CreateTaskInput {
  title: string;
  status?: TaskStatus;
  priority?: Priority;
  estimatedDuration?: number;
  dueDate?: string;
  startTime?: string;
  hardDeadline?: boolean;
  classId?: string;
  recurrenceRule?: string;
  tags?: string[];
  notes?: string;
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: string;
}

export class TaskService {
  async createTask(userId: string, input: CreateTaskInput) {
    const task = await prisma.task.create({
      data: {
        userId,
        title: input.title,
        status: input.status || TaskStatus.TODO,
        priority: input.priority || Priority.MEDIUM,
        estimatedDuration: input.estimatedDuration,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        startTime: input.startTime ? new Date(input.startTime) : null,
        hardDeadline: input.hardDeadline || false,
        classId: input.classId || null,
        recurrenceRule: input.recurrenceRule || null,
        tags: input.tags || [],
        notes: input.notes || null,
      },
      include: {
        class: true,
      },
    });

    return task;
  }

  async getTaskById(userId: string, taskId: string) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        userId,
      },
      include: {
        class: true,
      },
    });

    if (!task) {
      throw new AppError(404, 'Task not found');
    }

    return task;
  }

  async getTasksByUser(userId: string, filters?: {
    status?: TaskStatus;
    priority?: Priority;
    classId?: string;
    dueDateFrom?: Date;
    dueDateTo?: Date;
  }) {
    const where: any = { userId };

    if (filters?.status) {
      where.status = filters.status;
    }
    if (filters?.priority) {
      where.priority = filters.priority;
    }
    if (filters?.classId) {
      where.classId = filters.classId;
    }
    if (filters?.dueDateFrom || filters?.dueDateTo) {
      where.dueDate = {};
      if (filters.dueDateFrom) {
        where.dueDate.gte = filters.dueDateFrom;
      }
      if (filters.dueDateTo) {
        where.dueDate.lte = filters.dueDateTo;
      }
    }

    return prisma.task.findMany({
      where,
      include: {
        class: true,
      },
      orderBy: [
        { priority: 'desc' },
        { dueDate: 'asc' },
        { createdAt: 'desc' },
      ],
    });
  }

  async updateTask(userId: string, taskId: string, input: Partial<CreateTaskInput>) {
    // Verify ownership
    await this.getTaskById(userId, taskId);

    const updateData: any = {};
    if (input.title !== undefined) updateData.title = input.title;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.priority !== undefined) updateData.priority = input.priority;
    if (input.estimatedDuration !== undefined) updateData.estimatedDuration = input.estimatedDuration;
    if (input.dueDate !== undefined) updateData.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    if (input.startTime !== undefined) updateData.startTime = input.startTime ? new Date(input.startTime) : null;
    if (input.hardDeadline !== undefined) updateData.hardDeadline = input.hardDeadline;
    if (input.classId !== undefined) updateData.classId = input.classId || null;
    if (input.recurrenceRule !== undefined) updateData.recurrenceRule = input.recurrenceRule || null;
    if (input.tags !== undefined) updateData.tags = input.tags;
    if (input.notes !== undefined) updateData.notes = input.notes || null;

    return prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        class: true,
      },
    });
  }

  async deleteTask(userId: string, taskId: string) {
    await this.getTaskById(userId, taskId);
    await prisma.task.delete({
      where: { id: taskId },
    });
  }

  async bulkUpdateTasks(userId: string, taskIds: string[], updates: Partial<CreateTaskInput>) {
    // Verify all tasks belong to user
    const tasks = await prisma.task.findMany({
      where: {
        id: { in: taskIds },
        userId,
      },
    });

    if (tasks.length !== taskIds.length) {
      throw new AppError(403, 'Some tasks not found or access denied');
    }

    const updateData: any = {};
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.priority !== undefined) updateData.priority = updates.priority;
    if (updates.dueDate !== undefined) updateData.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;

    return prisma.task.updateMany({
      where: {
        id: { in: taskIds },
        userId,
      },
      data: updateData,
    });
  }
}

export const taskService = new TaskService();

