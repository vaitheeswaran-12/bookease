const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const createTables = async () => {
  const queries = `
    -- USERS TABLE
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'provider', 'admin')),
      phone VARCHAR(20),
      created_at TIMESTAMP DEFAULT NOW()
    );

    -- PROVIDERS TABLE
    CREATE TABLE IF NOT EXISTS providers (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      service_name VARCHAR(100) NOT NULL,
      description TEXT,
      avg_appointment_minutes INT DEFAULT 30,
      created_at TIMESTAMP DEFAULT NOW()
    );

    -- APPOINTMENT SLOTS TABLE
    CREATE TABLE IF NOT EXISTS appointment_slots (
      id SERIAL PRIMARY KEY,
      provider_id INT REFERENCES providers(id) ON DELETE CASCADE,
      slot_date DATE NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      is_available BOOLEAN DEFAULT TRUE,
      max_capacity INT DEFAULT 1,
      created_at TIMESTAMP DEFAULT NOW()
    );

    -- APPOINTMENTS TABLE
    CREATE TABLE IF NOT EXISTS appointments (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      provider_id INT REFERENCES providers(id) ON DELETE CASCADE,
      slot_id INT REFERENCES appointment_slots(id) ON DELETE CASCADE,
      status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
      notes TEXT,
      confirm_by TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    -- APPOINTMENT STATUS TIMELINE (our innovative feature)
    CREATE TABLE IF NOT EXISTS appointment_timeline (
      id SERIAL PRIMARY KEY,
      appointment_id INT REFERENCES appointments(id) ON DELETE CASCADE,
      status VARCHAR(20) NOT NULL,
      changed_by INT REFERENCES users(id),
      note TEXT,
      changed_at TIMESTAMP DEFAULT NOW()
    );

    -- WAITLIST TABLE (our innovative feature)
    CREATE TABLE IF NOT EXISTS waitlist (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      slot_id INT REFERENCES appointment_slots(id) ON DELETE CASCADE,
      provider_id INT REFERENCES providers(id) ON DELETE CASCADE,
      position INT NOT NULL,
      status VARCHAR(20) DEFAULT 'waiting' CHECK (status IN ('waiting', 'promoted', 'expired')),
      created_at TIMESTAMP DEFAULT NOW()
    );
  `;

  try {
    await pool.query(queries);
    console.log('✅ All tables created successfully!');
  } catch (err) {
    console.error('❌ Error creating tables:', err.message);
  }
};

module.exports = { pool, createTables };
