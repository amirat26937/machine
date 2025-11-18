import express from 'express';
import { protect } from '../middleware/auth.js';
import adapter from '../lib/adapter.js';

const router = express.Router();

/**
 * Create or get a private thread between current user and `otherUserId`.
 * POST /api/chat/thread { otherUserId }
 */
router.post('/thread', protect, async (req, res) => {
  try {
    const otherUserId = req.body.otherUserId;
    if (!otherUserId) return res.status(400).json({ error: 'otherUserId required' });
    const thread = await adapter.findOrCreateThreadBetween(req.user._id || req.user.id, otherUserId);
    res.json(thread);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Send a message to a thread
 * POST /api/chat/send { threadId, text }
 */
router.post('/send', protect, async (req, res) => {
  try {
    const { threadId, text } = req.body;
    if (!threadId || !text) return res.status(400).json({ error: 'threadId and text required' });
    const msg = await adapter.addMessage(threadId, req.user._id || req.user.id, text);
    res.json(msg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get messages for a thread
 * GET /api/chat/messages/:threadId
 */
router.get('/messages/:threadId', protect, async (req, res) => {
  try {
    const msgs = await adapter.getThreadMessages(req.params.threadId);
    res.json(msgs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get threads for current user
 * GET /api/chat/threads
 */
router.get('/threads', protect, async (req, res) => {
  try {
    const threads = await adapter.getUserThreads(req.user._id || req.user.id);
    res.json(threads);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
