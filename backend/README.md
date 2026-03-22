# 🏥 Smart Appointment Scheduling System
## IBM NM Hackathon - NJ T27

**Team:** Vaitheeswaran A | Goventhan M A | Ajith S | Surya V

---

## 🚀 Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment
```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

### 3. Run Server
```bash
npm run dev   # development
npm start     # production
```

---

## 📡 API Endpoints

### Auth
| Method | Route | Access |
|--------|-------|--------|
| POST | /register | Public |
| POST | /login | Public |

### Slots
| Method | Route | Access |
|--------|-------|--------|
| GET | /slots | Public |
| POST | /slots | Provider/Admin |
| DELETE | /slots/:id | Provider/Admin |

### Appointments
| Method | Route | Access |
|--------|-------|--------|
| POST | /appointments | User |
| GET | /appointments | User |
| PUT | /appointments/:id | User (reschedule) |
| DELETE | /appointments/:id | User (cancel) |
| PUT | /appointments/:id/confirm | User |
| GET | /appointments/:id/timeline | User |

### Admin
| Method | Route | Access |
|--------|-------|--------|
| GET | /admin/bookings | Admin |
| GET | /admin/dashboard | Admin/Provider |
| PUT | /admin/appointments/:id/status | Admin |

---

## ⭐ Innovative Features

1. **Conflict Detection** - Double booking auto blocked
2. **Appointment Status Timeline** - Full audit trail
3. **Waitlist System** - Auto promotion when slot opens
4. **Provider Dashboard** - Real-time analytics
5. **Auto Cancel Logic** - Cron job every 30 min
6. **Smart Wait Time Prediction** - Estimated wait in slot list

---

## 🗄️ Database Schema

- users
- providers  
- appointment_slots
- appointments
- appointment_timeline
- waitlist
