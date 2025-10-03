# Complete System UML Architecture - JudgeAndSolve

## Full System Architecture Overview

```mermaid
graph TB
    subgraph "Client Layer"
        subgraph "Web Browser"
            REACT[React Components]
            NEXTJS[Next.js 14 App Router]
            ZUSTAND[Zustand State Management]
            HOOKS[Custom Hooks]
        end
        
        subgraph "Mobile Browser"
            PWA[Progressive Web App]
            RESPONSIVE[Responsive Design]
        end
    end
    
    subgraph "CDN & Static Assets"
        VERCEL_CDN[Vercel CDN]
        STATIC_FILES[Static Assets]
        IMAGES[Optimized Images]
    end
    
    subgraph "Frontend Infrastructure (Vercel)"
        EDGE_FUNCTIONS[Edge Functions]
        SSR[Server Side Rendering]
        MIDDLEWARE[Next.js Middleware]
    end
    
    subgraph "Backend Infrastructure (AWS)"
        subgraph "EC2 Instance"
            EXPRESS_SERVER[Express Server]
            JUDGE_SERVICE[Judge Service]
            NGINX_PROXY[Nginx Proxy]
        end
        
        subgraph "Container Registry"
            ECR[AWS ECR]
            DOCKER_IMAGES[Docker Images]
        end
        
        subgraph "Queue System"
            REDIS_SERVER[Redis Server]
            BULLMQ_WORKERS[BullMQ Workers]
            QUEUE_DASHBOARD[Queue Dashboard]
        end
    end
    
    subgraph "Data Layer"
        subgraph "Cloud Database"
            NEON_DB[NeonDB PostgreSQL]
        end
        
        subgraph "Cache Layer"
            REDIS_CACHE[Redis Cache/Sessions]
        end
    end
    
    subgraph "External Services"
        subgraph "Authentication"
            GITHUB_OAUTH[GitHub OAuth]
            GOOGLE_OAUTH[Google OAuth]
        end
        
        subgraph "AI Services"
            GEMINI_API[Google Gemini AI]
            OPENAI_API[OpenAI API]
        end
        
        subgraph "Monitoring (Future)"
            BASIC_LOGGING[Basic Logging]
            ERROR_TRACKING[Error Tracking]
        end
    end
    
    %% Client to Frontend Infrastructure
    REACT --> VERCEL_CDN
    NEXTJS --> SSR
    PWA --> EDGE_FUNCTIONS
    
    %% Frontend to Backend
    HOOKS --> NGINX_PROXY
    MIDDLEWARE --> EXPRESS_SERVER
    
    %% Backend Services
    NGINX_PROXY --> EXPRESS_SERVER
    EXPRESS_SERVER --> JUDGE_SERVICE
    
    %% Backend Internal Communication
    EXPRESS_SERVER --> BULLMQ_WORKERS
    BULLMQ_WORKERS --> JUDGE_SERVICE
    
    %% Container Management
    ECR --> DOCKER_IMAGES
    DOCKER_IMAGES --> EXPRESS_SERVER
    DOCKER_IMAGES --> JUDGE_SERVICE
    
    %% Queue System
    BULLMQ_WORKERS --> REDIS_SERVER
    QUEUE_DASHBOARD --> REDIS_SERVER
    
    %% Database Connections
    EXPRESS_SERVER --> NEON_DB
    EXPRESS_SERVER --> REDIS_CACHE
    
    %% External Service Connections
    EXPRESS_SERVER --> GITHUB_OAUTH
    EXPRESS_SERVER --> GOOGLE_OAUTH
    EXPRESS_SERVER --> GEMINI_API
    
    %% Basic Monitoring
    EXPRESS_SERVER --> BASIC_LOGGING
    REACT --> ERROR_TRACKING
```

## Complete Data Flow Architecture

```mermaid
sequenceDiagram
    participant User
    participant NextJS as Next.js Frontend
    participant Vercel as Vercel Edge
    participant Nginx as Nginx Proxy
    participant Express as Express Server
    participant BullMQ as BullMQ Queue
    participant Worker as Judge Worker
    participant Judge as Judge Service
    participant NeonDB as NeonDB PostgreSQL
    participant Redis as Redis Cache
    participant OAuth as OAuth Provider
    
    %% Authentication Flow
    User->>NextJS: Visit /auth/login
    NextJS->>Vercel: SSR auth page
    Vercel-->>User: Render login page
    
    User->>NextJS: Click "Login with GitHub"
    NextJS->>Nginx: GET /api/v1/auth/github
    Nginx->>Express: Route to auth service
    Express->>OAuth: Redirect to GitHub OAuth
    OAuth-->>User: GitHub auth page
    
    User->>OAuth: Authorize application
    OAuth->>Express: OAuth callback with code
    Express->>NeonDB: Create/find user
    Express->>Redis: Store session
    Express-->>NextJS: Return JWT tokens
    NextJS-->>User: Redirect to dashboard
    
    %% Problem Solving Flow
    User->>NextJS: Navigate to /problems/123
    NextJS->>Nginx: GET /api/v1/problems/123
    Nginx->>Express: Route to problem service
    Express->>Redis: Check cache
    
    alt Cache Miss
        Express->>NeonDB: Query problem data
        NeonDB-->>Express: Problem + testcases
        Express->>Redis: Cache problem data
    else Cache Hit
        Redis-->>Express: Cached problem data
    end
    
    Express-->>NextJS: Problem details
    NextJS-->>User: Render problem page
    
    %% Code Submission Flow
    User->>NextJS: Submit code solution
    NextJS->>Nginx: POST /api/v1/submissions
    Nginx->>Express: Route to submission service
    Express->>NeonDB: Create submission record
    Express->>BullMQ: Queue judge job
    BullMQ-->>Express: Job queued
    Express-->>NextJS: Submission created (Pending)
    NextJS-->>User: Show "Code submitted, processing..."
    
    %% Asynchronous Processing
    BullMQ->>Worker: Process judge job
    Worker->>Judge: Execute code with testcases
    Judge-->>Worker: Execution results
    Worker->>NeonDB: Update submission results
    Worker-->>BullMQ: Job completed
    
    %% Status Polling
    loop Every 2 seconds
        NextJS->>Nginx: GET /api/v1/submissions/456
        Nginx->>Express: Route to submission service
        Express->>NeonDB: Get submission status
        NeonDB-->>Express: Current status + results
        Express-->>NextJS: Submission data
        
        alt Processing
            NextJS-->>User: Show progress
        else Completed
            NextJS-->>User: Show final results
            break
        end
    end
```

## Microservices Communication Diagram

```mermaid
graph LR
    subgraph "Frontend Service"
        NEXTJS_APP[Next.js Application]
        STATIC_ASSETS[Static Assets]
        API_ROUTES[API Routes]
    end
    
    subgraph "API Gateway"
        NGINX[Nginx Reverse Proxy]
        RATE_LIMITER[Rate Limiter]
        AUTH_MIDDLEWARE[Auth Middleware]
    end
    
    subgraph "Core Services"
        AUTH_SERVICE[Auth Service]
        PROBLEM_SERVICE[Problem Service]
        SUBMISSION_SERVICE[Submission Service]
        USER_SERVICE[User Service]
        STATS_SERVICE[Stats Service]
    end
    
    subgraph "Processing Services"
        JUDGE_SERVICE[Judge Service]
        QUEUE_SERVICE[Queue Management]
        AI_SERVICE[AI Review Service]
    end
    
    subgraph "Data Services"
        DATABASE_SERVICE[Database Service]
        CACHE_SERVICE[Cache Service]
        FILE_SERVICE[File Storage]
    end
    
    subgraph "External Services"
        OAUTH_SERVICES[OAuth Providers]
        AI_APIS[AI APIs]
        MONITORING[Monitoring Services]
    end
    
    %% Frontend Communication
    NEXTJS_APP --> NGINX
    API_ROUTES --> NGINX
    
    %% API Gateway Routing
    NGINX --> RATE_LIMITER
    RATE_LIMITER --> AUTH_MIDDLEWARE
    AUTH_MIDDLEWARE --> AUTH_SERVICE
    AUTH_MIDDLEWARE --> PROBLEM_SERVICE
    AUTH_MIDDLEWARE --> SUBMISSION_SERVICE
    AUTH_MIDDLEWARE --> USER_SERVICE
    AUTH_MIDDLEWARE --> STATS_SERVICE
    
    %% Service-to-Service Communication
    SUBMISSION_SERVICE --> QUEUE_SERVICE
    QUEUE_SERVICE --> JUDGE_SERVICE
    AUTH_SERVICE --> USER_SERVICE
    AI_SERVICE --> PROBLEM_SERVICE
    
    %% Data Layer Access
    AUTH_SERVICE --> DATABASE_SERVICE
    PROBLEM_SERVICE --> DATABASE_SERVICE
    SUBMISSION_SERVICE --> DATABASE_SERVICE
    USER_SERVICE --> DATABASE_SERVICE
    STATS_SERVICE --> DATABASE_SERVICE
    
    AUTH_SERVICE --> CACHE_SERVICE
    PROBLEM_SERVICE --> CACHE_SERVICE
    QUEUE_SERVICE --> CACHE_SERVICE
    
    %% External Dependencies
    AUTH_SERVICE --> OAUTH_SERVICES
    AI_SERVICE --> AI_APIS
    ALL_SERVICES --> MONITORING
```

## Technology Stack Integration

```mermaid
graph TB
    subgraph "Frontend Stack"
        subgraph "Framework"
            NEXTJS14[Next.js 14]
            REACT18[React 18]
            TYPESCRIPT[TypeScript 5.0]
        end
        
        subgraph "Styling"
            TAILWIND[Tailwind CSS]
            SHADCN[Shadcn/ui Components]
            RADIX[Radix UI Primitives]
        end
        
        subgraph "State Management"
            ZUSTAND_STORE[Zustand Store]
            REACT_QUERY[TanStack Query]
            CONTEXT_API[React Context]
        end
        
        subgraph "Development Tools"
            ESLINT[ESLint]
            PRETTIER[Prettier]
            HUSKY[Husky Git Hooks]
        end
    end
    
    subgraph "Backend Stack"
        subgraph "Runtime & Framework"
            NODEJS[Node.js 18+]
            EXPRESS[Express.js 4]
            TYPESCRIPT_BE[TypeScript]
        end
        
        subgraph "Database & ORM"
            POSTGRESQL[PostgreSQL 15]
            SEQUELIZE[Sequelize ORM]
            MIGRATIONS[DB Migrations]
        end
        
        subgraph "Queue & Cache"
            REDIS[Redis 7]
            BULLMQ[BullMQ]
            IOREDIS[IORedis Client]
        end
        
        subgraph "Authentication"
            JWT[JWT Tokens]
            PASSPORT[Passport.js]
            BCRYPT[Bcrypt Hashing]
        end
        
        subgraph "Validation & Security"
            ZOD[Zod Validation]
            HELMET[Helmet Security]
            CORS[CORS Middleware]
        end
    end
    
    subgraph "Infrastructure Stack"
        subgraph "Hosting"
            VERCEL[Vercel (Frontend)]
            AWS_EC2[AWS EC2 (Backend)]
            AWS_ECR[AWS ECR (Container Registry)]
            NEON_DB[NeonDB PostgreSQL]
        end
        
        subgraph "DevOps (Current)"
            DOCKER[Docker Containers]
            BASIC_DEPLOYMENT[Manual Deployment]
            NGINX[Nginx Proxy]
        end
        
        subgraph "Monitoring (Basic)"
            WINSTON[Winston Logger]
            CONSOLE_LOGS[Console Logging]
            BASIC_ERROR_HANDLING[Basic Error Handling]
        end
    end
    
    subgraph "External Integrations"
        GITHUB_API[GitHub OAuth API]
        GOOGLE_API[Google OAuth API]
        GEMINI[Google Gemini AI]
    end
    
    %% Technology Integration
    NEXTJS14 --> REACT18
    REACT18 --> TYPESCRIPT
    ZUSTAND_STORE --> REACT_QUERY
    TAILWIND --> SHADCN
    SHADCN --> RADIX
    
    NODEJS --> EXPRESS
    EXPRESS --> TYPESCRIPT_BE
    SEQUELIZE --> POSTGRESQL
    BULLMQ --> REDIS
    IOREDIS --> REDIS
    
    PASSPORT --> JWT
    ZOD --> EXPRESS
    HELMET --> EXPRESS
    
    DOCKER --> AWS_EC2
    BASIC_DEPLOYMENT --> VERCEL
    NGINX --> AWS_EC2
    
    EXPRESS --> GITHUB_API
    EXPRESS --> GOOGLE_API
    EXPRESS --> GEMINI
```

## Current Deployment Architecture

```mermaid
graph TB
    subgraph "Development Environment"
        DEV_CLIENT[Local Frontend:3000]
        DEV_SERVER[Local Backend:4000]
        DEV_JUDGE[Local Judge:4001]
        DEV_DB[Local PostgreSQL/NeonDB]
        DEV_REDIS[Local Redis]
    end
    
    subgraph "Production Environment"
        subgraph "Frontend (Vercel)"
            VERCEL_PROD[Vercel Production]
            VERCEL_CDN[Vercel CDN]
            STATIC_ASSETS[Static Assets]
        end
        
        subgraph "Backend (AWS EC2)"
            EC2_INSTANCE[EC2 Instance]
            EXPRESS_APP[Express Application]
            JUDGE_APP[Judge Service]
            NGINX_REVERSE[Nginx Reverse Proxy]
            DOCKER_CONTAINERS[Docker Containers]
        end
        
        subgraph "Container Registry"
            ECR_REGISTRY[AWS ECR]
            BACKEND_IMAGE[Backend Docker Image]
            JUDGE_IMAGE[Judge Docker Image]
        end
        
        subgraph "Data Layer"
            NEON_PROD[NeonDB PostgreSQL]
            REDIS_PROD[Redis Server (EC2)]
        end
        
        subgraph "Basic Monitoring"
            WINSTON_LOGS[Winston Logs]
            PM2_MONITORING[PM2 Process Manager]
            NGINX_LOGS[Nginx Access Logs]
        end
    end
    
    subgraph "Manual Deployment Process"
        LOCAL_BUILD[Local Docker Build]
        ECR_PUSH[Push to ECR]
        EC2_DEPLOY[Deploy to EC2]
        VERCEL_DEPLOY[Deploy to Vercel]
    end
    
    %% Development Flow
    DEV_CLIENT --> DEV_SERVER
    DEV_SERVER --> DEV_JUDGE
    DEV_SERVER --> DEV_DB
    DEV_SERVER --> DEV_REDIS
    
    %% Production Traffic Flow
    VERCEL_CDN --> VERCEL_PROD
    VERCEL_PROD --> NGINX_REVERSE
    NGINX_REVERSE --> EXPRESS_APP
    EXPRESS_APP --> JUDGE_APP
    
    %% Container Management
    ECR_REGISTRY --> BACKEND_IMAGE
    ECR_REGISTRY --> JUDGE_IMAGE
    BACKEND_IMAGE --> EXPRESS_APP
    JUDGE_IMAGE --> JUDGE_APP
    
    %% Production Data Flow
    EXPRESS_APP --> NEON_PROD
    EXPRESS_APP --> REDIS_PROD
    JUDGE_APP --> REDIS_PROD
    
    %% Deployment Process
    LOCAL_BUILD --> ECR_PUSH
    ECR_PUSH --> ECR_REGISTRY
    ECR_REGISTRY --> EC2_DEPLOY
    EC2_DEPLOY --> EC2_INSTANCE
    VERCEL_DEPLOY --> VERCEL_PROD
    
    %% Basic Monitoring
    EXPRESS_APP --> WINSTON_LOGS
    NGINX_REVERSE --> NGINX_LOGS
    EC2_INSTANCE --> PM2_MONITORING
```

## Future Production Enhancements (Roadmap)

```mermaid
graph TB
    subgraph "Current State"
        CURRENT_EC2[Single EC2 Instance]
        CURRENT_DEPLOY[Manual Deployment]
        CURRENT_MONITOR[Basic Logging]
    end
    
    subgraph "Phase 1: Automation"
        CI_CD[GitHub Actions CI/CD]
        AUTO_DEPLOY[Automated Deployment]
        HEALTH_CHECKS[Health Checks]
    end
    
    subgraph "Phase 2: Scalability"
        LOAD_BALANCER[Application Load Balancer]
        AUTO_SCALING[Auto Scaling Groups]
        MULTI_AZ[Multi-AZ Deployment]
    end
    
    subgraph "Phase 3: Monitoring & Observability"
        CLOUDWATCH[AWS CloudWatch]
        SENTRY[Sentry Error Tracking]
        ELK_STACK[ELK Logging Stack]
        METRICS[Custom Metrics]
    end
    
    subgraph "Phase 4: Advanced Features"
        CDN[CloudFront CDN]
        CACHING[Redis Cluster]
        DATABASE_REPLICA[DB Read Replicas]
        BACKUP[Automated Backups]
    end
    
    %% Evolution Path
    CURRENT_EC2 --> CI_CD
    CURRENT_DEPLOY --> AUTO_DEPLOY
    CURRENT_MONITOR --> HEALTH_CHECKS
    
    CI_CD --> LOAD_BALANCER
    AUTO_DEPLOY --> AUTO_SCALING
    HEALTH_CHECKS --> MULTI_AZ
    
    LOAD_BALANCER --> CLOUDWATCH
    AUTO_SCALING --> SENTRY
    MULTI_AZ --> ELK_STACK
    
    CLOUDWATCH --> CDN
    SENTRY --> CACHING
    ELK_STACK --> DATABASE_REPLICA
    METRICS --> BACKUP
```
