const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const profileController = require('../controllers/profile.controller');
const { updateProfileSchema } = require('../validations/profile.validation');

const router = express.Router();

router.use(authenticate);

router.get('/me', asyncHandler(profileController.getMyProfile));
router.patch('/me', validate(updateProfileSchema), asyncHandler(profileController.updateMyProfile));

module.exports = router;
