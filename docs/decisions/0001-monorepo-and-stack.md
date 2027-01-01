# ADR 0001: Monorepo Structure & Core Stack

## Status
Accepted

## Context
CampKart requires tight coordination between backend REST/WebSocket contracts, strict college-scoped permissions, and a mobile-first React + TypeScript frontend.

## Decision
Use a single repository with `backend/` (Django 5, DRF, Channels, SimpleJWT, SQLite in dev / PostgreSQL in prod via `dj-database-url`) and `frontend/` (React 18, Vite, TypeScript strict, Tailwind CSS).
