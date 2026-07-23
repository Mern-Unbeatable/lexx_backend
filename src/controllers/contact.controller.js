const contactService = require('../services/contact.service');

const submitContact = async (req, res) => {
  const result = await contactService.submitContactForm(req.body);

  res.status(200).json({
    success: true,
    message: 'Your message has been sent successfully.',
    data: result,
  });
};

module.exports = { submitContact };
