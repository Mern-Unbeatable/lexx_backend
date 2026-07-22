const { sendContactEmail } = require('../utils/email');

const submitContactForm = async ({ name, email, message }) => {
  await sendContactEmail({ name, email, message });
};

module.exports = { submitContactForm };
