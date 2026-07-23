const { sendContactEmail } = require('../utils/email');

const submitContactForm = async ({ name, email, message }) => {
  const recipientEmail = await sendContactEmail({ name, email, message });

  return {
    recipientEmail,
  };
};

module.exports = { submitContactForm };
