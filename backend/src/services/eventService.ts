import { PrismaClient, EventCategory } from '@prisma/client';
import { AppError } from '../middleware/errorHandler';
import { prisma } from '../utils/prisma';

export interface CreateEventInput {
  title: string;
  startDatetime: string;
  endDatetime: string;
  location?: string;
  category: EventCategory;
  recurring?: boolean;
  recurrenceRule?: string;
}

export interface UpdateEventInput extends Partial<CreateEventInput> {
  id: string;
}

export class EventService {
  async createEvent(userId: string, input: CreateEventInput) {
    const startDate = new Date(input.startDatetime);
    const endDate = new Date(input.endDatetime);

    if (endDate <= startDate) {
      throw new AppError(400, 'End datetime must be after start datetime');
    }

    const event = await prisma.event.create({
      data: {
        userId,
        title: input.title,
        startDatetime: startDate,
        endDatetime: endDate,
        location: input.location || null,
        category: input.category,
        recurring: input.recurring || false,
        recurrenceRule: input.recurrenceRule || null,
      },
      include: {
        linkedTasks: true,
      },
    });

    return event;
  }

  async getEventById(userId: string, eventId: string) {
    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        userId,
      },
      include: {
        linkedTasks: true,
      },
    });

    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    return event;
  }

  async getEventsByUser(userId: string, filters?: {
    category?: EventCategory;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: any = { userId };

    if (filters?.category) {
      where.category = filters.category;
    }

    if (filters?.startDate || filters?.endDate) {
      where.OR = [
        {
          startDatetime: {
            gte: filters.startDate || new Date(0),
            lte: filters.endDate || new Date('2100-01-01'),
          },
        },
        {
          endDatetime: {
            gte: filters.startDate || new Date(0),
            lte: filters.endDate || new Date('2100-01-01'),
          },
        },
      ];
    }

    return prisma.event.findMany({
      where,
      include: {
        linkedTasks: true,
      },
      orderBy: {
        startDatetime: 'asc',
      },
    });
  }

  async updateEvent(userId: string, eventId: string, input: Partial<CreateEventInput>) {
    await this.getEventById(userId, eventId);

    const updateData: any = {};
    if (input.title !== undefined) updateData.title = input.title;
    if (input.startDatetime !== undefined) updateData.startDatetime = new Date(input.startDatetime);
    if (input.endDatetime !== undefined) updateData.endDatetime = new Date(input.endDatetime);
    if (input.location !== undefined) updateData.location = input.location || null;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.recurring !== undefined) updateData.recurring = input.recurring;
    if (input.recurrenceRule !== undefined) updateData.recurrenceRule = input.recurrenceRule || null;

    if (updateData.endDatetime && updateData.startDatetime) {
      if (updateData.endDatetime <= updateData.startDatetime) {
        throw new AppError(400, 'End datetime must be after start datetime');
      }
    }

    return prisma.event.update({
      where: { id: eventId },
      data: updateData,
      include: {
        linkedTasks: true,
      },
    });
  }

  async deleteEvent(userId: string, eventId: string) {
    await this.getEventById(userId, eventId);
    await prisma.event.delete({
      where: { id: eventId },
    });
  }

  async linkTaskToEvent(userId: string, eventId: string, taskId: string) {
    await this.getEventById(userId, eventId);
    
    const task = await prisma.task.findFirst({
      where: { id: taskId, userId },
    });

    if (!task) {
      throw new AppError(404, 'Task not found');
    }

    return prisma.event.update({
      where: { id: eventId },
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

  async detectConflicts(userId: string, startDatetime: Date, endDatetime: Date, excludeEventId?: string) {
    const conflictingEvents = await prisma.event.findMany({
      where: {
        userId,
        id: excludeEventId ? { not: excludeEventId } : undefined,
        OR: [
          {
            startDatetime: { lt: endDatetime },
            endDatetime: { gt: startDatetime },
          },
        ],
      },
    });

    return conflictingEvents;
  }
}

export const eventService = new EventService();

