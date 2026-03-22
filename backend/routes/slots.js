const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');

// GET /slots - View all available slots (public)
router.get('/', async (req, res) => {
  try {
    const { provider_id, date } = req.query;
    
    let query = `
      SELECT s.*, p.service_name, u.name as provider_name,
        (SELECT COUNT(*) FROM appointments a WHERE a.slot_id = s.id AND a.status NOT IN ('cancelled')) as booked_count
      FROM appointment_slots s
      JOIN providers p ON s.provider_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE s.is_available = TRUE AND s.slot_date >= CURRENT_DATE
    `;
    const params = [];

    if (provider_id) {
      params.push(provider_id);
      query += ` AND s.provider_id = $${params.length}`;
    }
    if (date) {
      params.push(date);
      query += ` AND s.slot_date = $${params.length}`;
    }

    query += ' ORDER BY s.slot_date, s.start_time';

    const result = await pool.query(query, params);
    
    // Add estimated wait time (innovative feature)
    const slots = result.rows.map(slot => ({
      ...slot,
      estimated_wait_minutes: parseInt(slot.booked_count) * 30,
      is_full: parseInt(slot.booked_count) >= slot.max_capacity
    }));

    res.json({ success: true, count: slots.length, slots });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// POST /slots - Provider creates a slot
router.post('/', verifyToken, requireRole('provider', 'admin'), [
  body('slot_date').isDate().withMessage('Valid date required'),
  body('start_time').notEmpty().withMessage('Start time required'),
  body('end_time').notEmpty().withMessage('End time required'),
  body('max_capacity').optional().isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { slot_date, start_time, end_time, max_capacity = 1 } = req.body;

  try {
    // Get provider id from user
    const providerResult = await pool.query(
      'SELECT id FROM providers WHERE user_id = $1', [req.user.id]
    );
    if (providerResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const provider_id = providerResult.rows[0].id;

    // Conflict detection - check overlapping slots (innovative feature)
    const conflict = await pool.query(`
      SELECT id FROM appointment_slots 
      WHERE provider_id = $1 AND slot_date = $2
      AND (start_time, end_time) OVERLAPS ($3::time, $4::time)
    `, [provider_id, slot_date, start_time, end_time]);

    if (conflict.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: '⚠️ Conflict detected! Another slot overlaps this time range.' 
      });
    }

    const result = await pool.query(
      'INSERT INTO appointment_slots (provider_id, slot_date, start_time, end_time, max_capacity) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [provider_id, slot_date, start_time, end_time, max_capacity]
    );

    res.status(201).json({ success: true, message: 'Slot created!', slot: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// DELETE /slots/:id - Provider deletes a slot
router.delete('/:id', verifyToken, requireRole('provider', 'admin'), async (req, res) => {
  try {
    await pool.query('DELETE FROM appointment_slots WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Slot deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

module.exports = router;
