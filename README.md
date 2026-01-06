# All-in-One Personal Productivity App

A unified productivity app for tracking deadlines, tasks, calendar events, classes, plans, and reminders.

## Tech Stack

- **Frontend**: Next.js 14 (App Router) with React
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Auth**: JWT-based authentication

## Getting Started

See [SETUP.md](./SETUP.md) for detailed setup instructions.

### Quick Start

1. Install dependencies: `npm run install:all`
2. Set up PostgreSQL database
3. Configure environment variables (see SETUP.md)
4. Run migrations: `cd backend && npx prisma migrate dev`
5. Start dev servers: `npm run dev`

The app will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000

## Project Structure

```
.
├── frontend/          # Next.js frontend application
├── backend/           # Express API server
└── README.md
```

## Features

### Core Features
- ✅ **Task Management**: Priorities, status, duration estimates, due dates
- ✅ **First-Class Deadlines**: Non-negotiable cutoffs with escalation
- ✅ **Calendar Events**: Scheduled time blocks with conflict detection
- ✅ **Class Management**: Academic course tracking
- ✅ **Today View**: Primary screen with one-glance clarity
- ✅ **Calendar View**: Day/week/month modes with drag-and-drop ready
- ✅ **Task Board**: Multiple views (status, priority, class)
- ✅ **Deadline Dashboard**: Countdown timers and risk analysis

### Smart Features
- ✅ **Fast Capture**: Add items in <10 seconds
- ✅ **Deadline-Driven Suggestions**: Auto-suggest prep tasks
- ✅ **Time Conflict Detection**: Warns about overlaps and overload
- ✅ **Risk Analysis**: Tracks deadline completion rates
- ✅ **Background Reminders**: Cron-based notification system

### Technical
- ✅ **Full-Stack Architecture**: Clear separation of concerns
- ✅ **JWT Authentication**: Secure user sessions
- ✅ **PostgreSQL Database**: Timezone-aware timestamps
- ✅ **RESTful API**: Well-structured endpoints
- ✅ **TypeScript**: Type-safe throughout
- ✅ **Responsive UI**: Modern, clean interface

