const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { createTables } = require('./config/db');
const { startAutoCancelJob } = require('./middleware/autoCancelJob');

const authRoutes = require('./routes/auth');
const slotsRoutes = require('./routes/slots');
const appointmentsRoutes = require('./routes/appointments');
const adminRoutes = require('./routes/admin');
const chatbotRoutes = require('./routes/chatbot');
const googleAuthRoutes = require('./routes/google-auth');
const { router: notificationRoutes, triggerNotification } = require('./routes/notifications');
const passport = require('passport');
const session = require('express-session');

const app = express();

// ✅ CORS - allow both localhost and production
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5000',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'bookease_session_secret',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());

// ✅ Health check - Render needs this
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date(), service: 'BookEase API' });
});

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🏥 Smart Appointment Scheduling System - NJ T27',
    team: ['Vaitheeswaran A', 'Goventhan M A', 'Ajith S', 'Surya V']
  });
});

app.use('/api/auth', authRoutes);
app.use('/auth', googleAuthRoutes);
app.use('/slots', slotsRoutes);
app.use('/appointments', appointmentsRoutes);
app.use('/admin', adminRoutes);
app.use('/chatbot', chatbotRoutes);
app.use('/notifications', notificationRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`✅ Allowed origins: ${allowedOrigins.join(', ')}`);
  await createTables();
  startAutoCancelJob();
});

module.exports = { app, triggerNotification };