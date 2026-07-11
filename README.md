# Candidate Checker

Ranks resumes and GitHub profiles against a single job description, so a
hiring manager doesn't have to read every application by hand.

## Status: Step 4 of 5 — core features complete

- [x] Step 1 — Scope
- [x] Step 2 — Project setup
- [x] Step 3 — UI shell
- [x] Step 4 — Real AI scoring (OpenRouter), GitHub profile signal, PDF upload
- [ ] Step 5 — Polish + deploy

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- OpenRouter (free-tier model router) for scoring
- GitHub REST API for optional profile signal
- pdf-parse for resume PDF text extraction

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

Create a `.env.local` file (see `.env.example`) with your own OpenRouter key.

## Why this project

Most "AI resume screener" demos are a single ChatGPT prompt. This one
handles the parts that actually save a hiring manager time: batch input,
PDF resume upload, a ranked comparison, and verifying a candidate's GitHub
activity against what their resume claims — without penalizing anyone who
simply doesn't have a public GitHub profile.