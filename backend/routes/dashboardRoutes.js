import express from 'express';
import {
  getCustomerAnalytics,
  getDashboardStats,
  getLeadAnalytics,
  getRevenueAnalytics,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/revenue', getRevenueAnalytics);
router.get('/leads', getLeadAnalytics);
router.get('/customers', getCustomerAnalytics);

export default router;
