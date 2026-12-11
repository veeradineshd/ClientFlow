import Activity from '../models/Activity.js';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import {
  assertRecordAccess,
  assertValidObjectId,
  escapeRegex,
  isAdminOrManager,
} from '../utils/permissions.js';

export const createActivity = asyncHandler(async (req, res) => {
  const { type, subject, description, customer, lead, activityDate } = req.body;

  if (customer) {
    const customerDoc = await Customer.findById(customer);
    assertRecordAccess(req.user, customerDoc);
  }

  if (lead) {
    const leadDoc = await Lead.findById(lead);
    assertRecordAccess(req.user, leadDoc);
  }

  const activity = await Activity.create({
    type,
    subject,
    description,
    customer: customer || null,
    lead: lead || null,
    createdBy: req.user._id,
    activityDate: activityDate || new Date(),
  });

  const populated = await Activity.findById(activity._id)
    .populate('customer', 'name company')
    .populate('lead', 'name company')
    .populate('createdBy', 'name email role');

  sendSuccess(res, 201, 'Activity recorded successfully', { activity: populated });
});

export const getActivities = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    type = '',
    customer = '',
    lead = '',
    search = '',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const query = {};

  if (!isAdminOrManager(req.user)) {
    const [myCustomerIds, myLeadIds] = await Promise.all([
      Customer.find({ assignedTo: req.user._id }).distinct('_id'),
      Lead.find({ assignedTo: req.user._id }).distinct('_id'),
    ]);
    query.$or = [
      { createdBy: req.user._id },
      { customer: { $in: myCustomerIds } },
      { lead: { $in: myLeadIds } },
    ];
  }

  if (type && ['call', 'email', 'meeting', 'note'].includes(type)) {
    query.type = type;
  }

  if (customer) {
    assertValidObjectId(customer, 'customer filter');
    query.customer = customer;
  }

  if (lead) {
    assertValidObjectId(lead, 'lead filter');
    query.lead = lead;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const searchCondition = [{ subject: regex }, { description: regex }];
    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: searchCondition }];
      delete query.$or;
    } else {
      query.$or = searchCondition;
    }
  }

  const [activities, total] = await Promise.all([
    Activity.find(query)
      .populate('customer', 'name company')
      .populate('lead', 'name company')
      .populate('createdBy', 'name email role')
      .sort({ activityDate: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Activity.countDocuments(query),
  ]);

  sendSuccess(res, 200, 'Activities fetched successfully', {
    activities,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getActivityById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'activity ID');

  const activity = await Activity.findById(req.params.id)
    .populate('customer', 'name company assignedTo')
    .populate('lead', 'name company assignedTo')
    .populate('createdBy', 'name email role');

  if (!activity) {
    throw new AppError('Activity not found', 404);
  }

  if (!isAdminOrManager(req.user)) {
    const isCreator = activity.createdBy?._id?.toString() === req.user._id.toString();
    const isCustomerOwner = activity.customer?.assignedTo?.toString() === req.user._id.toString();
    const isLeadOwner = activity.lead?.assignedTo?.toString() === req.user._id.toString();
    if (!isCreator && !isCustomerOwner && !isLeadOwner) {
      throw new AppError('You do not have permission to access this activity', 403);
    }
  }

  sendSuccess(res, 200, 'Activity fetched successfully', { activity });
});

export const deleteActivity = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'activity ID');

  const activity = await Activity.findById(req.params.id);
  if (!activity) {
    throw new AppError('Activity not found', 404);
  }

  if (!isAdminOrManager(req.user) && activity.createdBy.toString() !== req.user._id.toString()) {
    throw new AppError('You do not have permission to delete this activity', 403);
  }

  await Activity.deleteOne({ _id: activity._id });

  sendSuccess(res, 200, 'Activity deleted successfully', { id: activity._id });
});
