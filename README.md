# ScopeShield — AI Freelance Contract Risk Radar

**Live Prototype:** https://scopeshield-puce.vercel.app  
**Built for:** Adaptics Open Innovation Hackathon (Round 2) — Hosted by Makers Need More (`@mnm`)

## Overview
**ScopeShield** protects freelancers and independent creators from hidden scope creep, unlimited revision loops, delayed payment terms, and premature IP transfers buried inside client agreements.

Paste any freelance contract, Statement of Work (SOW), or NDA to get:
- **Instant Risk Triage:** Clear `Low`, `Medium`, or `High` risk rating with a plain-English executive summary.
- **Clause-by-Clause Red Flag Radar:** Highlights one-sided terms, kill-fee omissions, and subjective sign-off traps.
- **1-Click Diplomatic Counter-Clauses:** Generates polite, professional negotiation language you can copy into an email or contract redline in one click.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Vercel Serverless Functions (`/api/analyze`)
- **AI Engine:** Adaption Labs Responses API (`qwen3.5-397b`)

## Local Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/pwangari065/scopeshield.git
   cd scopeshield
   npm install