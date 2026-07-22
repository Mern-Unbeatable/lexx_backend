const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const contactController = require('../controllers/contact.controller');
const { contactSchema } = require('../validations/contact.validation');

const router = express.Router();

router.post('/', validate(contactSchema), asyncHandler(contactController.submitContact));

module.exports = router;
