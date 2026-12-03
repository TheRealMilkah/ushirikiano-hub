# Ushirikiano Hub

Ushirikiano Hub is a digital partnership and opportunity platform that connects NGOs, schools, businesses, community organisations, foundations and other development actors. It helps organisations discover potential partners, publish needs and offers, and initiate practical partnerships.

The project supports **UN Sustainable Development Goal 17: Partnerships for the Goals**.

## Live Platform

- **Web application:** https://ushirikiano-hub.netlify.app/
- **Backend API:** https://ushirikiano-hub.onrender.com
- **GitHub repository:** https://github.com/TheRealMilkah/ushirikiano-hub

The frontend is hosted on Netlify, the API on Render, and the PostgreSQL database on Neon.

## Core Features

- Organisation registration, accounts and profiles.
- Organisation directory and partner discovery.
- Needs and offers marketplace.
- Partnership requests with category, unit and quantity validation.
- Partnership acceptance and rejection workflow.
- Funding opportunities and tender listings.
- Development resources centre.
- Organisation verification and document review.
- Administration dashboard for users, claims, partnerships, resources and verification.

## Demonstration Workflow

The live application includes clearly labelled sample records:

1. A demonstration school publishes a need for 10 computers for digital learning.
2. A demonstration technology company publishes an offer of 10 refurbished computers with setup support.
3. The school can request a partnership.
4. The business can review and respond to the request.

These sample organisations and listings are **demonstration data only**. They do not represent genuine procurement requests, donations, funding commitments or commercial agreements.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 |
| Styling | CSS |
| Backend | Node.js, NestJS 12, TypeScript |
| Database | PostgreSQL (Neon) |
| ORM and migrations | Prisma ORM 6 |
| Authentication | JWT, Passport, bcrypt |
| Validation | class-validator, class-transformer |
| Frontend deployment | Netlify |
| Backend deployment | Render |
| Version control | Git and GitHub |

## Repository Structure

```text
ushirikiano-hub/
├── api/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   └── src/
│       ├── admin/
│       ├── auth/
│       ├── funding-opportunities/
│       ├── needs/
│       ├── offers/
│       ├── organisations/
│       ├── partnerships/
│       ├── resources/
│       └── tenders/
└── client/
    ├── public/
    └── src/
    ├── src/
    └── public/

## Related Projects

- FinAssist: https://github.com/ChaserFrank/FinAssist
- AZ-900 Clarity Coach: https://github.com/TheRealMilkah/az-900-clarity-coach
- Live demo: https://az-900-clarity-coach-0ro2.bolt.host/

## Local Development

Requirements: Node.js, npm and a Neon PostgreSQL database.

### Backend

cd api
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev

### Frontend

Open another terminal:

cd client
npm install
npm run dev

## Environment Variables

Create `api/.env` with:

DATABASE_URL="your_neon_pooled_connection_string"
DIRECT_URL="your_neon_direct_connection_string"
JWT_SECRET="your_private_random_secret"
PORT=3000

Never commit `.env` or expose production credentials.

## Deployment

- Frontend: Netlify, using `client` as the base directory, `npm run build` as the build command and `dist` as the publish directory.
- Backend: Render, using `npm install && npx prisma generate && npm run build` as the build command and `node dist/src/main.js` as the start command.
- Database: Neon PostgreSQL.

Ushirikiano Hub uses Neon PostgreSQL, not Supabase.

## Project Purpose

Ushirikiano Hub is an academic capstone project aligned with UN Sustainable Development Goal 17: Partnerships for the Goals. It demonstrates how organisations can discover complementary needs and offers and initiate partnerships through a shared digital platform.

---

Demonstration organisations and listings are sample data only, not genuine funding, procurement or partnership commitments.
