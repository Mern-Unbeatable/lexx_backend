const contactService = require('../services/contact.service');

const submitContact = async (req, res) => {
  await contactService.submitContactForm(req.body);

  res.status(200).json({
    success: true,
    message: 'Your message has been sent successfully.',
  });
};

module.exports = { submitContact };
