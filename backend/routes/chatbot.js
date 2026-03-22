const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { verifyToken } = require('../middleware/auth');

// Store conversation state
const sessions = {};

const getSession = (userId) => {
  if (!sessions[userId]) {
    sessions[userId] = { step: 'start', data: {} };
  }
  return sessions[userId];
};

const resetSession = (userId) => {
  sessions[userId] = { step: 'start', data: {} };
};

// POST /chatbot
router.post('/', verifyToken, async (req, res) => {
  const { message } = req.body;
  const userId = req.user.id;
  const session = getSession(userId);
  const msg = message.toLowerCase().trim();

  try {
    // STEP 1: Start
    if (session.step === 'start') {
      if (msg.includes('book') || msg.includes('appointment') || 
          msg.includes('schedule') || msg.includes('pesuma') ||
          msg.includes('book pananum') || msg.includes('slot')) {
        session.step = 'show_slots';
        
        const slots = await pool.query(`
          SELECT s.id, s.slot_date, s.start_time, s.end_time,
            p.service_name, u.name as provider_name,
            (SELECT COUNT(*) FROM appointments a 
             WHERE a.slot_id = s.id AND a.status NOT IN ('cancelled')) as booked_count
          FROM appointment_slots s
          JOIN providers p ON s.provider_id = p.id
          JOIN users u ON p.user_id = u.id
          WHERE s.is_available = TRUE AND s.slot_date >= CURRENT_DATE
          ORDER BY s.slot_date, s.start_time
          LIMIT 5
        `);

        if (slots.rows.length === 0) {
          resetSession(userId);
          return res.json({
            success: true,
            reply: "Sorry, no available slots at the moment. Please try again later! 😊"
          });
        }

        session.data.slots = slots.rows;
        
        let slotList = "Here are the available slots:\n\n";
        slots.rows.forEach((slot, i) => {
          const date = new Date(slot.slot_date).toDateString();
          slotList += `${i + 1}. ${slot.service_name} - Dr. ${slot.provider_name}\n`;
          slotList += `   📅 ${date} | ⏰ ${slot.start_time} - ${slot.end_time}\n\n`;
        });
        slotList += "Reply with the slot number to book! (e.g., '1' or '2')";

        return res.json({ success: true, reply: slotList });
      }

      if (msg.includes('cancel')) {
        session.step = 'cancel';
        return res.json({
          success: true,
          reply: "Please enter your appointment ID to cancel. (e.g., '1')"
        });
      }

      if (msg.includes('my appointment') || msg.includes('status') || 
          msg.includes('my booking')) {
        const appts = await pool.query(`
          SELECT a.id, a.status, s.slot_date, s.start_time, p.service_name
          FROM appointments a
          JOIN appointment_slots s ON a.slot_id = s.id
          JOIN providers p ON a.provider_id = p.id
          WHERE a.user_id = $1 AND a.status NOT IN ('cancelled')
          ORDER BY s.slot_date DESC LIMIT 3
        `, [userId]);

        if (appts.rows.length === 0) {
          return res.json({
            success: true,
            reply: "You have no active appointments. Type 'book' to schedule one! 😊"
          });
        }

        let reply = "Your appointments:\n\n";
        appts.rows.forEach(a => {
          const date = new Date(a.slot_date).toDateString();
          reply += `📋 ID: ${a.id} | ${a.service_name}\n`;
          reply += `   📅 ${date} | ⏰ ${a.start_time}\n`;
          reply += `   Status: ${a.status.toUpperCase()}\n\n`;
        });

        return res.json({ success: true, reply });
      }

      return res.json({
        success: true,
        reply: `Hi ${req.user.email.split('@')[0]}! 👋 I'm your Appointment Assistant!\n\nI can help you:\n📅 'book' - Book an appointment\n📋 'my appointments' - View your bookings\n❌ 'cancel' - Cancel an appointment\n\nWhat would you like to do?`
      });
    }

    // STEP 2: Slot selection
    if (session.step === 'show_slots') {
      const slotIndex = parseInt(msg) - 1;
      
      if (isNaN(slotIndex) || slotIndex < 0 || 
          slotIndex >= session.data.slots.length) {
        return res.json({
          success: true,
          reply: `Please enter a valid slot number between 1 and ${session.data.slots.length}`
        });
      }

      const selectedSlot = session.data.slots[slotIndex];
      session.data.selectedSlot = selectedSlot;
      session.step = 'confirm_booking';

      const date = new Date(selectedSlot.slot_date).toDateString();
      return res.json({
        success: true,
        reply: `Great choice! 🎉\n\n📋 ${selectedSlot.service_name}\n👨‍⚕️ Dr. ${selectedSlot.provider_name}\n📅 ${date}\n⏰ ${selectedSlot.start_time} - ${selectedSlot.end_time}\n\nAny notes for the doctor? (or type 'skip' to continue)`
      });
    }

    // STEP 3: Notes + Confirm
    if (session.step === 'confirm_booking') {
      const notes = msg === 'skip' ? '' : message;
      const slot = session.data.selectedSlot;

      // Check capacity
      const bookedCount = await pool.query(
        "SELECT COUNT(*) FROM appointments WHERE slot_id = $1 AND status NOT IN ('cancelled')",
        [slot.id]
      );

      if (parseInt(bookedCount.rows[0].count) >= slot.max_capacity) {
        // Add to waitlist
        const position = await pool.query(
          "SELECT COUNT(*) FROM waitlist WHERE slot_id = $1 AND status = 'waiting'",
          [slot.id]
        );
        const pos = parseInt(position.rows[0].count) + 1;
        await pool.query(
          'INSERT INTO waitlist (user_id, slot_id, provider_id, position) VALUES ($1, $2, $3, $4)',
          [userId, slot.id, slot.provider_id, pos]
        );
        resetSession(userId);
        return res.json({
          success: true,
          reply: `Slot is full! You've been added to waitlist at position #${pos} 📋\nWe'll notify you when a slot opens!`
        });
      }

      // Book appointment
      const confirmBy = new Date();
      confirmBy.setHours(confirmBy.getHours() + 2);

      const appt = await pool.query(
        'INSERT INTO appointments (user_id, provider_id, slot_id, notes, confirm_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [userId, slot.provider_id, slot.id, notes, confirmBy]
      );

      await pool.query(
        'INSERT INTO appointment_timeline (appointment_id, status, changed_by, note) VALUES ($1, $2, $3, $4)',
        [appt.rows[0].id, 'pending', userId, 'Booked via chatbot']
      );

      resetSession(userId);
      return res.json({
        success: true,
        reply: `✅ Appointment Booked Successfully!\n\nAppointment ID: ${appt.rows[0].id}\nStatus: PENDING\n\n⚠️ Please confirm within 2 hours to avoid auto-cancellation!\n\nType 'my appointments' to view your bookings 😊`
      });
    }

    // STEP 4: Cancel flow
    if (session.step === 'cancel') {
      const apptId = parseInt(msg);
      if (isNaN(apptId)) {
        return res.json({
          success: true,
          reply: "Please enter a valid appointment ID number."
        });
      }

      const appt = await pool.query(
        'SELECT * FROM appointments WHERE id = $1 AND user_id = $2',
        [apptId, userId]
      );

      if (appt.rows.length === 0) {
        resetSession(userId);
        return res.json({
          success: true,
          reply: "Appointment not found. Please check your appointment ID."
        });
      }

      await pool.query(
        "UPDATE appointments SET status = 'cancelled', updated_at = NOW() WHERE id = $1",
        [apptId]
      );

      await pool.query(
        'INSERT INTO appointment_timeline (appointment_id, status, changed_by, note) VALUES ($1, $2, $3, $4)',
        [apptId, 'cancelled', userId, 'Cancelled via chatbot']
      );

      resetSession(userId);
      return res.json({
        success: true,
        reply: `❌ Appointment #${apptId} cancelled successfully!\n\nType 'book' to schedule a new appointment.`
      });
    }

  } catch (err) {
    resetSession(userId);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

module.exports = router;