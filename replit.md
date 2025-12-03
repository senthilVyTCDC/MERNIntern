# ChatApp - Real-Time Messaging Application

## Overview

ChatApp is a full-stack real-time messaging application featuring one-on-one and group chats, file sharing, typing indicators, and ephemeral "Flare" stories (similar to Instagram Stories or Snapchat). The application is built with a modern tech stack focusing on real-time communication and responsive design.

**Key Features:**
- Real-time messaging with Socket.IO
- Individual and group chats
- File attachments (images, videos, documents)
- Typing indicators and read receipts
- Ephemeral "Flare" stories that expire after 24 hours
- JWT-based authentication
- Responsive design with mobile support

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter (lightweight React router)
- **State Management**: React Query (TanStack Query) for server state
- **UI Components**: shadcn/ui built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **Real-time**: Socket.IO client for WebSocket connections

**Design System:**
- Custom Tailwind configuration with CSS variables for theming
- Support for light/dark modes
- "New York" style variant from shadcn/ui
- Typography using DM Sans and monospace fonts
- Responsive breakpoints with mobile-first approach

**Key Frontend Patterns:**
- Context API for authentication (`AuthProvider`) and WebSocket (`SocketProvider`) state
- Protected routes with authentication guards
- Optimistic updates for real-time features
- File upload handling with preview
- Mobile-responsive three-column layout (chat list, main window, details panel)

### Backend Architecture

**Technology Stack:**
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Real-time**: Socket.IO server for WebSocket connections
- **Authentication**: JWT tokens with bcryptjs password hashing
- **File Storage**: Local filesystem with Multer middleware

**Server Structure:**
- Express HTTP server wrapped with Socket.IO for dual protocol support
- RESTful API endpoints for CRUD operations
- WebSocket handlers for real-time events (messaging, typing, presence)
- Middleware-based authentication using JWT verification
- File upload directory at `server/uploads/` served statically

**Data Models (Mongoose):**
- **User**: Authentication credentials, profile (avatar, bio), last seen timestamp
- **Chat**: Participants, group flag, chat name, last message reference
- **Message**: Content, attachments, sender, chat reference, read receipts
- **Flare**: Story content (text/image/video), expiration timestamp, view tracking

**API Design:**
- `/api/auth/*` - Registration and login endpoints
- `/api/chats` - Chat creation and retrieval
- `/api/messages/:chatId` - Message history and sending
- `/api/flares` - Flare (story) creation and viewing
- `/api/profile` - User profile updates
- `/api/users` - User search and discovery

**Socket.IO Events:**
- `setup` - Initial connection with JWT authentication
- `joinChat`/`leaveChat` - Room management for chat-specific events
- `typing`/`stopTyping` - Real-time typing indicators
- `sendMessage`/`messageReceived` - Instant message delivery
- `newMessage` - Broadcast to chat participants
- `connected` - Presence notifications

### Authentication & Authorization

**Strategy**: JWT (JSON Web Tokens) with stateless authentication

**Flow:**
1. User registers/logs in with credentials
2. Server validates and returns JWT token (7-day expiration)
3. Client stores token in localStorage
4. Token included in Authorization header for API requests
5. Token passed to Socket.IO connection for WebSocket authentication
6. Middleware validates token and attaches user data to requests

**Security Measures:**
- Passwords hashed with bcryptjs (salt rounds: 10)
- JWT secret from environment variables
- Protected API routes require valid token
- Socket.IO connections authenticated before event handling

### File Upload & Storage

**Implementation**: Multer middleware with local disk storage

**Supported File Types:**
- Images: JPEG, PNG, GIF, WebP
- Videos: MP4, WebM, QuickTime
- Documents: PDF, TXT, DOC, DOCX

**Storage Strategy:**
- Files saved to `server/uploads/` directory
- Unique filenames with timestamp and random suffix
- Static file serving at `/uploads` route
- File metadata (type, URL, filename) stored in message/flare documents

**File Type Detection:**
- Helper function determines attachment type (img/video/text/url) from MIME type
- Frontend renders appropriate UI based on attachment type

### Real-Time Communication

**Architecture**: Socket.IO with room-based messaging

**Connection Management:**
- Client connects with JWT authentication token
- Server verifies token and associates socket with user ID
- User joins chat-specific rooms for targeted broadcasts
- Automatic reconnection handling on client

**Event Flow:**
1. User types → `typing` event → broadcast to chat room
2. User sends message → API creates message → socket emits to room
3. Recipients receive `newMessage` → UI updates instantly
4. Read receipts tracked via message updates

**Typing Indicators:**
- Debounced typing events to reduce network traffic
- State tracked per chat room
- Automatic cleanup when user stops typing

### Data Validation

**Schema Validation**: Zod schemas in `shared/schema.ts`

**Validated Operations:**
- User registration (username, email, password requirements)
- Login credentials
- Profile updates
- Chat creation (members validation)
- Message sending (content/attachment validation)
- Flare creation (media type, content)

**Pattern**: Shared schemas between frontend and backend ensure consistent validation

## External Dependencies

### Database

**MongoDB Atlas** - Cloud-hosted NoSQL database
- Connection via `MONGO_URI` environment variable
- Mongoose ODM for schema definition and queries
- Indexes on frequently queried fields (chat members, message timestamps)
- 24-hour TTL index on Flare expiration

### Third-Party Services

**Frontend Libraries:**
- **Radix UI**: Accessible component primitives (dialogs, dropdowns, tooltips, etc.)
- **React Hook Form**: Form state management with validation
- **date-fns**: Date formatting and manipulation
- **Lucide React**: Icon library
- **Wouter**: Client-side routing
- **Socket.IO Client**: WebSocket communication

**Backend Libraries:**
- **bcryptjs**: Password hashing
- **jsonwebtoken**: JWT token generation and validation
- **Multer**: Multipart form data and file uploads
- **Socket.IO**: WebSocket server
- **Mongoose**: MongoDB ODM
- **CORS**: Cross-origin resource sharing

### Build & Development Tools

- **Vite**: Frontend build tool and dev server
- **esbuild**: Server bundling for production
- **TypeScript**: Type safety across the stack
- **Tailwind CSS**: Utility-first styling
- **PostCSS**: CSS processing with Autoprefixer

### Environment Configuration

**Required Environment Variables:**
- `MONGO_URI`: MongoDB connection string (Atlas or local)
- `JWT_SECRET`: Secret key for JWT signing
- `PORT`: Server port (default: 5000)
- `NODE_ENV`: Environment flag (development/production)

**Note**: Application uses Drizzle Kit configuration but currently implements MongoDB/Mongoose. The PostgreSQL/Drizzle setup may be a future migration path.