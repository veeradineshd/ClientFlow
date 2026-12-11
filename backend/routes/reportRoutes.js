import express from 'express';
import {
  getEmployeesReport,
  getLeadsReport,
  getSalesReport,
} from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/sales', getSalesReport);
router.get('/leads', getLeadsReport);
router.get('/employees', getEmployeesReport);

export default router;
