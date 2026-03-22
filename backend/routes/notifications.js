const { Router } = require('express');
const router = Router();
const { pool } = require('../config/db');
const { verifyToken } = require('../middleware/auth');
require('dotenv').config();

const sendEmail = async (to, subject, body) => {
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: { name: 'BookEase', email: 'bookappointmentsystem@gmail.com' },
        to: [{ email: to }],
        subject: subject,
        htmlContent: `
          <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;background:#0f172a;color:#fff;border-radius:16px;overflow:hidden">
            <div style="background:linear-gradient(135deg,#e879a0,#9b59f5);padding:24px;text-align:center">
              <h1 style="margin:0;font-size:24px">⚕ BookEase</h1>
              <p style="margin:4px 0 0;opacity:0.85;font-size:14px">Smart Appointment System</p>
            </div>
            <div style="padding:28px">
              <p style="white-space:pre-line;line-height:1.7;color:#e2e8f0">${body}</p>
              <div style="margin-top:24px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.1);font-size:12px;color:rgba(255,255,255,0.4);text-align:center">
                BookEase · NJ T27 · IBM NM Hackathon 2025-26
              </div>
            </div>
          </div>
        `
      })
    });
    if (response.ok) {
      console.log(`📧 Email sent to ${to}`);
      return true;
    } else {
      const err = await response.json();
      console.error('❌ Brevo error:', err);
      return false;
    }
  } catch (err) {
    console.error('❌ Email error:', err.message);
    return false;
  }
};

const triggerNotification = async (appointment_id, status) => {
  try {
    const result = await pool.query(`
      SELECT a.*, u.email, u.name as user_name,
        p.service_name, pu.name as provider_name,
        s.slot_date, s.start_time
      FROM appointments a
      JOIN users u ON a.user_id = u.id
      JOIN providers p ON a.provider_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN appointment_slots s ON a.slot_id = s.id
      WHERE a.id = $1
    `, [appointment_id]);

    if (result.rows.length === 0) return;
    const a = result.rows[0];
    const date = new Date(a.slot_date).toDateString();

    const templates = {
      pending: {
        subject: `📅 Appointment Received - ${a.service_name}`,
        body: `Dear ${a.user_name},\n\nYour appointment has been received!\n\n🏥 Service: ${a.service_name}\n👨‍⚕️ Provider: Dr. ${a.provider_name}\n📅 Date: ${date}\n⏰ Time: ${a.start_time}\n\n⚠️ Please confirm within 2 hours to avoid auto-cancellation.\n\nThank you for choosing BookEase!`
      },
      confirmed: {
        subject: `✅ Appointment Confirmed - ${a.service_name}`,
        body: `Dear ${a.user_name},\n\nYour appointment is CONFIRMED! ✅\n\n🏥 Service: ${a.service_name}\n👨‍⚕️ Provider: Dr. ${a.provider_name}\n📅 Date: ${date}\n⏰ Time: ${a.start_time}\n\nPlease arrive 10 minutes early.\n\nThank you for choosing BookEase!`
      },
      cancelled: {
        subject: `❌ Appointment Cancelled - ${a.service_name}`,
        body: `Dear ${a.user_name},\n\nYour appointment has been cancelled.\n\n🏥 Service: ${a.service_name}\n📅 Date: ${date}\n\nYou can book a new appointment anytime on BookEase.\n\nThank you!`
      },
      completed: {
        subject: `🎉 Appointment Completed - ${a.service_name}`,
        body: `Dear ${a.user_name},\n\nYour appointment is now complete! 🎉\n\n🏥 Service: ${a.service_name}\n👨‍⚕️ Provider: Dr. ${a.provider_name}\n\nThank you for choosing BookEase. See you again!`
      },
    };

    const t = templates[status];
    if (t) await sendEmail(a.email, t.subject, t.body);
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};

router.post('/send', verifyToken, async (req, res) => {
  const { appointment_id } = req.body;
  try {
    const result = await pool.query('SELECT * FROM appointments WHERE id = $1', [appointment_id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Not found' });
    await triggerNotification(appointment_id, result.rows[0].status);
    res.json({ success: true, message: 'Email sent!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = { router, triggerNotification };