# Welson Finance Tracker

## Overview

Welson Finance Tracker is a personal finance management application built for tracking income, expenses, categories, and budgets. The app provides a dashboard with financial statistics, transaction management, category-based budgeting with progress tracking, and exportable reports in PDF/Excel formats. It includes an AI-powered voice assistant for financial queries.

The application uses Indonesian language for the UI ("Pemasukan" = Income, "Pengeluaran" = Expense, "Transaksi" = Transaction, etc.).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, bundled via Vite
- **Routing**: Wouter for client-side routing with protected route wrappers
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (Indigo/Slate professional theme)
- **Charts**: Recharts for dashboard visualizations (Area, Pie charts)
- **Animations**: Framer Motion for page transitions
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for validation
- **Build**: esbuild for server bundling, Vite for client bundling

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` for shared types between client/server
- **Migrations**: Drizzle Kit with `drizzle-kit push` command
- **Session Storage**: PostgreSQL-backed sessions via connect-pg-simple

### Authentication
- **Provider**: Replit Auth via OpenID Connect
- **Session**: Express-session with PostgreSQL store
- **User Data**: Stored in `users` table, sessions in `sessions` table
- **Protected Routes**: `isAuthenticated` middleware for API endpoints

### AI Integrations
- **Voice Chat**: OpenAI-compatible API through Replit AI Integrations
- **Audio Processing**: WebM/Opus recording on client, ffmpeg conversion on server
- **Streaming**: Server-Sent Events (SSE) for real-time audio/text responses
- **Image Generation**: GPT-image-1 model support

### Key Data Models
- **Categories**: User-defined income/expense categories with budget limits and colors
- **Transactions**: Financial entries linked to categories with date, amount, description
- **Conversations/Messages**: Chat history for AI assistant interactions

### File Structure Conventions
- `client/src/` - React frontend code
- `client/src/components/ui/` - shadcn/ui components
- `client/src/hooks/` - Custom React hooks for data fetching
- `client/src/pages/` - Page components (dashboard, transactions, categories, reports)
- `server/` - Express backend code
- `server/replit_integrations/` - Replit-specific integrations (auth, audio, chat, image)
- `shared/` - Shared types, schemas, and route definitions
- `shared/models/` - Database model definitions

## Vercel Deployment Instructions

Aplikasi ini telah disiapkan untuk di-deploy ke Vercel dengan auto-deploy dari GitHub. Berikut adalah langkah-langkahnya:

1. **GitHub Repository**: Pastikan semua file proyek sudah di-push ke repositori GitHub Anda.
2. **Vercel Project**: Di dashboard Vercel, pilih "Add New" -> "Project" dan impor repositori tersebut.
3. **Konfigurasi Environment Variables**: Anda harus menambahkan variabel lingkungan berikut di Vercel:
   - `DATABASE_URL`: URL koneksi PostgreSQL Anda (misalnya dari Neon atau Vercel Postgres).
   - `SESSION_SECRET`: String acak untuk keamanan sesi.
   - `AI_INTEGRATIONS_OPENAI_API_KEY`: API Key OpenAI Anda.
   - `AI_INTEGRATIONS_OPENAI_BASE_URL`: URL dasar API OpenAI.
4. **Build Settings**: Vercel akan otomatis mendeteksi konfigurasi Vite melalui `vercel.json`.

**Catatan**: Karena aplikasi ini menggunakan Replit Auth, Anda perlu menyesuaikan sistem autentikasi atau menggunakan penyedia lain jika ingin menggunakan sistem login yang sama di luar lingkungan Replit.

## External Dependencies

### Database
- **PostgreSQL**: Primary database accessed via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries and schema management

### Authentication
- **Replit Auth**: OpenID Connect provider at `https://replit.com/oidc`
- **Required Env Vars**: `SESSION_SECRET`, `REPL_ID`

### AI Services
- **OpenAI-compatible API**: Accessed through Replit AI Integrations
- **Required Env Vars**: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`
- **Models Used**: GPT for chat, GPT-image-1 for images, Whisper for speech-to-text

### Audio Processing
- **ffmpeg**: Required on server for audio format conversion (WebM to WAV)
- **Web Audio API**: Client-side audio playback via AudioWorklet

### Report Generation
- **jsPDF**: PDF document generation
- **jspdf-autotable**: Table formatting in PDFs
- **xlsx**: Excel file export

### Frontend Libraries
- **Recharts**: Chart visualizations
- **date-fns**: Date formatting and manipulation
- **Framer Motion**: Animations