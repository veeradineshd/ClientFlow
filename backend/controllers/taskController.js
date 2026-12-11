import Task from '../models/Task.js';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { createNotification } from '../utils/notificationHelper.js';
import {
  assertRecordAccess,
  assertValidObjectId,
  buildScopeFilter,
  escapeRegex,
  resolveAssignedUser,
} from '../utils/permissions.js';

export const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    relatedCustomer,
    relatedLead,
    assignedTo,
    dueDate,
    priority,
    status,
  } = req.body;

  if (relatedCustomer) {
    const cust = await Customer.findById(relatedCustomer);
    assertRecordAccess(req.user, cust);
  }

  if (relatedLead) {
    const lead = await Lead.findById(relatedLead);
    assertRecordAccess(req.user, lead);
  }

  const resolvedAssignee = await resolveAssignedUser(req.user, assignedTo);

  const task = await Task.create({
    title,
    description,
    relatedCustomer: relatedCustomer || null,
    relatedLead: relatedLead || null,
    assignedTo: resolvedAssignee,
    createdBy: req.user._id,
    dueDate,
    priority: priority || 'medium',
    status: status || 'pending',
    completedAt: status === 'completed' ? new Date() : null,
  });

  if (resolvedAssignee.toString() !== req.user._id.toString()) {
    await createNotification({
      user: resolvedAssignee,
      title: 'New Task Assigned',
      message: `${req.user.name} assigned task "${task.title}" to you.`,
      type: 'task_assigned',
      relatedEntityType: 'task',
      relatedEntityId: task._id,
    });
  }

  const populated = await Task.findById(task._id)
    .populate('relatedCustomer', 'name company')
    .populate('relatedLead', 'name company')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  sendSuccess(res, 201, 'Task created successfully', { task: populated });
});

export const getTasks = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    search = '',
    status = '',
    priority = '',
    filter = '',
    assignedTo = '',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const scopeQuery = buildScopeFilter(req.user, assignedTo || null);
  const query = { ...scopeQuery };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (status) query.status = status;
  if (priority) query.priority = priority;

  if (filter === 'overdue') {
    query.status = { $ne: 'completed' };
    query.dueDate = { $lt: now };
  } else if (filter === 'today') {
    query.status = { $ne: 'completed' };
    query.dueDate = { $gte: startOfToday, $lte: endOfToday };
  } else if (filter === 'upcoming') {
    query.status = { $ne: 'completed' };
    query.dueDate = { $gt: endOfToday };
  } else if (filter === 'completed') {
    query.status = 'completed';
  } else if (filter === 'pending') {
    query.status = { $in: ['pending', 'in-progress'] };
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  const [tasks, total, pendingCount, overdueCount, todayCount, completedCount] = await Promise.all([
    Task.find(query)
      .populate('relatedCustomer', 'name company')
      .populate('relatedLead', 'name company')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ dueDate: 1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Task.countDocuments(query),
    Task.countDocuments({ ...scopeQuery, status: { $ne: 'completed' } }),
    Task.countDocuments({ ...scopeQuery, status: { $ne: 'completed' }, dueDate: { $lt: now } }),
    Task.countDocuments({
      ...scopeQuery,
      status: { $ne: 'completed' },
      dueDate: { $gte: startOfToday, $lte: endOfToday },
    }),
    Task.countDocuments({ ...scopeQuery, status: 'completed' }),
  ]);

  sendSuccess(res, 200, 'Tasks fetched successfully', {
    tasks,
    counts: {
      pending: pendingCount,
      overdue: overdueCount,
      today: todayCount,
      completed: completedCount,
    },
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'task ID');

  const task = await Task.findById(req.params.id)
    .populate('relatedCustomer', 'name company email')
    .populate('relatedLead', 'name company email')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  assertRecordAccess(req.user, task);

  sendSuccess(res, 200, 'Task fetched successfully', { task });
});

export const updateTask = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'task ID');

  const task = await Task.findById(req.params.id);
  assertRecordAccess(req.user, task);

  const previousAssignee = task.assignedTo.toString();

  if (req.body.relatedCustomer !== undefined) {
    if (req.body.relatedCustomer) {
      const cust = await Customer.findById(req.body.relatedCustomer);
      assertRecordAccess(req.user, cust);
      task.relatedCustomer = cust._id;
    } else {
      task.relatedCustomer = null;
    }
  }

  if (req.body.relatedLead !== undefined) {
    if (req.body.relatedLead) {
      const lead = await Lead.findById(req.body.relatedLead);
      assertRecordAccess(req.user, lead);
      task.relatedLead = lead._id;
    } else {
      task.relatedLead = null;
    }
  }

  const allowedFields = ['title', 'description', 'dueDate', 'priority', 'status'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      task[field] = req.body[field];
    }
  }

  if (req.body.status !== undefined) {
    task.completedAt = req.body.status === 'completed' ? new Date() : null;
  }

  if (req.body.assignedTo !== undefined) {
    task.assignedTo = await resolveAssignedUser(req.user, req.body.assignedTo);
  }

  await task.save();

  if (
    task.assignedTo.toString() !== previousAssignee &&
    task.assignedTo.toString() !== req.user._id.toString()
  ) {
    await createNotification({
      user: task.assignedTo,
      title: 'Task Assigned',
      message: `${req.user.name} assigned task "${task.title}" to you.`,
      type: 'task_assigned',
      relatedEntityType: 'task',
      relatedEntityId: task._id,
    });
  }

  const updated = await Task.findById(task._id)
    .populate('relatedCustomer', 'name company')
    .populate('relatedLead', 'name company')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  sendSuccess(res, 200, 'Task updated successfully', { task: updated });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'task ID');

  const task = await Task.findById(req.params.id);
  assertRecordAccess(req.user, task);

  const { status } = req.body;
  task.status = status;
  task.completedAt = status === 'completed' ? new Date() : null;
  await task.save();

  const updated = await Task.findById(task._id)
    .populate('relatedCustomer', 'name company')
    .populate('relatedLead', 'name company')
    .populate('assignedTo', 'name email role');

  sendSuccess(res, 200, 'Task status updated successfully', { task: updated });
});

export const deleteTask = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'task ID');

  const task = await Task.findById(req.params.id);
  assertRecordAccess(req.user, task);

  await Task.deleteOne({ _id: task._id });

  sendSuccess(res, 200, 'Task deleted successfully', { id: task._id });
});
