const cron = require('node-cron');
const { pool } = require('../config/db');

// Run every 30 minutes - Auto cancel unconfirmed appointments
const startAutoCancelJob = () => {
  cron.schedule('*/30 * * * *', async () => {
    try {
      console.log('🔄 Running auto-cancel check...');

      const result = await pool.query(`
        UPDATE appointments 
        SET status = 'cancelled', updated_at = NOW()
        WHERE status = 'pending' 
        AND confirm_by < NOW()
        RETURNING id, slot_id, user_id
      `);

      if (result.rows.length > 0) {
        console.log(`⚠️ Auto-cancelled ${result.rows.length} unconfirmed appointments`);

        // Add timeline entries + promote waitlist
        for (const appt of result.rows) {
          await pool.query(
            'INSERT INTO appointment_timeline (appointment_id, status, changed_by, note) VALUES ($1, $2, $3, $4)',
            [appt.id, 'cancelled', appt.user_id, 'Auto-cancelled: confirmation timeout']
          );

          // Promote waitlist
          const next = await pool.query(
            "SELECT w.*, u.email FROM waitlist w JOIN users u ON w.user_id = u.id WHERE w.slot_id = $1 AND w.status = 'waiting' ORDER BY w.position ASC LIMIT 1",
            [appt.slot_id]
          );

          if (next.rows.length > 0) {
            await pool.query("UPDATE waitlist SET status = 'promoted' WHERE id = $1", [next.rows[0].id]);
            console.log(`📧 Notifying waitlisted user: ${next.rows[0].email}`);
          }
        }
      }
    } catch (err) {
      console.error('❌ Auto-cancel job error:', err.message);
    }
  });

  console.log('✅ Auto-cancel cron job started (runs every 30 min)');
};

module.exports = { startAutoCancelJob };
