import Customer from '../models/Customer.js';
import Deal from '../models/Deal.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import {
  assertRecordAccess,
  assertValidObjectId,
  buildScopeFilter,
  escapeRegex,
  resolveAssignedUser,
} from '../utils/permissions.js';

export const createCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, company, industry, address, status, assignedTo, notes } = req.body;

  const resolvedAssignee = await resolveAssignedUser(req.user, assignedTo);

  const customer = await Customer.create({
    name,
    email,
    phone,
    company,
    industry,
    address,
    status,
    assignedTo: resolvedAssignee,
    createdBy: req.user._id,
    notes,
  });

  const populated = await Customer.findById(customer._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  sendSuccess(res, 201, 'Customer created successfully', { customer: populated });
});

export const getCustomers = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    status = '',
    assignedTo = '',
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  const query = buildScopeFilter(req.user, assignedTo || null);

  if (status && ['active', 'inactive'].includes(status)) {
    query.status = status;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ name: regex }, { email: regex }, { company: regex }];
  }

  const allowedSortFields = ['createdAt', 'name', 'company', 'status'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const sortDirection = sortOrder === 'asc' ? 1 : -1;

  const [customers, total] = await Promise.all([
    Customer.find(query)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ [sortField]: sortDirection })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Customer.countDocuments(query),
  ]);

  sendSuccess(res, 200, 'Customers fetched successfully', {
    customers,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getCustomerById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'customer ID');

  const customer = await Customer.findById(req.params.id)
    .populate('assignedTo', 'name email role phone')
    .populate('createdBy', 'name email');

  assertRecordAccess(req.user, customer);

  const [deals, tasks, activities] = await Promise.all([
    Deal.find({ customer: customer._id })
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 }),
    Task.find({ relatedCustomer: customer._id })
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1 }),
    Activity.find({ customer: customer._id })
      .populate('createdBy', 'name email role')
      .sort({ activityDate: -1, createdAt: -1 }),
  ]);

  sendSuccess(res, 200, 'Customer profile fetched successfully', {
    customer,
    deals,
    tasks,
    activities,
  });
});

export const updateCustomer = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'customer ID');

  const customer = await Customer.findById(req.params.id);
  assertRecordAccess(req.user, customer);

  const allowedFields = ['name', 'email', 'phone', 'company', 'industry', 'address', 'status', 'notes'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      customer[field] = req.body[field];
    }
  }

  if (req.body.assignedTo !== undefined) {
    customer.assignedTo = await resolveAssignedUser(req.user, req.body.assignedTo);
  }

  await customer.save();

  const updated = await Customer.findById(customer._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  sendSuccess(res, 200, 'Customer updated successfully', { customer: updated });
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'customer ID');

  const customer = await Customer.findById(req.params.id);
  assertRecordAccess(req.user, customer);

  await Customer.deleteOne({ _id: customer._id });

  sendSuccess(res, 200, 'Customer deleted successfully', { id: customer._id });
});
