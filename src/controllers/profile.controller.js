const profileService = require('../services/profile.service');

const getMyProfile = async (req, res) => {
  const profile = await profileService.getProfile(req.user.id);

  res.status(200).json({
    success: true,
    data: profile,
  });
};

const updateMyProfile = async (req, res) => {
  const profile = await profileService.updateProfile(req.user.id, req.body);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: profile,
  });
};

module.exports = {
  getMyProfile,
  updateMyProfile,
};
