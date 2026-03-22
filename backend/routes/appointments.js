const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');
const { triggerNotification } = require('./notifications');

const addTimeline = async (appointment_id, status, changed_by, note = '') => {
  await pool.query(
    'INSERT INTO appointment_timeline (appointment_id, status, changed_by, note) VALUES ($1, $2, $3, $4)',
    [appointment_id, status, changed_by, note]
  );
};

// Promote next person from waitlist when a slot opens
const promoteWaitlist = async (slot_id) => {
  const next = await pool.query(
    "SELECT w.*, u.email, u.name FROM waitlist w JOIN users u ON w.user_id = u.id WHERE w.slot_id = $1 AND w.status = 'waiting' ORDER BY w.position ASC LIMIT 1",
    [slot_id]
  );
  if (next.rows.length > 0) {
    const w = next.rows[0];
    // Mark promoted in waitlist
    await pool.query("UPDATE waitlist SET status = 'promoted' WHERE id = $1", [w.id]);

    // Auto-create appointment for promoted person
    const slot = await pool.query('SELECT * FROM appointment_slots WHERE id = $1', [slot_id]);
    if (slot.rows.length > 0) {
      const s = slot.rows[0];
      const confirmBy = new Date();
      confirmBy.setHours(confirmBy.getHours() + 2);
      const newAppt = await pool.query(
        'INSERT INTO appointments (user_id, provider_id, slot_id, notes, confirm_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [w.user_id, s.provider_id, slot_id, 'Promoted from waitlist', confirmBy]
      );
      await addTimeline(newAppt.rows[0].id, 'pending', w.user_id, '⏩ Promoted from waitlist - slot opened');
      await triggerNotification(newAppt.rows[0].id, 'pending');
    }
    return true;
  }
  return false;
};

// POST /appointments - User books appointment
router.post('/', verifyToken, [
  body('slot_id').isInt().withMessage('Valid slot ID required'),
  body('notes').optional().isString()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { slot_id, notes } = req.body;
  const user_id = req.user.id;

  try {
    const slotResult = await pool.query(
      'SELECT * FROM appointment_slots WHERE id = $1 AND is_available = TRUE', [slot_id]
    );
    if (slotResult.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Slot not found or unavailable.' });

    const slot = slotResult.rows[0];

    // Check already booked
    const alreadyBooked = await pool.query(
      "SELECT id FROM appointments WHERE user_id = $1 AND slot_id = $2 AND status NOT IN ('cancelled')",
      [user_id, slot_id]
    );
    if (alreadyBooked.rows.length > 0)
      return res.status(409).json({ success: false, message: '⚠️ You already have a booking for this slot.' });

    // Check already on waitlist
    const alreadyWaiting = await pool.query(
      "SELECT id FROM waitlist WHERE user_id = $1 AND slot_id = $2 AND status = 'waiting'",
      [user_id, slot_id]
    );
    if (alreadyWaiting.rows.length > 0)
      return res.status(409).json({ success: false, message: '⚠️ You are already on the waitlist for this slot.' });

    const bookedCount = await pool.query(
      "SELECT COUNT(*) FROM appointments WHERE slot_id = $1 AND status NOT IN ('cancelled')", [slot_id]
    );
    const count = parseInt(bookedCount.rows[0].count);

    // FULL → add to waitlist
    if (count >= slot.max_capacity) {
      const waitPosition = await pool.query(
        "SELECT COUNT(*) FROM waitlist WHERE slot_id = $1 AND status = 'waiting'", [slot_id]
      );
      const position = parseInt(waitPosition.rows[0].count) + 1;
      await pool.query(
        'INSERT INTO waitlist (user_id, slot_id, provider_id, position) VALUES ($1, $2, $3, $4)',
        [user_id, slot_id, slot.provider_id, position]
      );
      return res.status(200).json({
        success: true,
        message: `Slot is full. You've been added to waitlist at position #${position}. We'll notify you when a spot opens!`,
        waitlist_position: position,
        is_waitlist: true
      });
    }

    // Book normally
    const confirmBy = new Date();
    confirmBy.setHours(confirmBy.getHours() + parseInt(process.env.AUTO_CANCEL_HOURS || 2));

    const result = await pool.query(
      'INSERT INTO appointments (user_id, provider_id, slot_id, notes, confirm_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [user_id, slot.provider_id, slot_id, notes, confirmBy]
    );

    const appointment = result.rows[0];

    // Queue position info
    const queuePos = count + 1;
    const avgMins = slot.avg_appointment_minutes || 30;
    const estimatedWait = queuePos * avgMins;

    await addTimeline(appointment.id, 'pending', user_id, `Booked - Queue position #${queuePos}`);
    await triggerNotification(appointment.id, 'pending');

    res.status(201).json({
      success: true,
      message: `Appointment booked! You are #${queuePos} in queue (~${estimatedWait} min wait)`,
      appointment,
      queue_position: queuePos,
      estimated_wait_minutes: estimatedWait,
      confirm_before: confirmBy
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// GET /appointments - User views own appointments
router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT a.*,
        s.slot_date, s.start_time, s.end_time, s.max_capacity, s.avg_appointment_minutes,
        p.service_name,
        u.name as provider_name
      FROM appointments a
      JOIN appointment_slots s ON a.slot_id = s.id
      JOIN providers p ON a.provider_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE a.user_id = $1
      ORDER BY s.slot_date DESC, a.created_at DESC
    `, [req.user.id]);
    res.json({ success: true, appointments: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// GET /appointments/:id/timeline
router.get('/:id/timeline', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, u.name as changed_by_name
      FROM appointment_timeline t
      LEFT JOIN users u ON t.changed_by = u.id
      WHERE t.appointment_id = $1
      ORDER BY t.changed_at ASC
    `, [req.params.id]);
    res.json({ success: true, timeline: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// PUT /appointments/:id - User reschedules
router.put('/:id', verifyToken, [
  body('slot_id').isInt().withMessage('Valid new slot ID required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { slot_id, notes } = req.body;
  try {
    const apptResult = await pool.query(
      'SELECT * FROM appointments WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]
    );
    if (apptResult.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Appointment not found.' });

    const appt = apptResult.rows[0];
    if (['completed', 'cancelled'].includes(appt.status))
      return res.status(400).json({ success: false, message: 'Cannot reschedule completed/cancelled appointments.' });

    const slotResult = await pool.query(
      'SELECT * FROM appointment_slots WHERE id = $1 AND is_available = TRUE', [slot_id]
    );
    if (slotResult.rows.length === 0)
      return res.status(404).json({ success: false, message: 'New slot not available.' });

    const oldSlotId = appt.slot_id;
    const result = await pool.query(
      'UPDATE appointments SET slot_id = $1, notes = $2, status = $3, updated_at = NOW() WHERE id = $4 RETURNING *',
      [slot_id, notes || appt.notes, 'pending', req.params.id]
    );

    await addTimeline(req.params.id, 'rescheduled', req.user.id, `Rescheduled from slot #${oldSlotId} to #${slot_id}`);
    
    // Old slot freed → promote waitlist
    await promoteWaitlist(oldSlotId);

    res.json({ success: true, message: '🔄 Appointment rescheduled!', appointment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// DELETE /appointments/:id - User cancels
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const apptResult = await pool.query(
      'SELECT * FROM appointments WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]
    );
    if (apptResult.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Appointment not found.' });

    const appt = apptResult.rows[0];
    if (['completed', 'cancelled'].includes(appt.status))
      return res.status(400).json({ success: false, message: 'Already cancelled or completed.' });

    await pool.query(
      "UPDATE appointments SET status = 'cancelled', updated_at = NOW() WHERE id = $1", [req.params.id]
    );
    await addTimeline(req.params.id, 'cancelled', req.user.id, 'Cancelled by user');
    await triggerNotification(req.params.id, 'cancelled');

    // Freed slot → promote next waitlisted person
    const promoted = await promoteWaitlist(appt.slot_id);

    res.json({
      success: true,
      message: 'Appointment cancelled.',
      waitlist_promoted: promoted,
      info: promoted ? '⏩ Next person on waitlist has been notified!' : null
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// PUT /appointments/:id/confirm - PROVIDER confirms (NOT user)
router.put('/:id/confirm', verifyToken, requireRole('provider', 'admin'), async (req, res) => {
  try {
    // Get appointment
    const apptCheck = await pool.query('SELECT * FROM appointments WHERE id = $1', [req.params.id]);
    if (apptCheck.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Appointment not found.' });

    if (apptCheck.rows[0].status !== 'pending')
      return res.status(400).json({ success: false, message: `Cannot confirm - status is already "${apptCheck.rows[0].status}".` });

    // If provider role, verify it's their appointment
    if (req.user.role === 'provider') {
      const prov = await pool.query('SELECT id FROM providers WHERE user_id = $1', [req.user.id]);
      if (prov.rows.length === 0)
        return res.status(403).json({ success: false, message: 'Provider profile not found.' });
      if (apptCheck.rows[0].provider_id !== prov.rows[0].id)
        return res.status(403).json({ success: false, message: 'Not authorized to confirm this appointment.' });
    }

    const result = await pool.query(
      "UPDATE appointments SET status = 'confirmed', updated_at = NOW() WHERE id = $1 RETURNING *",
      [req.params.id]
    );

    await addTimeline(req.params.id, 'confirmed', req.user.id, 'Confirmed by provider');
    await triggerNotification(req.params.id, 'confirmed');

    res.json({ success: true, message: '✅ Appointment confirmed! Email sent to client.', appointment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// PUT /appointments/:id/complete - PROVIDER marks complete → promotes next
router.put('/:id/complete', verifyToken, requireRole('provider', 'admin'), async (req, res) => {
  try {
    const apptCheck = await pool.query('SELECT * FROM appointments WHERE id = $1', [req.params.id]);
    if (apptCheck.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Appointment not found.' });

    if (apptCheck.rows[0].status !== 'confirmed')
      return res.status(400).json({ success: false, message: `Cannot complete - status is "${apptCheck.rows[0].status}". Confirm first.` });

    const result = await pool.query(
      "UPDATE appointments SET status = 'completed', updated_at = NOW() WHERE id = $1 RETURNING *",
      [req.params.id]
    );

    await addTimeline(req.params.id, 'completed', req.user.id, 'Marked complete by provider');
    await triggerNotification(req.params.id, 'completed');

    // Promote next waitlisted person automatically
    const promoted = await promoteWaitlist(result.rows[0].slot_id);

    res.json({
      success: true,
      message: '🎉 Appointment completed!',
      waitlist_promoted: promoted,
      info: promoted ? '⏩ Next person from waitlist has been notified and booked!' : 'No one on waitlist.',
      appointment: result.rows[0]
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// PUT /appointments/:id/provider-cancel - PROVIDER cancels → promotes next
router.put('/:id/provider-cancel', verifyToken, requireRole('provider', 'admin'), async (req, res) => {
  try {
    const apptCheck = await pool.query('SELECT * FROM appointments WHERE id = $1', [req.params.id]);
    if (apptCheck.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Appointment not found.' });

    if (['completed', 'cancelled'].includes(apptCheck.rows[0].status))
      return res.status(400).json({ success: false, message: 'Already completed or cancelled.' });

    const result = await pool.query(
      "UPDATE appointments SET status = 'cancelled', updated_at = NOW() WHERE id = $1 RETURNING *",
      [req.params.id]
    );

    await addTimeline(req.params.id, 'cancelled', req.user.id, 'Cancelled by provider');
    await triggerNotification(req.params.id, 'cancelled');

    // Freed slot → promote next
    const promoted = await promoteWaitlist(result.rows[0].slot_id);

    res.json({
      success: true,
      message: 'Appointment cancelled.',
      waitlist_promoted: promoted,
      info: promoted ? '⏩ Next person on waitlist promoted and notified!' : null
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

module.exports = router;