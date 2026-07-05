# Task Tracker Backend (Node.js + Express + TypeScript)

A complete backend for a task tracking and team collaboration application built with Express.js, TypeScript, Prisma ORM, and PostgreSQL.

## Features

- Secure authentication with JWT access and refresh tokens
- User registration, login, logout, and profile management
- Team/project creation and membership via invite links
- Task CRUD with assignment, status updates, filtering, sorting, and search
- Task comments for collaboration
- Task attachments with local file storage
- Real-time notifications via Socket.IO (task assigned, updated, comment added)
- Centralized validation and error handling

## Tech Stack

- Node.js + Express
- TypeScript
- SQLite (default local mock mode) or PostgreSQL (by changing Prisma datasource)
- Prisma ORM
- JWT + bcrypt
- Zod validation
- Multer file upload
- Socket.IO (real-time notifications)

## Project Structure

- `src/config` - environment and Prisma client
- `src/middlewares` - auth, validation, error handling, uploads
- `src/modules/auth` - register/login/refresh/logout
- `src/modules/users` - profile endpoints
- `src/modules/projects` - project, invite, member endpoints
- `src/modules/tasks` - task CRUD and query features
- `src/modules/comments` - task comments
- `src/modules/attachments` - attachment upload/list/delete
- `prisma` - schema and seed script

## Setup

1. Clone repository and enter project:
   - `git clone <your-public-repo-url>`
   - `cd task-tracker-backend`
2. Install dependencies:
   - `npm install`
3. Create env file:
   - `copy .env.example .env`
4. Configure `.env` values (especially JWT secrets). Default DB is local SQLite via `DATABASE_URL="file:./dev.db"`.
5. Run migrations and generate Prisma client:
   - `npm run prisma:migrate`
   - `npm run prisma:generate`
6. (Optional) Seed demo data:
   - `npm run prisma:seed`
7. Start development server:
   - `npm run dev`
8. Build production output:
   - `npm run build`
9. Start production server:
   - `npm start`

Server runs at: `http://localhost:5000`

Health check: `GET /health`

## Environment Variables

Use `.env.example` as reference:

- `PORT`
- `NODE_ENV`
- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_EXPIRES_IN`
- `JWT_REFRESH_EXPIRES_IN`
- `CLIENT_URL`
- `MAX_UPLOAD_SIZE_MB`

## API Endpoints

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`

### User

- `GET /api/users/me`
- `PUT /api/users/me`

### Projects / Teams

- `POST /api/projects`
- `GET /api/projects`
- `GET /api/projects/:id`
- `PUT /api/projects/:id`
- `POST /api/projects/:id/invites`
- `POST /api/projects/invites/:token/accept`
- `GET /api/projects/:id/members`
- `PATCH /api/projects/:id/members/:userId/role`

### Tasks

- `POST /api/tasks`
- `GET /api/tasks`
- `GET /api/tasks/:id`
- `PUT /api/tasks/:id`
- `PATCH /api/tasks/:id/status`
- `PATCH /api/tasks/:id/assign`
- `DELETE /api/tasks/:id`

### Comments

- `POST /api/comments/tasks/:taskId`
- `GET /api/comments/tasks/:taskId`
- `PUT /api/comments/:id`
- `DELETE /api/comments/:id`

### Attachments

- `POST /api/attachments/tasks/:taskId` (multipart form-data key: `file`)
- `GET /api/attachments/tasks/:taskId`
- `DELETE /api/attachments/:id`

### Notifications

- `GET /api/notifications`
- `PATCH /api/notifications/read-all`
- `PATCH /api/notifications/:id/read`

### Real-time (Socket.IO)

- Connect to `ws://localhost:5000`
- Listen to events: `notification`, `taskUpdated`
- Emit: `joinProject` with projectId to receive project-scoped updates

## Task Query Parameters (`GET /api/tasks`)

- `projectId`
- `assigneeId`
- `status` (`OPEN|IN_PROGRESS|COMPLETED`)
- `priority` (`LOW|MEDIUM|HIGH|URGENT`)
- `dueBefore` (ISO datetime)
- `dueAfter` (ISO datetime)
- `search` (title/description)
- `sortBy` (`createdAt|updatedAt|dueDate|priority`)
- `order` (`asc|desc`)
- `page` (default `1`)
- `limit` (default `20`)

## Submission Checklist

- Ensure repository is **public** on GitHub.
- Include this README and `.env.example`.
- Confirm project runs with migration commands.
- Share GitHub link for submission.

## Notes

- Attachment storage is local (`/uploads`) for MVP.
- Database runs in local mock mode by default using SQLite (`dev.db`).
- Real-time notifications via Socket.IO are implemented (task assignment, updates, comments).
- AI-assisted task drafting is an optional extension that can be added as next phase.
