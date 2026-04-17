# LARG - Alternate Reality Game Platform

LARG is a comprehensive platform that enables storytellers and marketers to create, host, and manage alternate reality games (ARGs) without technical expertise. Players collaborate globally to solve puzzles and uncover clues across websites, phone systems, and physical locations while maintaining the authentic 'This Is Not A Game' aesthetic.

## Overview

The platform serves both creative storytellers looking to build immersive narratives and marketing agencies seeking authentic viral engagement campaigns. LARG democratizes ARG creation by providing accessible tools and infrastructure for complex, multi-platform immersive experiences that blend fiction with reality.

### Key Features

- **Multi-platform narrative builder** for websites, phone systems, and physical locations
- **Real-time collaboration tools** with team formation and communication
- **TINAG aesthetic templates** for authentic-looking websites and experiences
- **Location-based gameplay** with GPS triggers and geofencing
- **Phone system integration** with custom IVR flows
- **Analytics and monetization** tracking for creators
- **White-label support** for enterprise deployments

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Twilio account
- AWS account (S3)
- Stripe account

### Local Development Setup

1. **Clone and install dependencies**
```bash
git clone <repository-url>
cd larg
npm install
```

2. **Environment configuration**
```bash
cp .env.example .env
# Edit .env with your configuration (see DEPLOYMENT.md for details)
```

3. **Database setup**
```bash
npx prisma migrate dev
npx prisma generate
```

4. **Start Redis**
```bash
redis-server
```

5. **Run the application**
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Production Build

```bash
npm run build
npm start
```

## Architecture

LARG follows a layered architecture pattern:

### Technology Stack
- **Runtime**: Node.js 18+ with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Cache/Sessions**: Redis
- **Authentication**: JWT tokens
- **Real-time**: Socket.io WebSockets
- **External Services**: Twilio, AWS S3, Stripe

### Architecture Layers

1. **Infrastructure Layer** (`src/infrastructure/`)
   - Database connections and external service clients
   - Configuration management and service initialization

2. **Data Layer** (`src/data/`)
   - Repository pattern for data access
   - Prisma schema and database operations
   - Database migrations

3. **Business Layer** (`src/business/`)
   - Core business logic and domain services
   - Validation and type definitions
   - Service orchestration

4. **API Layer** (`src/api/`)
   - REST endpoints and WebSocket handlers
   - Middleware and request/response handling
   - Route controllers

### Core Entities

- **User**: Authentication, profiles, and role management
- **ARGExperience**: Complete ARG projects with narrative graphs
- **NarrativeNode**: Individual story elements (websites, phone calls, locations)
- **Team**: Player collaboration groups with shared progress
- **LocationTrigger**: GPS-based game triggers
- **TwilioResource**: Phone numbers and IVR configurations

## Development

### Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm start           # Start production server
npm run test        # Run test suite
npm run lint        # Run ESLint
npm run db:migrate  # Run database migrations
npm run db:seed     # Seed database with sample data
```

### Database Operations

```bash
# Reset database (development only)
npx prisma migrate reset

# Generate Prisma client after schema changes
npx prisma generate

# Open Prisma Studio for database inspection
npx prisma studio
```

## API Documentation

See [docs/API.md](docs/API.md) for complete API documentation including request/response examples.

## Deployment

LARG is designed for deployment on Launchmatic. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed deployment instructions.

## Contributing

See [docs/SPRINTS.md](docs/SPRINTS.md) for the development roadmap and sprint planning.

## License

[License information here]
