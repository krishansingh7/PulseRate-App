const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false, // true for port 465, false for 587
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Send OTP verification email for registration
 * @param {string} to - Recipient email
 * @param {string} name - User's name
 * @param {string} otp - 6-digit OTP code
 */
const sendOtpEmail = async (to, name, otp) => {
  const transporter = createTransporter();

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #6366f1 0%, #818cf8 100%); padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">📡 PulseAlert</h1>
        <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px;">Verify your email address</p>
      </div>
      <div style="background: #f9f9f9; padding: 36px; border: 1px solid #e5e7eb; border-top: none;">
        <p style="font-size: 16px; color: #374151;">Hi <strong>${name}</strong>,</p>
        <p style="font-size: 16px; color: #374151;">
          Use the verification code below to complete your registration:
        </p>
        <div style="background: white; border: 2px solid #6366f1; border-radius: 12px; padding: 24px; margin: 28px 0; text-align: center;">
          <span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #6366f1; font-family: monospace;">${otp}</span>
        </div>
        <p style="font-size: 14px; color: #6b7280;">This code will expire in <strong>10 minutes</strong>.</p>
        <p style="font-size: 14px; color: #6b7280;">If you didn't request this, you can safely ignore this email.</p>
      </div>
      <div style="padding: 16px; text-align: center; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px; background: #f3f4f6;">
        <p style="font-size: 12px; color: #9ca3af; margin: 0;">— PulseAlert Monitoring</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"PulseAlert" <${process.env.EMAIL_USER}>`,
      to,
      subject: `🔐 Your PulseAlert verification code: ${otp}`,
      html,
    });
    console.log(`📧 OTP sent to ${to}`);
  } catch (err) {
    console.error(`❌ Failed to send OTP email: ${err.message}`);
    throw new Error('Failed to send verification email. Please try again.');
  }
};

/**
 * Send a "Monitor is DOWN" alert
 * @param {Object} user - { name, email, notifyEmail }
 * @param {Object} monitor - { name, url, status }
 * @param {string} cause - Error cause
 */
const sendDownAlert = async (user, monitor, cause = 'Unknown') => {
  const to = monitor.notifyEmail || user.notifyEmail || user.email;
  const transporter = createTransporter();

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #DC2626; padding: 20px; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🔴 Monitor Down Alert</h1>
      </div>
      <div style="background: #f9f9f9; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
        <p style="font-size: 16px; color: #374151;">Hi <strong>${user.name}</strong>,</p>
        <p style="font-size: 16px; color: #374151;">
          Your monitor <strong>${monitor.name}</strong> is currently <span style="color: #DC2626; font-weight: bold;">DOWN</span>.
        </p>
        <div style="background: white; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>URL:</strong> ${monitor.url}</p>
          <p style="margin: 8px 0 0; color: #6b7280; font-size: 14px;"><strong>Cause:</strong> ${cause}</p>
          <p style="margin: 8px 0 0; color: #6b7280; font-size: 14px;"><strong>Time:</strong> ${new Date().toUTCString()}</p>
        </div>
        <p style="font-size: 14px; color: #6b7280;">We'll notify you when it's back up. You can also check your PulseAlert dashboard for more details.</p>
        <p style="font-size: 12px; color: #9ca3af; margin-top: 30px;">— PulseAlert Monitoring</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"PulseAlert" <${process.env.EMAIL_USER}>`,
      to,
      subject: `🔴 ALERT: ${monitor.name} is DOWN`,
      html,
    });
    console.log(`📧 Down alert sent to ${to} for monitor: ${monitor.name}`);
  } catch (err) {
    console.error(`❌ Failed to send down alert: ${err.message}`);
  }
};

/**
 * Send a "Monitor is BACK UP" alert
 * @param {Object} user - { name, email, notifyEmail }
 * @param {Object} monitor - { name, url }
 * @param {number} downDuration - duration in seconds
 */
const sendUpAlert = async (user, monitor, downDuration = null) => {
  const to = monitor.notifyEmail || user.notifyEmail || user.email;
  const transporter = createTransporter();

  const durationText = downDuration
    ? downDuration < 60
      ? `${downDuration} seconds`
      : `${Math.round(downDuration / 60)} minutes`
    : 'an unknown duration';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #16A34A; padding: 20px; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">🟢 Monitor Recovered</h1>
      </div>
      <div style="background: #f9f9f9; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
        <p style="font-size: 16px; color: #374151;">Hi <strong>${user.name}</strong>,</p>
        <p style="font-size: 16px; color: #374151;">
          Your monitor <strong>${monitor.name}</strong> is back <span style="color: #16A34A; font-weight: bold;">UP</span>!
        </p>
        <div style="background: white; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>URL:</strong> ${monitor.url}</p>
          <p style="margin: 8px 0 0; color: #6b7280; font-size: 14px;"><strong>Was down for:</strong> ${durationText}</p>
          <p style="margin: 8px 0 0; color: #6b7280; font-size: 14px;"><strong>Recovered at:</strong> ${new Date().toUTCString()}</p>
        </div>
        <p style="font-size: 12px; color: #9ca3af; margin-top: 30px;">— PulseAlert Monitoring</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"PulseAlert" <${process.env.EMAIL_USER}>`,
      to,
      subject: `🟢 RECOVERED: ${monitor.name} is back UP`,
      html,
    });
    console.log(`📧 Up alert sent to ${to} for monitor: ${monitor.name}`);
  } catch (err) {
    console.error(`❌ Failed to send up alert: ${err.message}`);
  }
};

module.exports = { sendOtpEmail, sendDownAlert, sendUpAlert };
