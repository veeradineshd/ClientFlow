import mongoose from 'mongoose';
import Lead from '../models/Lead.js';
import Customer from '../models/Customer.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { createNotification } from '../utils/notificationHelper.js';
import {
  assertRecordAccess,
  assertValidObjectId,
  buildScopeFilter,
  escapeRegex,
  resolveAssignedUser,
} from '../utils/permissions.js';

export const createLead = asyncHandler(async (req, res) => {
  const { name, email, phone, company, source, status, priority, assignedTo, notes } = req.body;

  const resolvedAssignee = await resolveAssignedUser(req.user, assignedTo);

  const lead = await Lead.create({
    name,
    email,
    phone,
    company,
    source,
    status,
    priority,
    assignedTo: resolvedAssignee,
    createdBy: req.user._id,
    notes,
    statusHistory: [{ status: status || 'new', changedBy: req.user._id }],
  });

  if (resolvedAssignee.toString() !== req.user._id.toString()) {
    await createNotification({
      user: resolvedAssignee,
      title: 'New Lead Assigned',
      message: `${req.user.name} assigned lead "${lead.name}" to you.`,
      type: 'lead_assigned',
      relatedEntityType: 'lead',
      relatedEntityId: lead._id,
    });
  }

  const populated = await Lead.findById(lead._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  sendSuccess(res, 201, 'Lead created successfully', { lead: populated });
});

export const getLeads = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = '',
    status = '',
    priority = '',
    source = '',
    assignedTo = '',
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  const query = buildScopeFilter(req.user, assignedTo || null);

  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (source) query.source = source;

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ name: regex }, { email: regex }, { company: regex }];
  }

  const allowedSortFields = ['createdAt', 'name', 'status', 'priority'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const sortDirection = sortOrder === 'asc' ? 1 : -1;

  const [leads, total] = await Promise.all([
    Lead.find(query)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email')
      .populate('convertedCustomer', 'name email company')
      .sort({ [sortField]: sortDirection })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Lead.countDocuments(query),
  ]);

  sendSuccess(res, 200, 'Leads fetched successfully', {
    leads,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getLeadById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'lead ID');

  const lead = await Lead.findById(req.params.id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email')
    .populate('convertedCustomer', 'name email company status')
    .populate('statusHistory.changedBy', 'name email');

  assertRecordAccess(req.user, lead);

  sendSuccess(res, 200, 'Lead fetched successfully', { lead });
});

export const updateLead = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'lead ID');

  const lead = await Lead.findById(req.params.id);
  assertRecordAccess(req.user, lead);

  if (lead.status === 'converted' && req.body.status && req.body.status !== 'converted') {
    throw new AppError('Cannot change status of an already converted lead', 400);
  }

  const previousAssignee = lead.assignedTo.toString();
  const previousStatus = lead.status;

  const allowedFields = ['name', 'email', 'phone', 'company', 'source', 'priority', 'notes'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      lead[field] = req.body[field];
    }
  }

  if (req.body.status !== undefined && req.body.status !== previousStatus) {
    lead.status = req.body.status;
    lead.statusHistory.push({ status: req.body.status, changedBy: req.user._id });
  }

  if (req.body.assignedTo !== undefined) {
    lead.assignedTo = await resolveAssignedUser(req.user, req.body.assignedTo);
  }

  await lead.save();

  if (
    lead.assignedTo.toString() !== previousAssignee &&
    lead.assignedTo.toString() !== req.user._id.toString()
  ) {
    await createNotification({
      user: lead.assignedTo,
      title: 'Lead Reassigned',
      message: `${req.user.name} assigned lead "${lead.name}" to you.`,
      type: 'lead_assigned',
      relatedEntityType: 'lead',
      relatedEntityId: lead._id,
    });
  }

  const updated = await Lead.findById(lead._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email')
    .populate('convertedCustomer', 'name email company');

  sendSuccess(res, 200, 'Lead updated successfully', { lead: updated });
});

export const updateLeadStatus = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'lead ID');

  const lead = await Lead.findById(req.params.id);
  assertRecordAccess(req.user, lead);

  if (lead.status === 'converted') {
    throw new AppError('Lead is already converted and its status cannot be changed', 400);
  }

  const { status } = req.body;
  if (lead.status !== status) {
    lead.status = status;
    lead.statusHistory.push({ status, changedBy: req.user._id });
    await lead.save();
  }

  const updated = await Lead.findById(lead._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email');

  sendSuccess(res, 200, 'Lead status updated successfully', { lead: updated });
});

export const convertLead = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'lead ID');

  const lead = await Lead.findById(req.params.id);
  assertRecordAccess(req.user, lead);

  if (lead.status === 'converted' || lead.convertedCustomer) {
    throw new AppError('Lead has already been converted to a customer', 409);
  }

  if (['lost', 'disqualified'].includes(lead.status)) {
    throw new AppError(`Cannot convert a lead with status '${lead.status}'`, 400);
  }

  let createdCustomer = null;
  let updatedLead = null;

  // Attempt MongoDB transaction when supported (Atlas / replica set);
  // gracefully fall back to atomic conditional update on standalone MongoDB.
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const freshLead = await Lead.findOne({
        _id: lead._id,
        status: { $ne: 'converted' },
        convertedCustomer: null,
      }).session(session);

      if (!freshLead) {
        throw new AppError('Lead has already been converted to a customer', 409);
      }

      const [customerDoc] = await Customer.create(
        [
          {
            name: freshLead.name,
            email: freshLead.email,
            phone: freshLead.phone,
            company: freshLead.company,
            status: 'active',
            assignedTo: freshLead.assignedTo,
            createdBy: req.user._id,
            notes: freshLead.notes ? `Converted from lead: ${freshLead.notes}` : 'Converted from CRM lead',
          },
        ],
        { session }
      );

      freshLead.status = 'converted';
      freshLead.convertedCustomer = customerDoc._id;
      freshLead.statusHistory.push({ status: 'converted', changedBy: req.user._id });
      await freshLead.save({ session });

      createdCustomer = customerDoc;
      updatedLead = freshLead;
    });
  } catch (err) {
    const isTransactionUnsupported =
      err?.code === 20 ||
      /Transaction numbers are only allowed on a replica set member or mongos/i.test(err?.message || '');

    if (!isTransactionUnsupported) {
      throw err;
    }

    // Standalone MongoDB fallback with atomic lock via conditional findOneAndUpdate
    createdCustomer = await Customer.create({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      status: 'active',
      assignedTo: lead.assignedTo,
      createdBy: req.user._id,
      notes: lead.notes ? `Converted from lead: ${lead.notes}` : 'Converted from CRM lead',
    });

    updatedLead = await Lead.findOneAndUpdate(
      {
        _id: lead._id,
        status: { $ne: 'converted' },
        convertedCustomer: null,
      },
      {
        $set: {
          status: 'converted',
          convertedCustomer: createdCustomer._id,
        },
        $push: {
          statusHistory: { status: 'converted', changedBy: req.user._id },
        },
      },
      { new: true }
    );

    if (!updatedLead) {
      await Customer.deleteOne({ _id: createdCustomer._id });
      throw new AppError('Lead has already been converted to a customer', 409);
    }
  } finally {
    await session.endSession();
  }

  const [populatedLead, populatedCustomer] = await Promise.all([
    Lead.findById(updatedLead._id)
      .populate('assignedTo', 'name email role')
      .populate('convertedCustomer', 'name email company status'),
    Customer.findById(createdCustomer._id).populate('assignedTo', 'name email role'),
  ]);

  sendSuccess(res, 200, 'Lead converted to customer successfully', {
    lead: populatedLead,
    customer: populatedCustomer,
  });
});

export const deleteLead = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'lead ID');

  const lead = await Lead.findById(req.params.id);
  assertRecordAccess(req.user, lead);

  await Lead.deleteOne({ _id: lead._id });

  sendSuccess(res, 200, 'Lead deleted successfully', { id: lead._id });
});
