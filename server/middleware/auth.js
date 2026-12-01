const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-dev';

// Extract token from Authorization header OR ?token= query param
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  if (req.query.token) return req.query.token;
  return null;
};

// Decode + verify token; returns decoded payload or sends error response
const verifyToken = (token, res) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // Support both `userId` (production tokens) and `id` (legacy/test tokens)
    decoded.userId = decoded.userId || decoded.id;
    return decoded;
  } catch (err) {
    const msg = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    res.status(401).json({ success: false, message: msg });
    return null;
  }
};

// Base auth — verifies token and fetches full user from DB
const authMiddleware = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ success: false, message: 'No token provided' });

  const decoded = verifyToken(token, res);
  if (!decoded) return;

  try {
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) return res.status(401).json({ success: false, message: 'User not found' });
    req.userId = decoded.userId;
    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Authentication failed' });
  }
};

// Admin only
const adminMiddleware = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ success: false, message: 'No token provided' });

  const decoded = verifyToken(token, res);
  if (!decoded) return;

  req.userId = decoded.userId;

  // Fast-path: trust token role for admins (avoids extra DB query)
  if (decoded.role === 'admin') {
    req.user = decoded;
    return next();
  }

  try {
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) return res.status(403).json({ success: false, message: 'User not found' });
    if (user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin access required' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Authentication failed' });
  }
};

// DeptHead or Admin
const deptHeadMiddleware = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ success: false, message: 'No token provided' });

  const decoded = verifyToken(token, res);
  if (!decoded) return;

  req.userId = decoded.userId;

  if (decoded.role === 'admin' || decoded.role === 'depthead') {
    req.user = decoded;
    return next();
  }

  try {
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) return res.status(403).json({ success: false, message: 'User not found' });
    if (user.role !== 'admin' && user.role !== 'depthead') {
      return res.status(403).json({ success: false, message: 'Department head access required' });
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Authentication failed' });
  }
};

module.exports = { authMiddleware, adminMiddleware, deptHeadMiddleware };
