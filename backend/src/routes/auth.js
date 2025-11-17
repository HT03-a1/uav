import express from 'express';
import { registerTeam, login, getMe } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/register-team', registerTeam);
router.post('/login', login);
router.get('/me', authenticate, getMe);

export default router;

