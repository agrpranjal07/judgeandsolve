# Architecture Documentation

## Final Architectural Goals & Design Decisions

JudgeAndSolve aims to implement Clean Architecture principles with microservice separation for scalable code execution.

### Target Architecture Vision

```
┌─────────────────────────────────────────────────────────────────────┐
│                           PRESENTATION LAYER                        │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │                         Controllers                              │ │
│  │  AuthController, ProblemController, SubmissionController, etc.   │ │
│  │           (Handle HTTP requests/responses + validation)          │ │
│  └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                      │
┌─────────────────────────────────────────────────────────────────────┐
│                           BUSINESS LOGIC LAYER                      │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │                          Services                                │ │
│  │     AuthService, ProblemService, SubmissionService, etc.        │ │
│  │                (Business rules and domain logic)                │ │
│  └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                      │
┌─────────────────────────────────────────────────────────────────────┐
│                           DATA ACCESS LAYER                         │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │                       Repositories                               │ │
│  │  UserRepository, ProblemRepository, SubmissionRepository, etc.   │ │
│  │              (Complete data persistence abstraction)            │ │
│  └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                      │
┌─────────────────────────────────────────────────────────────────────┐
│                              DATABASE LAYER                         │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │              Sequelize Models + PostgreSQL                      │ │
│  │          Users, Problems, Submissions, TestCases, etc.          │ │
│  └─────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## Target Microservice Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Main Server   │    │  Judge Service  │
│   (Next.js)     │────│   (Express.js)  │────│   (Express.js)  │
│                 │    │                 │    │                 │
│ judgeandsolve.  │    │ Clean Arch +    │    │ Code Execution  │
│ me (Vercel)     │    │ Repository      │    │ Python/C++/JS   │
│                 │    │ Pattern         │    │ Port 4001       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │                      
                       ┌─────────────────┐              
                       │     NeonDB      │              
                       │   PostgreSQL    │              
                       │   (9 Tables)    │              
                       └─────────────────┘              
```

## Design Principles Applied

### 1. **Single Responsibility Principle (SRP)**
- **Controllers**: Handle only HTTP request/response logic
- **Services**: Contain only business logic
- **Repositories**: Handle only data access logic
- **Models**: Define only data structure and relationships

### 2. **Dependency Inversion Principle (DIP)**
- Services depend on repository interfaces, not concrete implementations
- Controllers depend on service interfaces, not concrete services
- High-level modules don't depend on low-level modules

### 3. **Interface Segregation Principle (ISP)**
- Focused interfaces for specific functionality
- `IUserRepository` for user-specific data operations
- `IAuthService` for authentication business logic
- `IProblemService` for problem management

### 4. **Separation of Concerns**
- **Authentication**: Handled by AuthService and AuthController
- **Problem Management**: ProblemService and ProblemController
- **Code Execution**: Isolated in separate Judge microservice
- **Data Access**: Abstracted through Repository pattern

## Code Execution Flow

1. **User submits code** through frontend Monaco Editor
2. **Backend validates** submission and stores in database
3. **Submission queued** using BullMQ for asynchronous processing
4. **BullMQ worker** processes job and calls judge service with code + test cases
5. **Judge executes code** in isolated environment (Docker containers)
6. **Results processed** by worker and stored with submission record
7. **Frontend displays** results with test case pass/fail status

### Queue Management with BullMQ

```
Frontend → Main Server → BullMQ Queue → Judge Worker → Judge Service
    ↓           ↓             ↓             ↓            ↓
Database ← Update Status ← Job Progress ← Execution ← Code + Tests
```

**BullMQ Features Used:**
- **Priority Queuing**: Higher priority for premium users or urgent submissions
- **Job Retries**: Automatic retry with exponential backoff for failed executions
- **Progress Tracking**: Real-time updates on submission processing status
- **Concurrent Processing**: Multiple workers handling submissions simultaneously
- **Failed Job Recovery**: Dead letter queue for manual intervention on persistent failures

### Future Architecture Refinements (Goals)

#### 1. **Complete Repository Pattern Implementation**
- Goal: Eliminate remaining direct model usage in services
- Target: All services use repository interfaces only
- Timeline: Phase 1 development

#### 2. **Enhanced Error Boundaries**  
- Goal: Comprehensive error handling across all layers
- Target: Domain-specific errors with proper propagation
- Includes: Frontend error boundaries, API error responses

#### 3. **Advanced Microservice Patterns**
- **Service Discovery**: For dynamic service registration  
- **Circuit Breaker**: For resilient service communication
- **Event-Driven Architecture**: For loose coupling between services
- **CQRS**: For complex query optimization

#### 4. **Caching Strategy Implementation**
- **Redis Integration**: Session management and BullMQ job queue backend
- **Application-Level Caching**: Expensive computation results
- **CDN Integration**: Static asset optimization

#### 5. **Production Infrastructure Goals**
- **Load Balancing**: Multiple server instances
- **Auto-Scaling**: Based on demand metrics  
- **Monitoring**: Comprehensive logging and metrics
- **Security**: Rate limiting, input sanitization, audit trails

## Technology Stack Decisions (Final)

### Backend Technology Choices
- **Node.js + Express.js**: High performance for I/O operations
- **TypeScript**: Type safety and developer experience
- **PostgreSQL**: ACID compliance for data integrity
- **Sequelize ORM**: Database abstraction with migrations
- **JWT Authentication**: Stateless authentication for scalability

### Frontend Technology Choices  
- **Next.js 14**: Server-side rendering and optimization
- **TypeScript**: Consistent language across full stack
- **Tailwind CSS**: Utility-first styling for rapid development
- **Shadcn/ui**: Consistent component design system

### Infrastructure Technology Choices
- **Docker**: Containerization for consistent deployments
- **Redis**: Session storage and BullMQ queue backend
- **BullMQ**: Reliable job processing for asynchronous code execution
- **Vercel**: Frontend hosting with automatic deployments

## Security Architecture Goals

### Authentication & Authorization
- **JWT Tokens**: Secure, stateless authentication
- **OAuth Integration**: Social login for user convenience  
- **Role-Based Access**: Admin, Moderator, User permissions
- **Refresh Token Rotation**: Enhanced security for long sessions

### Data Security
- **Input Validation**: Zod schemas for all API inputs
- **SQL Injection Prevention**: Sequelize ORM with parameterized queries
- **Password Security**: bcrypt hashing with salt rounds
- **Rate Limiting**: API protection against abuse

### Code Execution Security
- **Sandboxed Execution**: Isolated environments for user code
- **Resource Limits**: Memory and CPU constraints
- **File System Isolation**: Temporary directories with cleanup
- **Network Restrictions**: No external network access during execution

---

**Architecture Status**: Foundation established, refinements planned
**Next Phase**: Complete repository pattern implementation and production hardening

### Domain Errors
- **UserNotFoundError**: When user lookup fails
- **ValidationError**: For input validation failures
- **UnauthorizedError**: For authentication failures
- **ConflictError**: For resource conflicts

### Error Flow
1. **Domain errors thrown** in service layer
2. **Caught by global error handler** middleware
3. **Converted to HTTP responses** with proper status codes
4. **Logged appropriately** for debugging

## Database Design

### Schema Overview (9 Tables)
- **users**: User accounts with roles (Admin/Moderator/User)
- **problems**: Coding problems with difficulty levels
- **submissions**: User code submissions with verdicts
- **testcases**: Sample and hidden test cases for problems
- **tags**: Problem categorization tags
- **problem_tags**: Many-to-many relationship for problem tagging
- **tokens**: JWT refresh tokens for authentication
- **ai_reviews**: AI-generated code reviews
- **submission_testcase_results**: Individual test case results

### Key Design Decisions
- **Role-based access control** with enum constraints
- **Soft relationships** using foreign keys
- **Indexing** on frequently queried fields
- **JSON fields** for storing code and test case data
- **Timestamps** on all entities for audit trails
