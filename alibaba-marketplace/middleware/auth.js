import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import adapter from '../lib/adapter.js';

/**
 * Protect middleware — verifies JWT and attaches user to `req.user`.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Not authorized' });
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[auth] decoded token id=', decoded.id);
    let user = null;
    try {
      user = await User.findById(decoded.id).select('-password');
    } catch (e) {
      user = null;
    }
    if (!user) {
      // fallback to file adapter
      const u = await adapter.findUserById(decoded.id);
      console.log('[auth] adapter findUserById ->', !!u);
      if (u) {
        // remove password before attaching
        const { password, ...rest } = u;
        req.user = rest;
        return next();
      }
      return res.status(401).json({ error: 'Token invalid' });
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token invalid' });
  }
};

export const restrictTo = (...roles) => {
  return (req, res, next) => {
    /**
     * Role-based access middleware.
     * Ensures `req.user.role` is included in allowed roles.
     */
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Not allowed' });
    }
    next();
  };
};