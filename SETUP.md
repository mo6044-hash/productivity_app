# Setup Guide

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 14+ installed and running
- npm or yarn package manager

## Step-by-Step Setup

### 1. Install Dependencies

From the root directory:

```bash
npm run install:all
```

This will install dependencies for both frontend and backend.

### 2. Database Setup

1. Create a PostgreSQL database:

```bash
createdb productivity_app
# Or using psql:
# psql -U postgres
# CREATE DATABASE productivity_app;
```

2. Configure environment variables:

Create `backend/.env` file:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/productivity_app"
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"
PORT=4000
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"
```

3. Run database migrations:

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
```

This will:
- Generate Prisma Client
- Create all database tables
- Set up relationships

### 3. Frontend Configuration

Create `frontend/.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

### 4. Start Development Servers

From the root directory:

```bash
npm run dev
```

This starts both:
- Backend API server on http://localhost:4000
- Frontend Next.js app on http://localhost:3000

Or start them separately:

```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend
npm run dev:frontend
```

### 5. Access the Application

1. Open http://localhost:3000 in your browser
2. You'll be redirected to the login page
3. Create a new account or sign in
4. Start using the app!

## Database Management

### View Database with Prisma Studio

```bash
cd backend
npx prisma studio
```

This opens a visual database browser at http://localhost:5555

### Reset Database (Development Only)

```bash
cd backend
npx prisma migrate reset
```

⚠️ **Warning**: This will delete all data!

### Create New Migration

```bash
cd backend
npx prisma migrate dev --name your_migration_name
```

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── index.ts              # Express server entry
│   │   ├── routes/               # API route handlers
│   │   ├── services/             # Business logic
│   │   ├── middleware/           # Auth, error handling
│   │   ├── jobs/                 # Background jobs
│   │   └── utils/                # Utilities
│   ├── prisma/
│   │   └── schema.prisma         # Database schema
│   └── package.json
├── frontend/
│   ├── app/                      # Next.js app directory
│   │   ├── today/                # Today view (primary)
│   │   ├── calendar/             # Calendar view
│   │   ├── tasks/                 # Task board
│   │   ├── deadlines/            # Deadline dashboard
│   │   └── login/                 # Auth pages
│   ├── components/               # Reusable components
│   ├── lib/                      # Utilities, stores, API client
│   └── package.json
└── package.json                  # Root workspace config
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Sign in

### Tasks
- `GET /api/tasks` - List tasks
- `POST /api/tasks` - Create task
- `GET /api/tasks/:id` - Get task
- `PATCH /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task
- `POST /api/tasks/bulk-update` - Bulk update

### Deadlines
- `GET /api/deadlines` - List deadlines
- `POST /api/deadlines` - Create deadline
- `GET /api/deadlines/upcoming` - Upcoming deadlines
- `GET /api/deadlines/:id/risk` - Risk analysis
- `POST /api/deadlines/:id/link-task` - Link task to deadline

### Events
- `GET /api/events` - List events
- `POST /api/events` - Create event
- `PATCH /api/events/:id` - Update event

### Dashboard
- `GET /api/dashboard/today` - Today view data
- `GET /api/dashboard/deadlines/upcoming` - Upcoming deadlines
- `GET /api/dashboard/conflicts` - Time conflict warnings

### Smart Features
- `GET /api/smart/deadlines/:id/suggestions` - Task suggestions for deadline
- `GET /api/smart/conflicts` - Detect time conflicts
- `GET /api/smart/deadlines/risk-warnings` - Risk warnings

## Troubleshooting

### Database Connection Issues

- Verify PostgreSQL is running: `pg_isready`
- Check DATABASE_URL format in `.env`
- Ensure database exists: `psql -l | grep productivity_app`

### Port Already in Use

- Backend: Change `PORT` in `backend/.env`
- Frontend: Change port in `frontend/package.json` scripts

### Prisma Client Not Generated

```bash
cd backend
npx prisma generate
```

### TypeScript Errors

```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
```

## Production Deployment

### Backend

1. Build: `cd backend && npm run build`
2. Set production environment variables
3. Run migrations: `npx prisma migrate deploy`
4. Start: `npm start`

### Frontend

1. Build: `cd frontend && npm run build`
2. Set `NEXT_PUBLIC_API_URL` to production API URL
3. Start: `npm start`

## Features Implemented

✅ Task management with priorities and status
✅ First-class deadline tracking
✅ Calendar events
✅ Class management
✅ Today view with time-aware display
✅ Calendar view (day/week/month)
✅ Task board with multiple views
✅ Deadline dashboard with countdowns
✅ Fast capture UI (<10s to add items)
✅ Smart features:
   - Deadline-driven task suggestions
   - Time conflict detection
   - Risk analysis for deadlines
✅ Background reminder scheduler
✅ JWT authentication
✅ Responsive UI

## Next Steps

- Add email notifications
- Implement push notifications
- Add calendar sync (Google Calendar, iCal)
- Add data export
- Implement auto-scheduling (Phase 2)

