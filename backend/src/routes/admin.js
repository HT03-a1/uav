import express from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import {
  getAdmin,
  getPendingTeams,
  approveTeam,
  rejectTeam,
  getAllTeams,
  createTeam,
  resetTeamPassword
} from '../controllers/adminController.js';

const router = express.Router();

// Route lấy admin (không cần admin role, chỉ cần authenticate)
router.get('/admin-info', authenticate, getAdmin);

// Tất cả routes còn lại đều cần authenticate và requireAdmin
router.use(authenticate);
router.use(requireAdmin);

router.get('/pending-teams', getPendingTeams);
router.post('/approve-team/:pendingId', approveTeam);
router.post('/reject-team/:pendingId', rejectTeam);
router.get('/teams', getAllTeams);
router.post('/create-team', createTeam);
router.post('/reset-password/:teamId', resetTeamPassword);

export default router;

