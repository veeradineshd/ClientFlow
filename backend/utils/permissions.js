import mongoose from 'mongoose';
import User from '../models/User.js';
import { AppError } from './apiResponse.js';

export const isAdminOrManager = (user) => ['admin', 'manager'].includes(user?.role);

export const assertValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
};

export const assertRecordAccess = (user, record, ownerField = 'assignedTo') => {
  if (!record) {
    throw new AppError('Record not found', 404);
  }
  if (isAdminOrManager(user)) {
    return;
  }
  const ownerId = record[ownerField]?._id
    ? record[ownerField]._id.toString()
    : record[ownerField]?.toString();
  if (ownerId !== user._id.toString()) {
    throw new AppError('You do not have permission to access this record', 403);
  }
};

export const resolveAssignedUser = async (currentUser, requestedAssignedTo) => {
  if (!isAdminOrManager(currentUser)) {
    if (requestedAssignedTo && requestedAssignedTo.toString() !== currentUser._id.toString()) {
      throw new AppError('Sales employees cannot assign records to other team members', 403);
    }
    return currentUser._id;
  }

  const targetId = requestedAssignedTo || currentUser._id;
  assertValidObjectId(targetId, 'assignedTo user ID');

  const assignee = await User.findById(targetId).select('_id isActive');
  if (!assignee) {
    throw new AppError('Assigned employee not found', 404);
  }
  if (!assignee.isActive) {
    throw new AppError('Cannot assign record to an inactive user', 400);
  }
  return assignee._id;
};

export const buildScopeFilter = (user, requestedAssignedTo = null) => {
  if (!isAdminOrManager(user)) {
    return { assignedTo: user._id };
  }
  if (requestedAssignedTo) {
    assertValidObjectId(requestedAssignedTo, 'assignedTo filter');
    return { assignedTo: new mongoose.Types.ObjectId(requestedAssignedTo) };
  }
  return {};
};

export const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
