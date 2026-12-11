import express from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  updateTask,
  updateTaskStatus,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../validators/taskValidator.js';

const router = express.Router();

router.use(protect);

router.route('/').post(validate(createTaskSchema), createTask).get(getTasks);
router
  .route('/:id')
  .get(getTaskById)
  .put(validate(updateTaskSchema), updateTask)
  .delete(deleteTask);
router.patch('/:id/status', validate(updateTaskStatusSchema), updateTaskStatus);

export default router;
