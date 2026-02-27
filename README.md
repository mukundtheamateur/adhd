## adhd – Focus & Backend Learning Companion

This project is a gamified web app that helps ADHD-ish learners stay consistent while mastering backend engineering.

### Tech Stack

- **Backend**: Java + Spring Boot, PostgreSQL, Flyway for migrations.
- **Frontend**: React + Vite + TypeScript.
- **Styling**: Tailwind CSS with headless UI-style components.

### Frontend Rationale

- **React + Vite + TypeScript** keeps the setup lightweight and fast while giving strong typing for focus on backend-domain modeling.
- **Client-side routing** (via `react-router`) is enough for this app; SEO is not the main concern for v1, so we skip SSR/Next.js and keep mental overhead low.
- **Tailwind CSS** allows rapid UI iteration with minimal context switching, so more energy goes into behavior and ADHD-friendly flows instead of pixel perfection.

### High-Level Structure

- `backend/`: Spring Boot app (`adhd-api`) with modules for auth, profile, goals, quests, sessions, reflections, and learning content.
- `frontend/`: React + Vite + TypeScript SPA that consumes the backend API and presents the dashboards, quests, and focus sessions.

