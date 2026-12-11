import Deal from '../models/Deal.js';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { createNotification } from '../utils/notificationHelper.js';
import {
  assertRecordAccess,
  assertValidObjectId,
  buildScopeFilter,
  escapeRegex,
  isAdminOrManager,
  resolveAssignedUser,
} from '../utils/permissions.js';

export const createDeal = asyncHandler(async (req, res) => {
  const { title, customer, lead, value, stage, expectedCloseDate, assignedTo, description } = req.body;

  const customerDoc = await Customer.findById(customer);
  assertRecordAccess(req.user, customerDoc);

  if (lead) {
    const leadDoc = await Lead.findById(lead);
    if (!leadDoc) {
      throw new AppError('Referenced lead not found', 404);
    }
  }

  const resolvedAssignee = await resolveAssignedUser(req.user, assignedTo);

  const deal = await Deal.create({
    title,
    customer: customerDoc._id,
    lead: lead || null,
    value,
    stage: stage || 'prospecting',
    expectedCloseDate,
    assignedTo: resolvedAssignee,
    createdBy: req.user._id,
    description,
    wonAt: stage === 'won' ? new Date() : null,
  });

  if (resolvedAssignee.toString() !== req.user._id.toString()) {
    await createNotification({
      user: resolvedAssignee,
      title: 'New Deal Assigned',
      message: `${req.user.name} assigned deal "${deal.title}" to you.`,
      type: 'deal_updated',
      relatedEntityType: 'deal',
      relatedEntityId: deal._id,
    });
  }

  const populated = await Deal.findById(deal._id)
    .populate('customer', 'name company email')
    .populate('lead', 'name email')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  sendSuccess(res, 201, 'Deal created successfully', { deal: populated });
});

export const getDeals = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 50,
    search = '',
    stage = '',
    customer = '',
    assignedTo = '',
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

  const scopeQuery = buildScopeFilter(req.user, assignedTo || null);
  const query = { ...scopeQuery };

  if (stage) query.stage = stage;
  if (customer) {
    assertValidObjectId(customer, 'customer filter');
    query.customer = customer;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: regex }, { description: regex }];
  }

  const allowedSortFields = ['createdAt', 'value', 'expectedCloseDate', 'stage', 'title'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const sortDirection = sortOrder === 'asc' ? 1 : -1;

  const [deals, total, summaryAgg] = await Promise.all([
    Deal.find(query)
      .populate('customer', 'name company email')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ [sortField]: sortDirection })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Deal.countDocuments(query),
    Deal.aggregate([
      { $match: scopeQuery },
      {
        $group: {
          _id: null,
          wonRevenue: {
            $sum: { $cond: [{ $eq: ['$stage', 'won'] }, '$value', 0] },
          },
          activePipelineValue: {
            $sum: {
              $cond: [{ $not: [{ $in: ['$stage', ['won', 'lost']] }] }, '$value', 0],
            },
          },
          wonCount: {
            $sum: { $cond: [{ $eq: ['$stage', 'won'] }, 1, 0] },
          },
          activeCount: {
            $sum: { $cond: [{ $not: [{ $in: ['$stage', ['won', 'lost']] }] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const summary = summaryAgg[0] || {
    wonRevenue: 0,
    activePipelineValue: 0,
    wonCount: 0,
    activeCount: 0,
  };

  sendSuccess(res, 200, 'Deals fetched successfully', {
    deals,
    summary: {
      wonRevenue: summary.wonRevenue,
      activePipelineValue: summary.activePipelineValue,
      wonCount: summary.wonCount,
      activeCount: summary.activeCount,
    },
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getDealById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'deal ID');

  const deal = await Deal.findById(req.params.id)
    .populate('customer', 'name company email phone')
    .populate('lead', 'name email')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  assertRecordAccess(req.user, deal);

  sendSuccess(res, 200, 'Deal fetched successfully', { deal });
});

export const updateDeal = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'deal ID');

  const deal = await Deal.findById(req.params.id);
  assertRecordAccess(req.user, deal);

  const previousStage = deal.stage;
  const previousAssignee = deal.assignedTo.toString();

  if (req.body.customer !== undefined) {
    const customerDoc = await Customer.findById(req.body.customer);
    assertRecordAccess(req.user, customerDoc);
    deal.customer = customerDoc._id;
  }

  if (req.body.lead !== undefined) {
    if (req.body.lead) {
      const leadDoc = await Lead.findById(req.body.lead);
      if (!leadDoc) throw new AppError('Referenced lead not found', 404);
      deal.lead = leadDoc._id;
    } else {
      deal.lead = null;
    }
  }

  const allowedFields = ['title', 'value', 'stage', 'expectedCloseDate', 'description'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      deal[field] = req.body[field];
    }
  }

  if (req.body.stage !== undefined) {
    if (req.body.stage === 'won' && previousStage !== 'won') {
      deal.wonAt = new Date();
    } else if (req.body.stage !== 'won') {
      deal.wonAt = null;
    }
  }

  if (req.body.assignedTo !== undefined) {
    deal.assignedTo = await resolveAssignedUser(req.user, req.body.assignedTo);
  }

  await deal.save();

  if (
    deal.stage !== previousStage &&
    deal.assignedTo.toString() !== req.user._id.toString()
  ) {
    await createNotification({
      user: deal.assignedTo,
      title: 'Deal Stage Updated',
      message: `${req.user.name} moved deal "${deal.title}" to ${deal.stage}.`,
      type: 'deal_updated',
      relatedEntityType: 'deal',
      relatedEntityId: deal._id,
    });
  } else if (
    deal.assignedTo.toString() !== previousAssignee &&
    deal.assignedTo.toString() !== req.user._id.toString()
  ) {
    await createNotification({
      user: deal.assignedTo,
      title: 'Deal Assigned',
      message: `${req.user.name} assigned deal "${deal.title}" to you.`,
      type: 'deal_updated',
      relatedEntityType: 'deal',
      relatedEntityId: deal._id,
    });
  }

  const updated = await Deal.findById(deal._id)
    .populate('customer', 'name company email')
    .populate('lead', 'name email')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  sendSuccess(res, 200, 'Deal updated successfully', { deal: updated });
});

export const updateDealStage = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'deal ID');

  const deal = await Deal.findById(req.params.id);
  assertRecordAccess(req.user, deal);

  const { stage } = req.body;
  const previousStage = deal.stage;

  deal.stage = stage;
  if (stage === 'won' && previousStage !== 'won') {
    deal.wonAt = new Date();
  } else if (stage !== 'won') {
    deal.wonAt = null;
  }

  await deal.save();

  if (
    stage !== previousStage &&
    isAdminOrManager(req.user) &&
    deal.assignedTo.toString() !== req.user._id.toString()
  ) {
    await createNotification({
      user: deal.assignedTo,
      title: 'Deal Stage Updated',
      message: `${req.user.name} moved deal "${deal.title}" to ${stage}.`,
      type: 'deal_updated',
      relatedEntityType: 'deal',
      relatedEntityId: deal._id,
    });
  }

  const updated = await Deal.findById(deal._id)
    .populate('customer', 'name company email')
    .populate('assignedTo', 'name email role');

  sendSuccess(res, 200, 'Deal stage updated successfully', { deal: updated });
});

export const deleteDeal = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'deal ID');

  const deal = await Deal.findById(req.params.id);
  assertRecordAccess(req.user, deal);

  await Deal.deleteOne({ _id: deal._id });

  sendSuccess(res, 200, 'Deal deleted successfully', { id: deal._id });
});
