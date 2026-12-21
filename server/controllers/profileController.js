const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getProfile = asyncHandler(async (req, res) => {
  const [resumeCount, analysisCount] = await Promise.all([
    Resume.countDocuments({ userId: req.userId }),
    Analysis.countDocuments({ userId: req.userId }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
      stats: { resumeCount, analysisCount },
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, headline, location, targetRole } = req.body;

  const user = await User.findByIdAndUpdate(
    req.userId,
    { name, headline, location, targetRole },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: user.toJSON() },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Your current password is incorrect.');
  }

  const isSame = await bcrypt.compare(newPassword, user.passwordHash);
  if (isSame) {
    throw new ApiError(400, 'New password must be different from your current password.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

module.exports = { getProfile, updateProfile, changePassword };
