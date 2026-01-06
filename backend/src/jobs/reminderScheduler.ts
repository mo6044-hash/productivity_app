import cron from 'node-cron';
import { prisma } from '../utils/prisma';

export function startReminderScheduler() {
  // Run every minute to check for due reminders
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      
      // Find reminders that should be triggered
      const dueReminders = await prisma.reminder.findMany({
        where: {
          delivered: false,
          triggerDatetime: {
            lte: now,
          },
        },
      });

      // Mark as delivered (in a real app, you'd send notifications here)
      if (dueReminders.length > 0) {
        await prisma.reminder.updateMany({
          where: {
            id: {
              in: dueReminders.map(r => r.id),
            },
          },
          data: {
            delivered: true,
          },
        });

        console.log(`📬 Processed ${dueReminders.length} reminders`);
      }
    } catch (error) {
      console.error('Error in reminder scheduler:', error);
    }
  });

  // Cleanup old delivered reminders (daily at 2 AM)
  cron.schedule('0 2 * * *', async () => {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await prisma.reminder.deleteMany({
        where: {
          delivered: true,
          createdAt: {
            lt: thirtyDaysAgo,
          },
        },
      });

      if (result.count > 0) {
        console.log(`🧹 Cleaned up ${result.count} old reminders`);
      }
    } catch (error) {
      console.error('Error cleaning up reminders:', error);
    }
  });
}

