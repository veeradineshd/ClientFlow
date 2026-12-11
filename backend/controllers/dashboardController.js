import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import Deal from '../models/Deal.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { isAdminOrManager } from '../utils/permissions.js';

const getLastNMonthsBuckets = (n = 6) => {
  const buckets = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    buckets.push({ key, label, year: d.getFullYear(), month: d.getMonth() + 1 });
  }
  return buckets;
};

export const getDashboardStats = asyncHandler(async (req, res) => {
  const scopeMatch = isAdminOrManager(req.user) ? {} : { assignedTo: req.user._id };
  const activityMatch = isAdminOrManager(req.user) ? {} : { createdBy: req.user._id };
  const now = new Date();

  const [
    totalCustomers,
    totalLeads,
    convertedLeads,
    activeDeals,
    pendingTasks,
    overdueTasks,
    wonRevenueAgg,
    recentCustomers,
    recentLeads,
    upcomingTasks,
    recentActivities,
  ] = await Promise.all([
    Customer.countDocuments(scopeMatch),
    Lead.countDocuments(scopeMatch),
    Lead.countDocuments({ ...scopeMatch, status: 'converted' }),
    Deal.countDocuments({ ...scopeMatch, stage: { $nin: ['won', 'lost'] } }),
    Task.countDocuments({ ...scopeMatch, status: { $ne: 'completed' } }),
    Task.countDocuments({ ...scopeMatch, status: { $ne: 'completed' }, dueDate: { $lt: now } }),
    Deal.aggregate([
      { $match: { ...scopeMatch, stage: 'won' } },
      { $group: { _id: null, total: { $sum: '$value' } } },
    ]),
    Customer.find(scopeMatch)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(5),
    Lead.find(scopeMatch)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .limit(5),
    Task.find({ ...scopeMatch, status: { $ne: 'completed' } })
      .populate('assignedTo', 'name')
      .populate('relatedCustomer', 'name')
      .populate('relatedLead', 'name')
      .sort({ dueDate: 1 })
      .limit(5),
    Activity.find(activityMatch)
      .populate('customer', 'name')
      .populate('lead', 'name')
      .populate('createdBy', 'name')
      .sort({ activityDate: -1, createdAt: -1 })
      .limit(6),
  ]);

  const wonRevenue = wonRevenueAgg[0]?.total || 0;

  sendSuccess(res, 200, 'Dashboard stats fetched successfully', {
    kpis: {
      totalCustomers,
      totalLeads,
      convertedLeads,
      activeDeals,
      pendingTasks,
      overdueTasks,
      wonRevenue,
    },
    recentCustomers,
    recentLeads,
    upcomingTasks,
    recentActivities,
  });
});

export const getRevenueAnalytics = asyncHandler(async (req, res) => {
  const scopeMatch = isAdminOrManager(req.user) ? {} : { assignedTo: req.user._id };
  const buckets = getLastNMonthsBuckets(6);
  const startDate = new Date(buckets[0].year, buckets[0].month - 1, 1);

  const [monthlyAgg, pipelineAgg] = await Promise.all([
    Deal.aggregate([
      {
        $match: {
          ...scopeMatch,
          stage: 'won',
        },
      },
      {
        $addFields: {
          effectiveDate: { $ifNull: ['$wonAt', '$updatedAt'] },
        },
      },
      {
        $match: {
          effectiveDate: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$effectiveDate' },
            month: { $month: '$effectiveDate' },
          },
          revenue: { $sum: '$value' },
          dealsWon: { $sum: 1 },
        },
      },
    ]),
    Deal.aggregate([
      { $match: scopeMatch },
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          value: { $sum: '$value' },
        },
      },
    ]),
  ]);

  const monthlyMap = new Map(
    monthlyAgg.map((item) => [
      `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
      item,
    ])
  );

  const monthlyRevenue = buckets.map((b) => {
    const found = monthlyMap.get(b.key);
    return {
      month: b.label,
      revenue: found?.revenue || 0,
      dealsWon: found?.dealsWon || 0,
    };
  });

  const orderedStages = ['prospecting', 'contact', 'proposal', 'negotiation', 'won', 'lost'];
  const stageMap = new Map(pipelineAgg.map((s) => [s._id, s]));
  const salesPipeline = orderedStages.map((stage) => {
    const found = stageMap.get(stage);
    return {
      stage,
      label: stage.charAt(0).toUpperCase() + stage.slice(1),
      count: found?.count || 0,
      value: found?.value || 0,
    };
  });

  sendSuccess(res, 200, 'Revenue analytics fetched successfully', {
    monthlyRevenue,
    salesPipeline,
  });
});

export const getLeadAnalytics = asyncHandler(async (req, res) => {
  const scopeMatch = isAdminOrManager(req.user) ? {} : { assignedTo: req.user._id };

  const [statusAgg, sourceAgg] = await Promise.all([
    Lead.aggregate([
      { $match: scopeMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Lead.aggregate([
      { $match: scopeMatch },
      { $group: { _id: '$source', count: { $sum: 1 } } },
    ]),
  ]);

  const statuses = ['new', 'contacted', 'qualified', 'converted', 'lost', 'disqualified'];
  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const leadDistribution = statuses.map((status) => ({
    status,
    name: status.charAt(0).toUpperCase() + status.slice(1),
    value: statusMap.get(status) || 0,
  }));

  const leadSources = sourceAgg.map((s) => ({
    source: s._id || 'other',
    name: (s._id || 'other').charAt(0).toUpperCase() + (s._id || 'other').slice(1),
    value: s.count,
  }));

  sendSuccess(res, 200, 'Lead analytics fetched successfully', {
    leadDistribution,
    leadSources,
  });
});

export const getCustomerAnalytics = asyncHandler(async (req, res) => {
  const scopeMatch = isAdminOrManager(req.user) ? {} : { assignedTo: req.user._id };
  const buckets = getLastNMonthsBuckets(6);
  const startDate = new Date(buckets[0].year, buckets[0].month - 1, 1);

  const [growthAgg, employeePerfAgg] = await Promise.all([
    Customer.aggregate([
      {
        $match: {
          ...scopeMatch,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          customers: { $sum: 1 },
        },
      },
    ]),
    Deal.aggregate([
      {
        $match: isAdminOrManager(req.user) ? {} : { assignedTo: req.user._id },
      },
      {
        $group: {
          _id: '$assignedTo',
          wonRevenue: {
            $sum: { $cond: [{ $eq: ['$stage', 'won'] }, '$value', 0] },
          },
          wonDeals: {
            $sum: { $cond: [{ $eq: ['$stage', 'won'] }, 1, 0] },
          },
          totalDeals: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$user._id',
          name: '$user.name',
          role: '$user.role',
          wonRevenue: 1,
          wonDeals: 1,
          totalDeals: 1,
        },
      },
      { $sort: { wonRevenue: -1 } },
    ]),
  ]);

  const growthMap = new Map(
    growthAgg.map((item) => [
      `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
      item.customers,
    ])
  );

  const customerGrowth = buckets.map((b) => ({
    month: b.label,
    customers: growthMap.get(b.key) || 0,
  }));

  sendSuccess(res, 200, 'Customer and employee analytics fetched successfully', {
    customerGrowth,
    employeePerformance: employeePerfAgg,
  });
});
