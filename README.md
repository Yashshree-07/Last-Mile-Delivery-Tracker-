# 🚚 LastMile Delivery Tracker

A logistics management platform that manages the complete journey of a delivery — from **order creation → price calculation → agent assignment → pickup → transit → delivery/failure → rescheduling**.

## 🏗️ Architecture

```
lastmile/
├── server/                 # Node.js + Express + TypeScript
│   ├── prisma/            # Database schema + migrations + seed
│   └── src/
│       ├── controllers/   # HTTP request handlers
│       ├── middleware/     # Auth, error handling
│       ├── routes/        # API route definitions
│       ├── services/      # Business logic
│       ├── types/         # TypeScript types
│       ├── utils/         # State machine, Prisma client
│       └── __tests__/     # Automated tests
└── client/                 # React + TypeScript + Vite
    └── src/
        ├── components/    # Shared UI components
        ├── context/       # Auth context
        ├── pages/         # Page components (customer/agent/admin)
        └── utils/         # API client
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### Setup

```bash
# 1. Install dependencies
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..

# 2. Setup database
cd server
cp .env.example .env    # Configure DATABASE_URL
npx prisma migrate dev
npx prisma db seed
cd ..

# 3. Start development servers
npm run dev
```

Server runs on `http://localhost:5000`
Client runs on `http://localhost:5173`

### Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@lastmile.com | admin123 |
| Customer | customer@lastmile.com | customer123 |
| Agent 1 | agent1@lastmile.com | agent123 |
| Agent 2 | agent2@lastmile.com | agent123 |

## 📊 Database Schema

```
User (Customer/Agent/Admin)
  ├── Zone (Zone A, Zone B, Zone C)
  │     └── Area (Katpadi, Tambaram, etc.)
  ├── RateCard (B2B/B2C × Intra/Inter)
  ├── Order
  │     ├── TrackingEvent (immutable audit trail)
  │     └── DeliveryAttempt (failure records)
  └── WeightSlab
```

## 💰 Pricing Engine

### Flow
```
Pickup Area → Pickup Zone
Drop Area → Drop Zone
     ↓
Intra/Inter Zone Detection
     ↓
Volumetric Weight = (L × B × H) / 5000
     ↓
Billable Weight = MAX(Actual, Volumetric)
     ↓
Rate Card Lookup (B2B/B2C × Intra/Inter)
     ↓
Base Charge = MAX(billableWeight × rate, minCharge)
     ↓
COD Surcharge (if COD)
     ↓
Total = Base + COD Surcharge
```

### Example
```
Package: 50×40×30 cm, 8 kg actual
Volumetric: 50×40×30/5000 = 12 kg
Billable: max(8, 12) = 12 kg

B2B Inter-Zone: ₹80/kg
Base: 12 × 80 = ₹960
Total: ₹960
```

## 🤖 Agent Assignment

### Auto-Assignment
```
New Order Created
  ↓
Find Available Agents
  ↓
Filter by Zone/Location
  ↓
Calculate Distance
  ↓
Sort by Proximity
  ↓
Select Nearest Available Agent
  ↓
Assign & Notify
```

### Manual Assignment
Admin can select and assign any available agent.

## 📦 Delivery Lifecycle

```
CREATED → ASSIGNED → PICKED_UP → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED
                        ↓            ↓              ↓
                      FAILED       FAILED         FAILED
                        ↓
                   RESCHEDULED → ASSIGNED (cycle repeats)
```

### State Machine Rules
- Only valid transitions are allowed
- Terminal states (DELIVERED) have no outgoing transitions
- FAILED orders can only be RESCHEDULED
- RESCHEDULED orders must be RE-ASSIGNED

## 📧 Notifications

Email notifications sent on:
- Order Created → Customer
- Agent Assigned → Customer + Agent
- Status Changes → Customer
- Failed Delivery → Customer
- Rescheduled → Customer

Configure SMTP in `.env` for production emails.

## 🔐 Security

- JWT authentication with role-based access
- Three roles: CUSTOMER, AGENT, ADMIN
- Password hashing with bcrypt (12 rounds)
- Input validation on all endpoints
- CORS configured for development

## 📝 API Documentation

Swagger UI available at: `http://localhost:5000/api-docs`

### Key Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/register | Public | Register user |
| POST | /api/auth/login | Public | Login |
| POST | /api/pricing/calculate | Customer | Calculate price |
| POST | /api/orders | Customer | Create order |
| GET | /api/orders/my-orders | Customer | My orders |
| GET | /api/orders/:id/tracking | All | Tracking timeline |
| PATCH | /api/orders/:id/status | Agent | Update status |
| POST | /api/orders/:id/auto-assign | Admin | Auto-assign agent |
| GET | /api/admin/zones | Admin | List zones |
| GET | /api/admin/rates | Admin | List rate cards |
| GET | /api/admin/audit/dashboard | Admin | Dashboard stats |
| GET | /api/admin/audit/log | Admin | Audit trail |

## 🧪 Testing

```bash
cd server
npm test
```

47 automated tests covering:
- State machine transitions (14 tests)
- Pricing engine calculations (13 tests)
- Authentication utilities (7 tests)
- Edge cases and validation

## 🌐 Environment Variables

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lastmile_db"
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"
PORT=5000
NODE_ENV=development

# Email (optional for development)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
EMAIL_FROM="LastMile <noreply@lastmile.com>"
```

## 📋 Features Checklist

- [x] JWT authentication (Customer/Agent/Admin)
- [x] Configurable rate cards (B2B/B2C, Intra/Inter)
- [x] Zone and area management
- [x] Volumetric weight calculation
- [x] Billable weight determination
- [x] COD surcharge
- [x] Price breakdown explanation
- [x] Automatic agent assignment
- [x] Explainable assignment with candidates
- [x] State machine for delivery lifecycle
- [x] Immutable tracking history
- [x] Failed delivery flow
- [x] Order rescheduling
- [x] Email notifications
- [x] Admin dashboard with stats
- [x] Order search and filtering
- [x] Swagger API documentation
- [x] Automated test suite
- [x] Responsive React UI
- [x] Role-based access control

## 🛠️ Tech Stack

- **Backend:** Node.js, Express, TypeScript, Prisma
- **Database:** PostgreSQL
- **Frontend:** React, TypeScript, Vite
- **Auth:** JWT, bcrypt
- **Email:** Nodemailer
- **Docs:** Swagger/OpenAPI
- **Testing:** Jest, ts-jest
