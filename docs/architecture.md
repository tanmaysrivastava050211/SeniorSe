# CampKart Architecture

## Overview
CampKart is a verified, college-only marketplace monorepo containing:
- `backend/`: Django 5 + Django REST Framework + Channels + SimpleJWT
- `frontend/`: React 18 + Vite + TypeScript + Tailwind CSS + TanStack Query + Zustand + React Three Fiber

## Key Architectural Invariants
1. **Multi-College Isolation**: Every user belongs to an active `College` derived from their verified email domain. All listings and queries are strictly scoped by `College`.
2. **Privacy & On-Platform Safety**: No user email or phone number is ever exposed in UI or API responses. No meetup features or location sharing exist. Chat messages are sanitised to mask contact info.
3. **Integer Paise Money Handling**: All monetary values are stored and computed in integer paise (`₹1 = 100 paise`).
4. **Thin Views, Fat Services**: Business logic lives in `apps/<app>/services.py`.
