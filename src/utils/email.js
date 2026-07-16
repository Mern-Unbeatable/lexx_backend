const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: false,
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

  const mailTransporter = getTransporter();

  if (!mailTransporter) {
    console.log(`[DEV] OTP for ${email} (${type}): ${code}`);
    return;
  }

  await mailTransporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject,
    text,
  });
};

module.exports = { sendOtpEmail };
