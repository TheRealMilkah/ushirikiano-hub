# Ushirikiano Hub API

The Ushirikiano Hub API is the backend service for the Ushirikiano Hub platform, a digital collaboration platform that connects NGOs, schools, businesses, foundations, and other development organisations.

It provides the services that support user authentication, organisation management, needs and offers, partnership requests, funding opportunities, tenders, and learning resources.

## Technology Stack

- **Framework:** NestJS
- **Language:** TypeScript
- **Database:** Neon PostgreSQL
- **ORM:** Prisma
- **Authentication:** JWT
- **Password Security:** bcrypt

## Getting Started

### Prerequisites

- Node.js
- npm
- Access to the Neon PostgreSQL database

### Installation

From the `api` directory, run:

```bash
npm install
```

### Environment Variables

Configure the required environment variables in an `.env` file:

- `DATABASE_URL`
- `DIRECT_URL`
- `JWT_SECRET`

Use the connection details configured for the project. Do not commit secrets or database credentials to GitHub.

### Database Setup

Generate the Prisma client:

```bash
npx prisma generate
```

Apply database migrations:

```bash
npx prisma migrate deploy
```

### Run the API

For development:

```bash
npm run start:dev
```

For production, after building:

```bash
npm run build
node dist/src/main.js
```

## Testing

Run the backend unit tests:

```bash
npm test
```

Run end-to-end tests:

```bash
npm run test:e2e
```

## Deployment

The API is deployed on Render:

https://ushirikiano-hub.onrender.com

The frontend is available at:

https://ushirikiano-hub.netlify.app/

For the complete project overview, installation instructions, features, testing information, and deployment details, see the [main project README](../README.md).

## Repository

https://github.com/TheRealMilkah/ushirikiano-hub
