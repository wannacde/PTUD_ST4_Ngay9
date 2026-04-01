const Message = require('../schemas/message');
const mongoose = require('mongoose');

// Helper to get current user ID from request (adjust as needed)
function getCurrentUserId(req) {
  // Example: req.user._id (if using passport or JWT)
  // For demo, fallback to req.body.from or req.query.from
  return req.user?._id || req.body.from || req.query.from;
}

// GET /messages/:userID - Get all messages between current user and userID
exports.getMessagesWithUser = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const otherUserId = req.params.userID;
    if (!currentUserId || !otherUserId) return res.status(400).json({ error: 'Missing user ID' });
    const messages = await Message.find({
      $or: [
        { from: currentUserId, to: otherUserId },
        { from: otherUserId, to: currentUserId }
      ]
    }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /messages - Send a message (text or file)
exports.postMessage = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { to, messageContent } = req.body;
    if (!currentUserId || !to || !messageContent || !messageContent.type || !messageContent.text) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const message = new Message({
      from: currentUserId,
      to,
      messageContent
    });
    await message.save();
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /messages - Get last message of each conversation for current user
exports.getLastMessages = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    if (!currentUserId) return res.status(400).json({ error: 'Missing user ID' });
    // Aggregate to get last message per conversation
    const messages = await Message.aggregate([
      {
        $match: {
          $or: [
            { from: new mongoose.Types.ObjectId(currentUserId) },
            { to: new mongoose.Types.ObjectId(currentUserId) }
          ]
        }
      },
      {
        $addFields: {
          conversationWith: {
            $cond: [
              { $eq: ['$from', new mongoose.Types.ObjectId(currentUserId)] },
              '$to',
              '$from'
            ]
          }
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: '$conversationWith',
          lastMessage: { $first: '$$ROOT' }
        }
      },
      {
        $replaceRoot: { newRoot: '$lastMessage' }
      },
      {
        $sort: { createdAt: -1 }
      }
    ]);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
