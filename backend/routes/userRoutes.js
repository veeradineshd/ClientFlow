import express from 'express';
import {
  createUser,
  getUserById,
  getUsers,
  updateUserRole,
  updateUserStatus,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createUserSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from '../validators/userValidator.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(authorize('admin', 'manager'), getUsers)
  .post(authorize('admin'), validate(createUserSchema), createUser);

router.get('/:id', authorize('admin', 'manager'), getUserById);
router.patch(
  '/:id/status',
  authorize('admin', 'manager'),
  validate(updateUserStatusSchema),
  updateUserStatus
);
router.patch('/:id/role', authorize('admin'), validate(updateUserRoleSchema), updateUserRole);

export default router;
