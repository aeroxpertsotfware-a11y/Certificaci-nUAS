# AGENTS.md — Frontend Agent Execution Rules (Angular)

These rules apply to any AI agent modifying or operating in `Procesos_Front/certificacion-uas-front/`.

## 0) Goal
Build a clean Angular UI that integrates reliably with the backend API.

## 1) No Guessing
If UI behavior, routes, permissions, or data fields are unclear:
- Ask for clarification OR
- Implement minimal UI with safe placeholders marked `TODO`.

## 2) Angular Architecture (Standalone)
This project uses Standalone Components and Standalone Routing:
- routes in `src/app/app.routes.ts`
- providers in `src/app/app.config.ts`

Do not introduce NgModules unless explicitly requested.

## 3) API & DB Integration Rules
Frontend does not access the database directly.
All data access must go through the backend API (HTTP).

Required patterns:
- `core/services/` for API services (AuthService, ExpedientesService, etc.)
- `core/interceptors/` for JWT header injection + error normalization
- `core/guards/` for route protection

## 4) Auth Handling
- Store access token in `localStorage` (dev) or `sessionStorage` if requested.
- Use HttpInterceptor to attach `Authorization: Bearer <token>`.
- On 401: clear token and redirect to `/` (login).

## 5) UI Standards
- Keep UI responsive (mobile-friendly).
- Avoid global CSS overflow/scroll issues.
- Use a consistent design token palette (colors, spacing, radius).

## 6) Forms
- Prefer Reactive Forms for login and data entry.
- Validate and show friendly messages.

## 7) Git Workflow
- Commit after each complete feature chunk.
- Atomic commits with clear messages:
  - `feat(login): add UI and routing`
  - `feat(auth): implement AuthService + interceptor`
  - `feat(expedientes): list + create UI`