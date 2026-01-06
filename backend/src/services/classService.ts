import { PrismaClient } from '@prisma/client';
import { AppError } from '../middleware/errorHandler';
import { prisma } from '../utils/prisma';

export interface CreateClassInput {
  name: string;
  instructor?: string;
  meetingTimes?: string[];
  term?: string;
  color?: string;
}

export interface UpdateClassInput extends Partial<CreateClassInput> {
  id: string;
}

export class ClassService {
  async createClass(userId: string, input: CreateClassInput) {
    const classItem = await prisma.class.create({
      data: {
        userId,
        name: input.name,
        instructor: input.instructor || null,
        meetingTimes: input.meetingTimes || [],
        term: input.term || null,
        color: input.color || '#3B82F6',
      },
    });

    return classItem;
  }

  async getClassById(userId: string, classId: string) {
    const classItem = await prisma.class.findFirst({
      where: {
        id: classId,
        userId,
      },
      include: {
        tasks: true,
      },
    });

    if (!classItem) {
      throw new AppError(404, 'Class not found');
    }

    return classItem;
  }

  async getClassesByUser(userId: string) {
    return prisma.class.findMany({
      where: { userId },
      include: {
        tasks: {
          where: {
            status: { not: 'DONE' },
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async updateClass(userId: string, classId: string, input: Partial<CreateClassInput>) {
    await this.getClassById(userId, classId);

    const updateData: any = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.instructor !== undefined) updateData.instructor = input.instructor || null;
    if (input.meetingTimes !== undefined) updateData.meetingTimes = input.meetingTimes;
    if (input.term !== undefined) updateData.term = input.term || null;
    if (input.color !== undefined) updateData.color = input.color;

    return prisma.class.update({
      where: { id: classId },
      data: updateData,
      include: {
        tasks: true,
      },
    });
  }

  async deleteClass(userId: string, classId: string) {
    await this.getClassById(userId, classId);
    await prisma.class.delete({
      where: { id: classId },
    });
  }
}

export const classService = new ClassService();

