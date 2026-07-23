const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = parseInt(process.env.SMTP_PORT, 10) || 587;

    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      pool: true,
      maxConnections: 2,
      maxMessages: 100,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return transporter;
};

const sendOtpEmail = async (email, code, type) => {
  const subject =
    type === 'REGISTRATION'
      ? 'Verify your Golf Links account'
      : 'Reset your Golf Links password';

  const text = `Your OTP code is: ${code}. It expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; color: #17211b;">
      <h2 style="color: #287052;">${subject}</h2>
      <p>Use the following one-time password to continue:</p>
      <p style="font-size: 30px; font-weight: bold; letter-spacing: 8px; margin: 24px 0;">
        ${code}
      </p>
      <p>This code expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes.</p>
      <p style="color: #66756d; font-size: 13px;">
        If you did not request this code, you can safely ignore this email.
      </p>
    </div>
  `;

  const mailTransporter = getTransporter();

  if (!mailTransporter) {
    console.log(`[DEV] OTP for ${email} (${type}): ${code}`);
    return;
  }

  await mailTransporter.sendMail({
    from: process.env.SMTP_FROM || `"Golf Links" <${process.env.SMTP_USER}>`,
    to: email,
    subject,
    text,
    html,
  });
};

const queueOtpEmail = (email, code, type) => {
  const retryDelays = [0, 2000, 5000];

  const attemptDelivery = async (attempt = 0) => {
    try {
      await sendOtpEmail(email, code, type);
    } catch (error) {
      const nextDelay = retryDelays[attempt + 1];

      if (nextDelay !== undefined) {
        console.error(
          `OTP email attempt ${attempt + 1} failed for ${email}; retrying in ${nextDelay}ms:`,
          error.message
        );
        setTimeout(() => attemptDelivery(attempt + 1), nextDelay);
        return;
      }

      console.error(`OTP email delivery failed for ${email} after all retries:`, error);
    }
  };

  setImmediate(() => attemptDelivery());
};

const CONTACT_ADMIN_EMAIL =
  process.env.CONTACT_ADMIN_EMAIL || 'Admin@golflinking.com';

const sendContactEmail = async ({ name, email, message }) => {
  const subject = `Golf Linking contact form — ${name}`;
  const text = [
    `Name: ${name}`,
    `Email: ${email}`,
    '',
    'Message:',
    message,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; color: #17211b;">
      <h2 style="color: #287052;">New contact form submission</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
      <p style="margin-top: 20px;"><strong>Message:</strong></p>
      <p style="white-space: pre-wrap; line-height: 1.5;">${message}</p>
    </div>
  `;

  const mailTransporter = getTransporter();
  const recipientEmail = CONTACT_ADMIN_EMAIL;

  console.log(`[CONTACT] Contact form email will be sent to: ${recipientEmail}`);

  if (!mailTransporter) {
    console.log('[DEV] Contact form submission:');
    console.log({ to: recipientEmail, name, email, message });
    return recipientEmail;
  }

  await mailTransporter.sendMail({
    from: process.env.SMTP_FROM || `"Golf Links" <${process.env.SMTP_USER}>`,
    to: recipientEmail,
    replyTo: email,
    subject,
    text,
    html,
  });

  return recipientEmail;
};

module.exports = { sendOtpEmail, queueOtpEmail, sendContactEmail };
