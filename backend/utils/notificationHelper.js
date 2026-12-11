import Notification from '../models/Notification.js';
import Task from '../models/Task.js';

export const createNotification = async ({
  user,
  title,
  message,
  type = 'system',
  relatedEntityType = 'system',
  relatedEntityId = null,
}) => {
  if (!user) return null;
  try {
    return await Notification.create({
      user,
      title,
      message,
      type,
      relatedEntityType,
      relatedEntityId,
    });
  } catch (err) {
    // Notification creation should never crash primary CRUD operations
    console.error('Notification creation warning:', err.message);
    return null;
  }
};

/**
 * Generates idempotent task deadline/overdue notifications for a user
 * so due/overdue tasks appear in the notification feed without duplicates.
 */
export const syncTaskDeadlineNotifications = async (userId) => {
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const tasks = await Task.find({
    assignedTo: userId,
    status: { $ne: 'completed' },
    dueDate: { $lte: in24Hours },
  }).select('_id title dueDate');

  for (const task of tasks) {
    const isOverdue = task.dueDate < now;
    const type = isOverdue ? 'task_overdue' : 'task_due';

    const existing = await Notification.findOne({
      user: userId,
      type,
      relatedEntityType: 'task',
      relatedEntityId: task._id,
    }).select('_id');

    if (!existing) {
      await createNotification({
        user: userId,
        type,
        title: isOverdue ? 'Task Overdue' : 'Upcoming Task Deadline',
        message: isOverdue
          ? `Task "${task.title}" is past its due date.`
          : `Task "${task.title}" is due within 24 hours.`,
        relatedEntityType: 'task',
        relatedEntityId: task._id,
      });
    }
  }
};
