# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

"Sorte no Jogo" is a complete raffle management system with backend API and frontend web application. The project allows users to create, manage and participate in online raffles.

## Architecture

### Backend (Node.js + Express + MongoDB)
- **Location**: `/backend/`
- **Port**: 3001 (configurable via .env)
- **API Base**: `http://localhost:3001/api`
- **Database**: MongoDB
- **Authentication**: JWT tokens

### Frontend (Next.js + TypeScript + Tailwind)
- **Location**: `/frontend/`
- **Port**: 3000
- **Framework**: Next.js 15 with App Router
- **Styling**: Tailwind CSS
- **State Management**: React Context API

## Development Commands

### Backend
```bash
cd backend
npm run dev     # Start development server
npm start       # Start production server
```

### Frontend
```bash
cd frontend
npm run dev     # Start development server
npm run build   # Build for production
npm start       # Start production server
```

## Environment Files

### Backend (.env)
```
PORT=3001
MONGODB_URI=mongodb://localhost:27017/sorte-no-jogo
JWT_SECRET=your_secret_key_here
NODE_ENV=development
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## Project Structure

```
sorte-no-jogo/
├── backend/
│   ├── src/
│   │   ├── models/          # MongoDB models
│   │   ├── routes/          # API routes
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Auth & other middleware
│   │   └── utils/           # Utility functions
│   ├── uploads/             # File uploads
│   └── server.js            # Main server file
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js app router pages
│   │   ├── components/     # Reusable components
│   │   ├── contexts/       # React contexts
│   │   ├── lib/           # Utilities & API client
│   │   ├── types/         # TypeScript types
│   │   └── hooks/         # Custom hooks
└── docs/                   # Documentation
```

## Key Features

- User authentication (admin, organizer, participant roles)
- Create and manage raffles with images
- Buy specific or random numbers
- Automatic raffle drawing system
- User dashboard and statistics
- Responsive design

## API Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/rifas` - List raffles
- `POST /api/rifas` - Create raffle (organizers only)
- `POST /api/rifas/:id/comprar` - Buy raffle numbers
- `GET /api/participantes/minhas-rifas` - User's raffles

## Database Models

- **User**: Authentication and user profiles
- **Rifa**: Raffle information, numbers sold, and results

## Development Notes

- MongoDB must be running on port 27017 (default)
- Backend serves file uploads from `/uploads` endpoint
- Frontend uses axios for API calls with automatic JWT handling
- Authentication tokens are stored in localStorage
- All sensitive operations require proper authentication middleware

## Common Tasks

### Run both services:
1. Start MongoDB
2. `cd backend && npm run dev`
3. `cd frontend && npm run dev`
4. Visit http://localhost:3000

### Create first admin user:
Register normally then manually update user type in MongoDB or modify registration code temporarily.