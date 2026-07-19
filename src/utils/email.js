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

module.exports = { sendOtpEmail };
