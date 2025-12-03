# ChatApp

A real-time messaging application with Flare (stories/status) feature.

## Overview

ChatApp is a full-stack messaging application built with:
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js, Node.js, Socket.IO for real-time communication
- **Database**: MongoDB Atlas (Mongoose ODM)
- **Authentication**: JWT tokens

## Project Structure

```
Chatapp/
├── client/              # React frontend
│   ├── src/
│   │   ├── components/  # UI components
│   │   │   ├── ui/      # shadcn/ui components
│   │   │   ├── chat-list.tsx
│   │   │   ├── chat-window.tsx
│   │   │   ├── flare-bar.tsx       # Story circles bar
│   │   │   ├── flare-viewer.tsx    # Full-screen story viewer
│   │   │   └── create-flare-dialog.tsx
│   │   ├── lib/         # Utilities
│   │   │   ├── api.ts   # API request helpers
│   │   │   ├── auth.tsx # Auth context
│   │   │   ├── socket.tsx # Socket.IO context
│   │   │   └── queryClient.ts # React Query client
│   │   └── pages/       # Route pages
├── server/              # Express backend
│   ├── models/          # MongoDB models
│   │   ├── User.ts
│   │   ├── Chat.ts
│   │   ├── Message.ts
│   │   └── Flare.ts     # Stories/status model
│   ├── socket/          # Socket.IO handlers
│   ├── middleware/      # Auth middleware
│   └── routes.ts        # API routes
└── shared/              # Shared types/schemas
    └── schema.ts        # Zod validation schemas
```

## Features

### Messaging
- Real-time messaging via Socket.IO
- File attachments (images, videos, documents)
- Typing indicators
- Read receipts
- Group chats

### Flare (Stories/Status)
- Create text flares with custom background colors
- Create photo/video flares
- Auto-expiring after 24 hours
- View tracking (who viewed your flare)
- Story-like viewer with progress bars
- Navigate between different users' flares

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login

### Chats
- `GET /api/chats` - Get user's chats
- `POST /api/chats` - Create new chat

### Messages
- `GET /api/messages/:chatId` - Get messages for chat
- `POST /api/messages` - Send text message
- `POST /api/messages/upload` - Send file message
- `DELETE /api/messages/:id` - Delete message

### Flares
- `GET /api/flares` - Get flares from contacts (grouped by user)
- `POST /api/flares` - Create text flare
- `POST /api/flares/upload` - Create media flare
- `POST /api/flares/:id/view` - Mark flare as viewed
- `DELETE /api/flares/:id` - Delete own flare

## Environment Variables

- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - JWT signing secret
- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)

## Recent Changes (December 2025)

### Bug Fixes
- Fixed authentication headers in API requests so messages display correctly
- Fixed message sending to immediately show sent messages in chat
- Fixed last message preview in chat list

### New Features
- Added Flare (stories/status) feature
  - FlareBar component showing story circles
  - FlareViewer for full-screen story viewing
  - CreateFlareDialog for creating new flares
  - Support for text and media (image/video) flares
  - 24-hour auto-expiration
  - View tracking

## Development

```bash
cd Chatapp
npm install
npm run dev
```

The app runs on port 5000.
