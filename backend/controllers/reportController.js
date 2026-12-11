import Deal from '../models/Deal.js';
import Lead from '../models/Lead.js';
import Customer from '../models/Customer.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { isAdminOrManager } from '../utils/permissions.js';

const resolveDateRange = (query) => {
  const { preset = '30d', startDate, endDate } = query;
  const now = new Date();
  let start;
  let end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (preset === 'today') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  } else if (preset === '7d') {
    start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
  } else if (preset === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  } else if (preset === 'custom') {
    if (!startDate || !endDate) {
      throw new AppError('Start date and end date are required for custom range', 400);
    }
    start = new Date(startDate);
    end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new AppError('Invalid custom date format', 400);
    }
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    if (start > end) {
      throw new AppError('Start date cannot be after end date', 400);
    }
  } else {
    // default 30d
    start = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
  }

  return { start, end };
};

export const getSalesReport = asyncHandler(async (req, res) => {
  const { start, end } = resolveDateRange(req.query);
  const scopeMatch = isAdminOrManager(req.user) ? {} : { assignedTo: req.user._id };

  const matchFilter = {
    ...scopeMatch,
    createdAt: { $gte: start, $lte: end },
  };

  const [deals, stageBreakdown] = await Promise.all([
    Deal.find(matchFilter)
      .populate('customer', 'name company email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 }),
    Deal.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          value: { $sum: '$value' },
        },
      },
    ]),
  ]);

  const totalDeals = deals.length;
  const wonDeals = deals.filter((d) => d.stage === 'won');
  const lostDeals = deals.filter((d) => d.stage === 'lost');
  const wonRevenue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);
  const pipelineValue = deals
    .filter((d) => !['won', 'lost'].includes(d.stage))
    .reduce((sum, d) => sum + (d.value || 0), 0);
  const closedCount = wonDeals.length + lostDeals.length;
  const winRate = closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;

  sendSuccess(res, 200, 'Sales report generated successfully', {
    range: { start, end },
    summary: {
      totalDeals,
      wonCount: wonDeals.length,
      lostCount: lostDeals.length,
      wonRevenue,
      pipelineValue,
      winRate,
    },
    stageBreakdown: stageBreakdown.map((s) => ({
      stage: s._id,
      count: s.count,
      value: s.value,
    })),
    deals,
  });
});

export const getLeadsReport = asyncHandler(async (req, res) => {
  const { start, end } = resolveDateRange(req.query);
  const scopeMatch = isAdminOrManager(req.user) ? {} : { assignedTo: req.user._id };

  const dateFilter = {
    ...scopeMatch,
    createdAt: { $gte: start, $lte: end },
  };

  const [leads, newCustomersCount, statusBreakdown, sourceBreakdown] = await Promise.all([
    Lead.find(dateFilter)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 }),
    Customer.countDocuments(dateFilter),
    Lead.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Lead.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$source', count: { $sum: 1 } } },
    ]),
  ]);

  const totalLeads = leads.length;
  const convertedCount = leads.filter((l) => l.status === 'converted').length;
  const conversionRate = totalLeads > 0 ? Math.round((convertedCount / totalLeads) * 100) : 0;

  sendSuccess(res, 200, 'Lead conversion and customer growth report generated successfully', {
    range: { start, end },
    summary: {
      totalLeads,
      convertedCount,
      conversionRate,
      newCustomersCount,
    },
    statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
    sourceBreakdown: sourceBreakdown.map((s) => ({ source: s._id, count: s.count })),
    leads,
  });
});

export const getEmployeesReport = asyncHandler(async (req, res) => {
  const { start, end } = resolveDateRange(req.query);
  const userQuery = isAdminOrManager(req.user) ? {} : { _id: req.user._id };

  const users = await User.find(userQuery).select('name email role isActive').sort({ name: 1 });
  const dateFilter = { createdAt: { $gte: start, $lte: end } };

  const [customerCounts, leadCounts, dealStats, taskStats] = await Promise.all([
    Customer.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
    ]),
    Lead.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$assignedTo',
          total: { $sum: 1 },
          converted: { $sum: { $cond: [{ $eq: ['$status', 'converted'] }, 1, 0] } },
        },
      },
    ]),
    Deal.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$assignedTo',
          totalDeals: { $sum: 1 },
          wonDeals: { $sum: { $cond: [{ $eq: ['$stage', 'won'] }, 1, 0] } },
          wonRevenue: { $sum: { $cond: [{ $eq: ['$stage', 'won'] }, '$value', 0] } },
        },
      },
    ]),
    Task.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$assignedTo',
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const toMap = (arr) => new Map(arr.map((item) => [item._id?.toString(), item]));
  const custMap = toMap(customerCounts);
  const leadMap = toMap(leadCounts);
  const dealMap = toMap(dealStats);
  const taskMap = toMap(taskStats);

  const employees = users.map((u) => {
    const id = u._id.toString();
    const l = leadMap.get(id) || { total: 0, converted: 0 };
    const d = dealMap.get(id) || { totalDeals: 0, wonDeals: 0, wonRevenue: 0 };
    const t = taskMap.get(id) || { totalTasks: 0, completedTasks: 0 };
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      customersAdded: custMap.get(id)?.count || 0,
      leadsAssigned: l.total,
      leadsConverted: l.converted,
      totalDeals: d.totalDeals,
      wonDeals: d.wonDeals,
      wonRevenue: d.wonRevenue,
      totalTasks: t.totalTasks,
      completedTasks: t.completedTasks,
    };
  });

  sendSuccess(res, 200, 'Employee productivity report generated successfully', {
    range: { start, end },
    employees,
  });
});
