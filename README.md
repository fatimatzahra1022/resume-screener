# Screen — Candidate Match Scanner

Ranks resumes and GitHub profiles against a single job description, so a
hiring manager doesn't have to read every application by hand.

## Status: Step 3 of 5 — UI skeleton

- [x] Step 1 — Scope
- [x] Step 2 — Project setup
- [x] Step 3 — UI shell (mock scoring data)
- [ ] Step 4 — Real AI scoring (Claude API) + GitHub profile lookup
- [ ] Step 5 — Polish + deploy

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Claude API for scoring (added in Step 4)
- GitHub REST API for profile signal (added in Step 4)

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Why this project

Most "AI resume screener" demos are a single ChatGPT prompt. This one
handles the parts that actually save a hiring manager time: batch input,
a ranked comparison table, and (from Step 4 on) verifying a candidate's
GitHub activity against what their resume claims — something a copy-paste
ChatGPT session can't do.
