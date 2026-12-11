import User from '../models/User.js';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import Deal from '../models/Deal.js';
import Task from '../models/Task.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { assertValidObjectId, escapeRegex } from '../utils/permissions.js';

export const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search = '', role = '', isActive = '' } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const query = {};
  if (role && ['admin', 'manager', 'sales'].includes(role)) {
    query.role = role;
  }
  if (isActive === 'true') query.isActive = true;
  if (isActive === 'false') query.isActive = false;

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(query),
  ]);

  const userIds = users.map((u) => u._id);

  const [leadCounts, taskCounts, dealCounts] = await Promise.all([
    Lead.aggregate([
      { $match: { assignedTo: { $in: userIds } } },
      { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { assignedTo: { $in: userIds }, status: { $ne: 'completed' } } },
      { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
    ]),
    Deal.aggregate([
      { $match: { assignedTo: { $in: userIds }, stage: 'won' } },
      { $group: { _id: '$assignedTo', revenue: { $sum: '$value' }, wonCount: { $sum: 1 } } },
    ]),
  ]);

  const leadMap = new Map(leadCounts.map((i) => [i._id.toString(), i.count]));
  const taskMap = new Map(taskCounts.map((i) => [i._id.toString(), i.count]));
  const dealMap = new Map(dealCounts.map((i) => [i._id.toString(), i]));

  const enrichedUsers = users.map((u) => {
    const id = u._id.toString();
    const dealInfo = dealMap.get(id) || { revenue: 0, wonCount: 0 };
    return {
      ...u.toJSON(),
      stats: {
        assignedLeads: leadMap.get(id) || 0,
        openTasks: taskMap.get(id) || 0,
        wonDeals: dealInfo.wonCount,
        wonRevenue: dealInfo.revenue,
      },
    };
  });

  sendSuccess(res, 200, 'Team members fetched successfully', {
    users: enrichedUsers,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getUserById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'user ID');

  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new AppError('Team member not found', 404);
  }

  const [customersCount, leads, tasks, deals] = await Promise.all([
    Customer.countDocuments({ assignedTo: user._id }),
    Lead.find({ assignedTo: user._id }).sort({ createdAt: -1 }).limit(10),
    Task.find({ assignedTo: user._id }).sort({ dueDate: 1 }).limit(10),
    Deal.find({ assignedTo: user._id }).sort({ createdAt: -1 }).limit(10),
  ]);

  const wonDeals = deals.filter((d) => d.stage === 'won');
  const wonRevenue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);

  sendSuccess(res, 200, 'Team member profile fetched successfully', {
    user,
    overview: {
      customersCount,
      leadsCount: leads.length,
      tasksCount: tasks.length,
      wonDealsCount: wonDeals.length,
      wonRevenue,
    },
    leads,
    tasks,
    deals,
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('A user with this email already exists', 409);
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role,
    isActive: true,
  });

  const safeUser = user.toJSON();
  sendSuccess(res, 201, 'Team member created successfully', { user: safeUser });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'user ID');

  const targetUser = await User.findById(req.params.id).select('-password');
  if (!targetUser) {
    throw new AppError('Team member not found', 404);
  }

  if (targetUser._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot deactivate your own account', 400);
  }

  if (req.user.role === 'manager' && targetUser.role !== 'sales') {
    throw new AppError('Managers can only activate or deactivate sales employees', 403);
  }

  targetUser.isActive = req.body.isActive;
  await targetUser.save();

  sendSuccess(res, 200, 'User status updated successfully', { user: targetUser });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'user ID');

  const targetUser = await User.findById(req.params.id).select('-password');
  if (!targetUser) {
    throw new AppError('Team member not found', 404);
  }

  if (targetUser._id.toString() === req.user._id.toString() && req.body.role !== 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
    if (adminCount <= 1) {
      throw new AppError('Cannot demote the only active administrator', 400);
    }
  }

  targetUser.role = req.body.role;
  await targetUser.save();

  sendSuccess(res, 200, 'User role updated successfully', { user: targetUser });
});
