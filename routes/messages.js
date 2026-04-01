const express = require('express');
const router = express.Router();
const messagesController = require('../controllers/messages');

// GET /messages/:userID - Get all messages between current user and userID
router.get('/:userID', messagesController.getMessagesWithUser);

// POST /messages - Send a message (text or file)
router.post('/', messagesController.postMessage);

// GET /messages - Get last message of each conversation for current user
router.get('/', messagesController.getLastMessages);

module.exports = router;
