import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { getMessages, sendMessage, getGroupMessages, addReaction } from '../controllers/messageController.js';

const router = express.Router();

router.use(authenticate);

router.get('/group', getGroupMessages);
router.get('/:otherUserId', getMessages);
router.post('/', sendMessage);
router.post('/reaction', addReaction);

export default router;

