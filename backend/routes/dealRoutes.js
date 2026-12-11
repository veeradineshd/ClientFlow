import express from 'express';
import {
  createDeal,
  deleteDeal,
  getDealById,
  getDeals,
  updateDeal,
  updateDealStage,
} from '../controllers/dealController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createDealSchema,
  updateDealSchema,
  updateDealStageSchema,
} from '../validators/dealValidator.js';

const router = express.Router();

router.use(protect);

router.route('/').post(validate(createDealSchema), createDeal).get(getDeals);
router
  .route('/:id')
  .get(getDealById)
  .put(validate(updateDealSchema), updateDeal)
  .delete(deleteDeal);
router.patch('/:id/stage', validate(updateDealStageSchema), updateDealStage);

export default router;
