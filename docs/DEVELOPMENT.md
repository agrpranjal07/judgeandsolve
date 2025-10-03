# Development Setup Guide

## Development Environment Goals

### Prerequisites (Recommended Versions)
- **Node.js** v18.17+ (LTS for stability)
- **PostgreSQL** 15+ (or NeonDB managed instance)
- **Redis** 7+ (required for BullMQ job queue and session storage)
- **Git** latest version
- **Docker** 24+ (for consistent development environment)

## Project Structure & Architecture

```
judgeandsolve/
├── client/               # Next.js 14 frontend with TypeScript
│   ├── src/_components/  # React components with clean architecture
│   ├── src/_services/    # API service layer (ProblemService, etc.)
│   ├── src/_hooks/       # Custom React hooks
│   └── src/app/          # Next.js 14 app directory structure
├── server/               # Express.js backend with Clean Architecture
│   ├── src/controllers/  # HTTP request handlers
│   ├── src/services/     # Business logic (UserService, etc.)
│   ├── src/repositories/ # Data access layer (Repository pattern)
│   ├── src/models/       # Sequelize database models
│   └── src/middleware/   # Authentication, validation, etc.
├── judge-service/        # Isolated code execution microservice
│   ├── src/judgeRunner.ts # Code execution logic
│   └── src/types.ts      # Type definitions
├── docs/                 # Architecture and API documentation
└── docker-compose.yml    # Multi-service development environment
```

## Development Setup Strategy

### Option 1: Local Development (Recommended)

```bash
# Clone repository
git clone https://github.com/agrpranjal07/judgeandsolve.git
cd judgeandsolve

# Install dependencies for all services
cd client && npm install
cd ../server && npm install  
cd ../judge-service && npm install
```

### Option 2: Docker Development Environment

```bash
# Start all services with Docker
docker-compose up --build

# Or start individual services
docker-compose up client server judge-service
```

## Environment Configuration Strategy

### Development Environment Files

**`client/.env.local`:**
```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_ENVIRONMENT=development
```

**`server/.env`:**
```bash
# Server Configuration
NODE_ENV=development
PORT=4000
CLIENT_URL=http://localhost:3000
JUDGE_SERVICE_URL=http://localhost:4001

# Database (NeonDB recommended for consistency)
DATABASE_URL=your-neondb-postgresql-url

# JWT Authentication  
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars

# OAuth (Implementation Goal)
OAUTH_GITHUB_CLIENT_ID=your-github-client-id
OAUTH_GITHUB_CLIENT_SECRET=your-github-client-secret
OAUTH_GOOGLE_CLIENT_ID=your-google-client-id
OAUTH_GOOGLE_CLIENT_SECRET=your-google-client-secret

# AI Service (Future Integration)
GEMINI_API_KEY=your-gemini-api-key

# Redis (for sessions and BullMQ job queue)
REDIS_URL=redis://localhost:6379

# BullMQ Configuration
BULLMQ_REDIS_HOST=localhost  
BULLMQ_REDIS_PORT=6379
BULLMQ_CONCURRENCY=5  # Number of concurrent judge workers
```

**`judge-service/.env`:**
```bash
NODE_ENV=development
PORT=4001
```

## Database Development Strategy

### Database Setup Goals
```bash
# Recommended: Use NeonDB for consistency across environments
# Alternative: Local PostgreSQL with Docker

# Database schema creation
cd server
npm run db:create      # Creates database
npm run db:migrate     # Runs migrations
npm run db:seed        # Seeds test data (optional)
```

### Development Workflow Goals

#### Branch Strategy
```bash
# Git flow for organized development
main          # Production-ready code
develop       # Integration branch
feature/*     # New features
hotfix/*      # Critical fixes
```

#### Code Quality Goals
```bash
# Pre-commit hooks (planned)
- TypeScript compilation check
- ESLint and Prettier formatting
- Unit test execution
- Security vulnerability scan
```

## Development Commands

### Frontend Development
```bash
cd client
npm run dev          # Start development server
npm run build        # Production build
npm run type-check   # TypeScript verification
npm run lint         # ESLint check
```

### Backend Development  
```bash
cd server
npm run dev          # Start with nodemon
npm run build        # TypeScript compilation
npm run start        # Production mode
npm test             # Run test suite
npm run db:migrate   # Run database migrations

# BullMQ Queue Management
npm run queue:dashboard  # Start Bull Dashboard (planned)
```

### Judge Service Development
```bash
cd judge-service
npm run dev          # Development mode
npm run build        # TypeScript compilation
npm test             # Unit tests for code execution
```

### BullMQ Development & Monitoring

#### Queue Dashboard Access
- **URL**: `http://localhost:4000/admin/queues`
- **Purpose**: Monitor job processing, retry failed jobs, view queue statistics
- **Authentication**: Admin role required in production

#### BullMQ CLI Commands
```bash
# Monitor queue status
curl http://localhost:4000/api/v1/admin/queue-stats

# Retry failed jobs (admin endpoint)
curl -X POST http://localhost:4000/api/v1/admin/retry-failed-jobs

# Queue health check
curl http://localhost:4000/api/v1/health/queue
```

#### Development with BullMQ
```bash
# Redis must be running for queue functionality
redis-server

# View queue logs in real-time
tail -f server/logs/bullmq.log

# Test submission processing
curl -X POST http://localhost:4000/api/v1/submissions \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"problemId":"test-id","language":"python","code":"print(\"hello\")"}'
```

## Testing Strategy Goals

### Test Coverage Targets
- **Unit Tests**: 80%+ coverage for services and utilities
- **Integration Tests**: API endpoint testing
- **End-to-End Tests**: Critical user flows

### Testing Commands (Planned)
```bash
# Server testing
npm test                    # All tests
npm run test:unit          # Unit tests only
npm run test:integration   # API integration tests
npm run test:coverage      # Coverage report

# Frontend testing
npm run test               # React component tests
npm run test:e2e          # Cypress end-to-end tests
```

## Development Best Practices

### Code Organization Goals
1. **Clean Architecture**: Proper layer separation
2. **Dependency Injection**: Service dependencies via constructor
3. **Interface-Based Design**: Services implement interfaces
4. **Error Handling**: Unified error system across layers

### TypeScript Development
```bash
# Strict TypeScript configuration
- No implicit any types
- Proper interface definitions
- Generic type constraints where appropriate
- Consistent naming conventions
```

### Performance Optimization
```bash
# Development performance goals
- Hot reload for frontend changes
- Automatic server restart on backend changes  
- Database query optimization during development
- Bundle size monitoring
```

---

**Development Status**: Core setup complete, advanced tooling planned
**Next Phase**: Enhanced developer experience with better tooling and testing

1. Create a [NeonDB](https://neon.tech) PostgreSQL database
2. Copy the connection URL to your `server/.env` file
3. The database schema will be automatically created when you first run the server

### 4. Start Development Servers

**Option A: Start services individually (recommended for development)**

```bash
# Terminal 1: Frontend
cd client && npm run dev

# Terminal 2: Backend  
cd server && npm run dev

# Terminal 3: Judge Service
cd judge-service && npm run dev
```

**Option B: Start with Docker Compose**

```bash
# Start all services
docker-compose up --build
```

### 5. Access Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **Judge Service**: http://localhost:4001
- **API Documentation**: http://localhost:4000/api-docs (if implemented)

## Development Workflow

### 1. Frontend Development (client/)
```bash
cd client

# Development server with hot reload
npm run dev

# Build for production
npm run build

# Lint code
npm run lint
```

### 2. Backend Development (server/)
```bash
cd server

# Development server with auto-restart
npm run dev

# Run tests
npm test

# Build TypeScript
npm run build

# Database operations
npm run db:migrate
npm run db:seed
```

### 3. Judge Service Development (judge-service/)
```bash
cd judge-service

# Development server
npm run dev

# Build
npm run build

# Test code execution
curl -X POST http://localhost:4001/execute \
  -H "Content-Type: application/json" \
  -d '{"language":"python","code":"print(\"Hello World\")"}'
```

## Database Management

### Sequelize CLI Commands

```bash
cd server

# Generate new migration
npx sequelize-cli migration:generate --name add-new-field

# Run migrations
npx sequelize-cli db:migrate

# Undo last migration  
npx sequelize-cli db:migrate:undo

# Seed database
npx sequelize-cli db:seed:all
```

### Manual Database Reset

```bash
cd server

# Reset and recreate all tables
npm run db:reset
```

## Testing

### Backend Tests
```bash
cd server

# Run all tests
npm test

# Run specific test file
npm test -- auth.test.ts

# Run tests with coverage
npm run test:coverage

# Run integration tests
npm run test:integration
```

### Frontend Tests  
```bash
cd client

# Run component tests
npm test

# Run e2e tests
npm run test:e2e
```

## Code Quality

### Linting and Formatting
```bash
# Backend
cd server
npm run lint
npm run format

# Frontend  
cd client
npm run lint
npm run format
```

### Pre-commit Hooks
```bash
# Install husky for git hooks
npm install -g husky

# Setup pre-commit hooks
cd server && npx husky install
cd client && npx husky install
```

## Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Kill process on port 4000
   lsof -ti:4000 | xargs kill -9
   ```

2. **Database connection failed**
   - Check your `DATABASE_URL` in `.env`
   - Ensure NeonDB database is running
   - Verify network connectivity

3. **Judge service not responding**
   ```bash
   # Check if judge service is running
   curl http://localhost:4001/health
   ```

4. **Frontend build errors**
   ```bash
   # Clear Next.js cache
   cd client && rm -rf .next
   npm run build
   ```

### Environment Variables Not Loading
- Ensure `.env` files are in correct locations
- Check for typos in variable names
- Restart development servers after changing `.env`

### TypeScript Compilation Errors
```bash
# Clean and rebuild
npm run clean
npm run build

# Check TypeScript configuration
npx tsc --noEmit
```

## IDE Setup

### VS Code Extensions (Recommended)
- **ES7+ React/Redux/React-Native snippets**
- **TypeScript Importer**  
- **Prettier - Code formatter**
- **ESLint**
- **Thunder Client** (for API testing)
- **PostgreSQL** (for database management)

### VS Code Settings
```json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.organizeImports": true
  }
}
```
