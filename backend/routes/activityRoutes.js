import express from 'express';
import {
  createActivity,
  deleteActivity,
  getActivities,
  getActivityById,
} from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createActivitySchema } from '../validators/activityValidator.js';

const router = express.Router();

router.use(protect);

router.route('/').post(validate(createActivitySchema), createActivity).get(getActivities);
router.route('/:id').get(getActivityById).delete(deleteActivity);

export default router;
