const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  tls: { rejectUnauthorized: false }
});

// Only verify SMTP connection in non-test environments to avoid open handles in Jest
if (process.env.NODE_ENV !== 'test') {
  transporter.verify(function (error) {
    if (error) {
      console.error('SMTP Connection Error:', error.message);
    } else {
      console.log('SMTP Server ready');
    }
  });
}

const sendVerificationEmail = async (email, otp, name) => {
  try {
    const mailOptions = {
      from: `"BISAG-N Portal" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Verify Your Email - OTP Required',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Verify Your Email</h1>
          </div>
          <div style="padding: 30px; background-color: #f9f9f9; border-radius: 0 0 10px 10px;">
            <p style="color: #333; font-size: 16px;">Hello <strong>${name}</strong>,</p>
            <p style="color: #333; font-size: 16px;">Your verification OTP is:</p>
            <div style="background: white; padding: 25px; border-radius: 8px; margin: 25px 0; text-align: center; border: 2px dashed #667eea;">
              <h2 style="color: #667eea; font-size: 36px; letter-spacing: 15px; margin: 0;">${otp}</h2>
            </div>
            <p style="color: #333; font-size: 16px;">This OTP will expire in <strong style="color: #e53e3e;">5 minutes</strong>.</p>
            <p style="color: #666; font-size: 14px;">If you didn't create an account, please ignore this email.</p>
          </div>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending verification email:', error.message);
    return { success: false, error: error.message };
  }
};

const sendPasswordResetEmail = async (email, otp, name) => {
  try {
    const mailOptions = {
      from: `"BISAG-N Portal" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Password Reset</h1>
          </div>
          <div style="padding: 30px; background-color: #f9f9f9;">
            <p>Hello <strong>${name}</strong>,</p>
            <p>Your password reset OTP:</p>
            <div style="background: white; padding: 25px; text-align: center; border: 2px dashed #f5576c; border-radius: 8px; margin: 20px 0;">
              <h2 style="color: #f5576c; font-size: 36px; letter-spacing: 15px; margin: 0;">${otp}</h2>
            </div>
            <p>This OTP expires in <strong>5 minutes</strong>.</p>
            <p style="color: #666; font-size: 14px;">If you didn't request this, please ignore this email.</p>
          </div>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending password reset email:', error.message);
    return { success: false, error: error.message };
  }
};

const sendRegistrationConfirmation = async (email, name) => {
  try {
    const mailOptions = {
      from: `"BISAG-N Portal" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Registration Complete - Application Submitted',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #48bb78 0%, #38a169 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Registration Complete!</h1>
          </div>
          <div style="padding: 30px; background-color: #f9f9f9;">
            <p>Dear <strong>${name}</strong>,</p>
            <p>Your application has been successfully submitted and is now under review.</p>
            <div style="background: #f0fff4; padding: 20px; border-radius: 8px; border-left: 4px solid #48bb78;">
              <h3 style="color: #22543d; margin-top: 0;">What Happens Next?</h3>
              <ul style="color: #2d3748;">
                <li>Your application will be reviewed by our admin team</li>
                <li>You will be notified about the status via email</li>
                <li>Keep your login credentials secure</li>
              </ul>
            </div>
          </div>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending registration confirmation:', error.message);
    return { success: false, error: error.message };
  }
};

const sendStatusUpdateEmail = async (email, name, status, notes = '') => {
  try {
    const statusColors = {
      approved: '#48bb78',
      rejected: '#f56565',
      shortlisted: '#4299e1',
      pending: '#ed8936'
    };
    const statusMessages = {
      approved: 'Congratulations! Your application has been approved.',
      rejected: 'We regret to inform you that your application has been rejected.',
      shortlisted: 'Great news! Your application has been shortlisted.',
      pending: 'Your application is still under review.'
    };
    const color = statusColors[status] || '#718096';
    const mailOptions = {
      from: `"BISAG-N Portal" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Application Status Update: ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: ${color}; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Application Status Update</h1>
          </div>
          <div style="padding: 30px; background-color: #f9f9f9;">
            <p>Dear <strong>${name}</strong>,</p>
            <p style="font-size: 18px; font-weight: bold; color: ${color};">${statusMessages[status]}</p>
            ${notes ? `<div style="background: #fffaf0; padding: 15px; border-radius: 8px; border-left: 4px solid #ed8936;"><strong>Admin Notes:</strong> ${notes}</div>` : ''}
            <p style="color: #4a5568;"><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
          </div>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending status update:', error.message);
    return { success: false, error: error.message };
  }
};

const sendForgotEmail = async (email, name, mobile) => {
  try {
    const [namePart, domain] = email.split('@');
    const maskedName = namePart.length > 2
      ? namePart.charAt(0) + '*'.repeat(namePart.length - 2) + namePart.charAt(namePart.length - 1)
      : '*'.repeat(namePart.length);
    const maskedEmail = `${maskedName}@${domain}`;

    const mailOptions = {
      from: `"BISAG-N Portal" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Your Registered Email Address - Account Recovery',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Account Email Recovery</h1>
          </div>
          <div style="padding: 30px; background-color: #f9f9f9;">
            <p>Hello <strong>${name}</strong>,</p>
            <p>Your registered email address is:</p>
            <div style="background: white; padding: 25px; text-align: center; border: 2px solid #4facfe; border-radius: 8px; margin: 20px 0;">
              <code style="font-size: 20px; font-weight: bold;">${email}</code>
            </div>
            <p style="color: #666; font-size: 14px;">If you didn't request this, please secure your account immediately.</p>
          </div>
        </div>
      `
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending forgot email:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendRegistrationConfirmation,
  sendStatusUpdateEmail,
  sendForgotEmail,
  transporter
};
