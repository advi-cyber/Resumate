const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return null;
};

const signAccessToken = (userId) =>
  jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    issuer: 'resumate-api',
    audience: 'resumate-client',
  });

const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please sign in to continue.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret, {
      issuer: 'resumate-api',
      audience: 'resumate-client',
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }
    throw new ApiError(401, 'Invalid authentication token. Please sign in again.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'Account associated with this token no longer exists.');
  }

  req.user = user;
  req.userId = user._id;
  next();
});

module.exports = { protect, signAccessToken, extractToken };
