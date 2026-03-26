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

module.exports = { sendDownAlert, sendUpAlert };
