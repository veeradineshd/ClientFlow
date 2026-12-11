import Notification from '../models/Notification.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { syncTaskDeadlineNotifications } from '../utils/notificationHelper.js';
import { assertValidObjectId } from '../utils/permissions.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const { page = 1, limit = 25, unreadOnly = '' } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

  await syncTaskDeadlineNotifications(req.user._id);

  const query = { user: req.user._id };
  if (unreadOnly === 'true') {
    query.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Notification.countDocuments(query),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  sendSuccess(res, 200, 'Notifications fetched successfully', {
    notifications,
    unreadCount,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const markAsRead = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'notification ID');

  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });

  sendSuccess(res, 200, 'Notification marked as read', { notification, unreadCount });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });

  sendSuccess(res, 200, 'All notifications marked as read', { unreadCount: 0 });
});
