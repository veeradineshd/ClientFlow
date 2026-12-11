import User from '../models/User.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { clearAuthCookie, generateToken, setAuthCookie } from '../utils/tokenUtils.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  // Public registration always assigns 'sales' role; admin privileges require an admin action
  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: 'sales',
    isActive: true,
  });

  const token = generateToken(user._id);
  setAuthCookie(res, token);

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  sendSuccess(res, 201, 'Registration successful', { user: safeUser });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateToken(user._id);
  setAuthCookie(res, token);

  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  sendSuccess(res, 200, 'Login successful', { user: safeUser });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  sendSuccess(res, 200, 'Logged out successfully', {});
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Current user fetched successfully', { user: req.user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, phone },
    { new: true, runValidators: true }
  ).select('-password');

  sendSuccess(res, 200, 'Profile updated successfully', { user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 400);
  }

  user.password = newPassword;
  await user.save();

  sendSuccess(res, 200, 'Password updated successfully', {});
});
