import express from 'express';
import { protect } from '../middleware/AuthMiddleware.js'; 
import {
    getConversations,
    getMessagesWithUser,
    searchEmployeesForChat
} from '../controllers/ChatController.js';

const router = express.Router();

// All chat routes should be protected
router.use(protect);

// Route to get the list of all active conversations for the logged-in user
router.get('/conversations', getConversations);
router.get('/search', protect, searchEmployeesForChat);

// Route to get the message history with a specific user
router.get('/messages/:partnerId', getMessagesWithUser);



export default router;