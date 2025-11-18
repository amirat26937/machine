import express from 'express';
import jwt from 'jsonwebtoken';
import adapter from '../lib/adapter.js';

const router = express.Router();

// Register (file-backed or mongoose depending on env)
router.post('/register', async (req, res) => {
  try {
    const { email, password, role, companyName } = req.body;
    const user = await adapter.createUser({ email, password, role, companyName });
    const token = jwt.sign({ id: user.id || user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, user: { id: user.id || user._id, email, role: user.role || role } });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await adapter.findUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const match = await (await import('bcrypt')).compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id || user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user._id || user.id, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;