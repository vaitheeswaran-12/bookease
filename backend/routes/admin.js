const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');

// GET /admin/bookings - Admin sees ALL, Provider sees ONLY their own
router.get('/bookings', verifyToken, requireRole('admin', 'provider'), async (req, res) => {
  try {
    let query = `
      SELECT a.*, 
        u.name as user_name, u.email as user_email,
        p.service_name, pu.name as provider_name,
        s.slot_date, s.start_time, s.end_time
      FROM appointments a
      JOIN users u ON a.user_id = u.id
      JOIN providers p ON a.provider_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN appointment_slots s ON a.slot_id = s.id
    `;
    let params = [];

    if (req.user.role === 'provider') {
      const pResult = await pool.query('SELECT id FROM providers WHERE user_id = $1', [req.user.id]);
      if (pResult.rows.length === 0) return res.status(404).json({ success: false, message: 'Provider not found.' });
      query += ' WHERE a.provider_id = $1';
      params = [pResult.rows[0].id];
    }

    query += ' ORDER BY s.slot_date DESC';
    const result = await pool.query(query, params);
    res.json({ success: true, total: result.rows.length, bookings: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// GET /admin/dashboard
router.get('/dashboard', verifyToken, requireRole('admin', 'provider'), async (req, res) => {
  try {
    let provider_id_filter = '';
    let params = [];

    if (req.user.role === 'provider') {
      const pResult = await pool.query('SELECT id FROM providers WHERE user_id = $1', [req.user.id]);
      if (pResult.rows.length === 0) return res.status(404).json({ success: false, message: 'Provider not found.' });
      provider_id_filter = 'AND a.provider_id = $1';
      params = [pResult.rows[0].id];
    }

    const stats = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE a.status = 'pending') as pending_count,
        COUNT(*) FILTER (WHERE a.status = 'confirmed') as confirmed_count,
        COUNT(*) FILTER (WHERE a.status = 'completed') as completed_count,
        COUNT(*) FILTER (WHERE a.status = 'cancelled') as cancelled_count,
        COUNT(*) FILTER (WHERE DATE(s.slot_date) = CURRENT_DATE) as todays_appointments,
        COUNT(*) FILTER (WHERE s.slot_date > CURRENT_DATE) as upcoming_appointments
      FROM appointments a
      JOIN appointment_slots s ON a.slot_id = s.id
      WHERE 1=1 ${provider_id_filter}
    `, params);

    const waitlistCount = await pool.query(
      `SELECT COUNT(*) FROM waitlist WHERE status = 'waiting' ${params.length ? 'AND provider_id = $1' : ''}`,
      params
    );

    res.json({
      success: true,
      dashboard: { ...stats.rows[0], waitlist_count: waitlistCount.rows[0].count }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// GET /admin/users - Admin sees all users
router.get('/users', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.role, u.created_at,
        p.service_name, p.avg_appointment_minutes
      FROM users u
      LEFT JOIN providers p ON p.user_id = u.id
      ORDER BY u.created_at DESC
    `);
    res.json({ success: true, users: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// PUT /admin/appointments/:id/status
router.put('/appointments/:id/status', verifyToken, requireRole('admin'), async (req, res) => {
  const { status, note } = req.body;
  const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!validStatuses.includes(status))
    return res.status(400).json({ success: false, message: 'Invalid status.' });

  try {
    const result = await pool.query(
      'UPDATE appointments SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    await pool.query(
      'INSERT INTO appointment_timeline (appointment_id, status, changed_by, note) VALUES ($1, $2, $3, $4)',
      [req.params.id, status, req.user.id, note || `Status updated to ${status} by admin`]
    );
    res.json({ success: true, message: `Appointment marked as ${status}`, appointment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

module.exports = router;