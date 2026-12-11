import express from 'express';
import {
  convertLead,
  createLead,
  deleteLead,
  getLeadById,
  getLeads,
  updateLead,
  updateLeadStatus,
} from '../controllers/leadController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createLeadSchema,
  updateLeadSchema,
  updateLeadStatusSchema,
} from '../validators/leadValidator.js';

const router = express.Router();

router.use(protect);

router.route('/').post(validate(createLeadSchema), createLead).get(getLeads);
router
  .route('/:id')
  .get(getLeadById)
  .put(validate(updateLeadSchema), updateLead)
  .delete(deleteLead);
router.patch('/:id/status', validate(updateLeadStatusSchema), updateLeadStatus);
router.post('/:id/convert', convertLead);

export default router;
