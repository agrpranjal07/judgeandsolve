# Backend UML Architecture - JudgeAndSolve

## 1. System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[Web Browser]
        MOBILE[Mobile App]
    end
    
    subgraph "API Gateway / Load Balancer"
        LB[Load Balancer]
    end
    
    subgraph "Main Server (Express.js)"
        subgraph "Controllers Layer"
            AC[AuthController]
            PC[ProblemController]
            SC[SubmissionController]
            UC[UserController]
            ADC[AdminController]
            TC[TagController]
            STSC[StatsController]
            AIC[AIController]
        end
        
        subgraph "Services Layer"
            AS[AuthService]
            PS[ProblemService]
            SS[SubmissionService]
            US[UserService]
            ADS[AdminService]
            TS[TagService]
            STS[StatsService]
            AIS[AIService]
        end
        
        subgraph "Repository Layer"
            UR[UserRepository]
            PR[ProblemRepository]
            SR[SubmissionRepository]
            TR[TagRepository]
            AIR[AIReviewRepository]
        end
        
        subgraph "Queue Management"
            JQ[JudgeQueue - BullMQ]
            JW[Judge Worker]
        end
    end
    
    subgraph "Judge Service (Microservice)"
        JR[Judge Runner]
        CE[Code Executor]
    end
    
    subgraph "External Services"
        GITHUB[GitHub OAuth]
        GOOGLE[Google OAuth]
        GEMINI[Google Gemini AI]
    end
    
    subgraph "Data Layer"
        DB[(PostgreSQL Database)]
        REDIS[(Redis Cache)]
    end
    
    %% Connections
    WEB --> LB
    MOBILE --> LB
    LB --> AC
    LB --> PC
    LB --> SC
    LB --> UC
    
    AC --> AS
    PC --> PS
    SC --> SS
    UC --> US
    ADC --> ADS
    TC --> TS
    STSC --> STS
    AIC --> AIS
    
    AS --> UR
    PS --> PR
    SS --> SR
    TS --> TR
    AIS --> AIR
    
    SS --> JQ
    JQ --> JW
    JW --> JR
    JR --> CE
    
    AS --> GITHUB
    AS --> GOOGLE
    AIS --> GEMINI
    
    UR --> DB
    PR --> DB
    SR --> DB
    TR --> DB
    AIR --> DB
    
    JQ --> REDIS
    AS --> REDIS
```

## 2. Database Entity Relationship Diagram

```mermaid
erDiagram
    Users {
        uuid id PK
        string username UK
        string email UK
        string password
        enum usertype
        string githubId
        string googleId
        timestamp createdAt
        timestamp updatedAt
    }
    
    Problems {
        uuid id PK
        string title
        text description
        text constraints
        text examples
        enum difficulty
        enum status
        uuid createdBy FK
        int timeLimit
        int memoryLimit
        timestamp createdAt
        timestamp updatedAt
    }
    
    Tags {
        uuid id PK
        string name UK
        string description
        string color
        timestamp createdAt
        timestamp updatedAt
    }
    
    ProblemTags {
        uuid id PK
        uuid problemId FK
        uuid tagId FK
        timestamp createdAt
    }
    
    Testcases {
        uuid id PK
        uuid problemId FK
        text input
        text expectedOutput
        boolean isPublic
        int orderIndex
        timestamp createdAt
        timestamp updatedAt
    }
    
    Submissions {
        uuid id PK
        uuid userId FK
        uuid problemId FK
        enum language
        text code
        enum status
        enum verdict
        int executionTime
        int memoryUsed
        timestamp createdAt
        timestamp updatedAt
    }
    
    SubmissionTestcaseResults {
        uuid id PK
        uuid submissionId FK
        uuid testcaseId FK
        boolean passed
        text output
        text error
        int executionTime
        int memoryUsed
        timestamp createdAt
    }
    
    Tokens {
        uuid id PK
        uuid userId FK
        string token
        enum type
        timestamp expiresAt
        timestamp createdAt
    }
    
    AIReviews {
        uuid id PK
        uuid submissionId FK
        uuid userId FK
        uuid problemId FK
        text reviewContent
        float score
        json suggestions
        timestamp createdAt
        timestamp updatedAt
    }
    
    %% Relationships
    Users ||--o{ Problems : creates
    Users ||--o{ Submissions : submits
    Users ||--o{ Tokens : has
    Users ||--o{ AIReviews : receives
    
    Problems ||--o{ ProblemTags : categorized_by
    Problems ||--o{ Testcases : contains
    Problems ||--o{ Submissions : receives
    Problems ||--o{ AIReviews : reviewed_for
    
    Tags ||--o{ ProblemTags : applied_to
    
    Submissions ||--o{ SubmissionTestcaseResults : evaluated_by
    Submissions ||--o{ AIReviews : reviewed_for
    
    Testcases ||--o{ SubmissionTestcaseResults : tests
```

## 3. Clean Architecture Layer Diagram

```mermaid
graph TB
    subgraph "External Layer"
        HTTP[HTTP Requests]
        DB_EXT[Database]
        REDIS_EXT[Redis]
        OAUTH[OAuth Services]
        AI_EXT[AI Services]
    end
    
    subgraph "Controllers Layer (Presentation)"
        CTRL[Controllers]
        MW[Middleware]
        ROUTES[Route Handlers]
        VALID[Validation]
    end
    
    subgraph "Services Layer (Business Logic)"
        BL[Business Logic Services]
        DOMAIN[Domain Models]
        POLICIES[Business Policies]
    end
    
    subgraph "Repository Layer (Data Access)"
        REPO[Repository Interfaces]
        IMPL[Repository Implementations]
        ORM[ORM Models]
    end
    
    subgraph "Infrastructure Layer"
        DB_CONN[Database Connection]
        CACHE[Redis Connection]
        QUEUE[BullMQ Queue]
        LOGGER[Logger]
    end
    
    %% Dependencies (arrows show dependency direction)
    HTTP --> CTRL
    CTRL --> BL
    BL --> REPO
    REPO --> DB_CONN
    
    MW --> VALID
    ROUTES --> CTRL
    POLICIES --> BL
    DOMAIN --> BL
    
    IMPL --> ORM
    ORM --> DB_EXT
    CACHE --> REDIS_EXT
    QUEUE --> REDIS_EXT
    
    BL --> OAUTH
    BL --> AI_EXT
```

## 4. BullMQ Queue System Diagram

```mermaid
graph LR
    subgraph "Submission Flow"
        USER[User Submits Code]
        API[Submission API]
        QUEUE[BullMQ Queue]
        WORKER[Judge Worker]
        JUDGE[Judge Service]
        RESULT[Store Results]
    end
    
    subgraph "Queue Management"
        DASHBOARD[Bull Dashboard]
        RETRY[Retry Logic]
        DLQ[Dead Letter Queue]
        MONITOR[Queue Monitor]
    end
    
    subgraph "Redis Backend"
        REDIS[(Redis)]
        JOBS[Job Storage]
        PROGRESS[Progress Tracking]
        STATS[Queue Statistics]
    end
    
    USER --> API
    API --> QUEUE
    QUEUE --> WORKER
    WORKER --> JUDGE
    JUDGE --> RESULT
    RESULT --> API
    
    QUEUE --> REDIS
    REDIS --> JOBS
    REDIS --> PROGRESS
    REDIS --> STATS
    
    DASHBOARD --> REDIS
    RETRY --> QUEUE
    MONITOR --> STATS
    
    WORKER -.-> RETRY
    RETRY -.-> DLQ
```

## 5. Authentication & Authorization Flow

```mermaid
sequenceDiagram
    participant Client
    participant AuthController
    participant AuthService
    participant UserRepository
    participant JWT
    participant OAuth
    participant Database
    
    %% Registration Flow
    Client->>AuthController: POST /auth/signup
    AuthController->>AuthService: signup(userData)
    AuthService->>UserRepository: createUser(userData)
    UserRepository->>Database: INSERT user
    Database-->>UserRepository: user created
    UserRepository-->>AuthService: user object
    AuthService->>JWT: generateTokens(user)
    JWT-->>AuthService: tokens
    AuthService-->>AuthController: {user, tokens}
    AuthController-->>Client: 201 {user, tokens}
    
    %% OAuth Flow
    Client->>AuthController: GET /auth/github
    AuthController->>OAuth: redirect to GitHub
    OAuth-->>AuthController: callback with code
    AuthController->>AuthService: githubAuth(code)
    AuthService->>UserRepository: findOrCreateUser(githubData)
    UserRepository->>Database: UPSERT user
    Database-->>UserRepository: user
    UserRepository-->>AuthService: user
    AuthService->>JWT: generateTokens(user)
    JWT-->>AuthService: tokens
    AuthService-->>AuthController: {user, tokens}
    AuthController-->>Client: redirect with tokens
```

## 6. Code Execution Flow

```mermaid
sequenceDiagram
    participant Client
    participant SubmissionController
    participant SubmissionService
    participant JudgeQueue
    participant JudgeWorker
    participant JudgeService
    participant Database
    
    Client->>SubmissionController: POST /submissions
    SubmissionController->>SubmissionService: createSubmission(data)
    SubmissionService->>Database: save submission
    Database-->>SubmissionService: submission created
    SubmissionService->>JudgeQueue: add job
    JudgeQueue-->>SubmissionService: job queued
    SubmissionService-->>SubmissionController: submission response
    SubmissionController-->>Client: 201 {submission, status: "Pending"}
    
    %% Async processing
    JudgeQueue->>JudgeWorker: process job
    JudgeWorker->>JudgeService: execute code
    JudgeService-->>JudgeWorker: execution results
    JudgeWorker->>Database: update submission results
    Database-->>JudgeWorker: results saved
    JudgeWorker-->>JudgeQueue: job completed
    
    %% Client polling
    Client->>SubmissionController: GET /submissions/:id
    SubmissionController->>Database: fetch submission
    Database-->>SubmissionController: submission with results
    SubmissionController-->>Client: submission status
```

## 7. Service Interface Diagram

```mermaid
classDiagram
    %% Interface Definitions
    class IAuthService {
        <<interface>>
        +signup(data: ISignupData): Promise~ILoginResult~
        +login(data: ILoginData): Promise~ILoginResult~
        +refreshToken(token: string): Promise~IAuthTokens~
        +logout(userId: string): Promise~void~
        +githubAuth(data: IOAuthData): Promise~ILoginResult~
        +googleAuth(data: IOAuthData): Promise~ILoginResult~
    }
    
    class IProblemService {
        <<interface>>
        +create(data: CreateProblemDTO): Promise~Problem~
        +getById(id: string): Promise~Problem~
        +getAll(filters: ProblemFilters): Promise~Problem[]~
        +update(id: string, data: UpdateProblemDTO): Promise~Problem~
        +delete(id: string): Promise~void~
    }
    
    class ISubmissionService {
        <<interface>>
        +create(data: CreateSubmissionDTO): Promise~Submission~
        +getById(id: string): Promise~Submission~
        +getByUser(userId: string): Promise~Submission[]~
        +updateStatus(id: string, status: SubmissionStatus): Promise~void~
    }
    
    %% Repository Interfaces
    class IUserRepository {
        <<interface>>
        +create(data: CreateUserData): Promise~User~
        +findById(id: string): Promise~User~
        +findByEmail(email: string): Promise~User~
        +update(id: string, data: UpdateUserData): Promise~User~
        +delete(id: string): Promise~void~
    }
    
    %% Service Implementations
    class AuthService {
        -userRepository: IUserRepository
        -tokenService: TokenService
        +signup(data: ISignupData): Promise~ILoginResult~
        +login(data: ILoginData): Promise~ILoginResult~
        +refreshToken(token: string): Promise~IAuthTokens~
        +logout(userId: string): Promise~void~
    }
    
    class ProblemService {
        -problemRepository: IProblemRepository
        -tagRepository: ITagRepository
        +create(data: CreateProblemDTO): Promise~Problem~
        +getById(id: string): Promise~Problem~
        +getAll(filters: ProblemFilters): Promise~Problem[]~
    }
    
    class SubmissionService {
        -submissionRepository: ISubmissionRepository
        -judgeQueue: JudgeQueue
        +create(data: CreateSubmissionDTO): Promise~Submission~
        +processSubmission(submissionId: string): Promise~void~
    }
    
    %% Repository Implementations
    class UserRepository {
        -model: UserModel
        +create(data: CreateUserData): Promise~User~
        +findById(id: string): Promise~User~
        +findByEmail(email: string): Promise~User~
    }
    
    %% Relationships
    IAuthService <|-- AuthService
    IProblemService <|-- ProblemService
    ISubmissionService <|-- SubmissionService
    IUserRepository <|-- UserRepository
    
    AuthService --> IUserRepository
    ProblemService --> IProblemRepository
    SubmissionService --> ISubmissionRepository
```

## 8. Error Handling Architecture

```mermaid
graph TB
    subgraph "Error Sources"
        CTRL_ERR[Controller Errors]
        SRV_ERR[Service Errors]
        REPO_ERR[Repository Errors]
        EXT_ERR[External API Errors]
        JUDGE_ERR[Judge Service Errors]
    end
    
    subgraph "Error Types"
        VALIDATION[ValidationError]
        AUTH_ERR[UnauthorizedError]
        NOT_FOUND[NotFoundError]
        CONFLICT[ConflictError]
        INTERNAL[InternalServerError]
    end
    
    subgraph "Error Handling"
        GLOBAL_HANDLER[Global Error Handler]
        ERROR_LOGGER[Error Logger]
        ERROR_RESPONSE[Error Response Formatter]
    end
    
    subgraph "Error Response"
        HTTP_RESPONSE[HTTP Error Response]
        ERROR_CODE[Error Code]
        ERROR_MSG[Error Message]
        ERROR_DETAILS[Error Details]
    end
    
    CTRL_ERR --> GLOBAL_HANDLER
    SRV_ERR --> GLOBAL_HANDLER
    REPO_ERR --> GLOBAL_HANDLER
    EXT_ERR --> GLOBAL_HANDLER
    JUDGE_ERR --> GLOBAL_HANDLER
    
    GLOBAL_HANDLER --> VALIDATION
    GLOBAL_HANDLER --> AUTH_ERR
    GLOBAL_HANDLER --> NOT_FOUND
    GLOBAL_HANDLER --> CONFLICT
    GLOBAL_HANDLER --> INTERNAL
    
    VALIDATION --> ERROR_LOGGER
    AUTH_ERR --> ERROR_LOGGER
    NOT_FOUND --> ERROR_LOGGER
    CONFLICT --> ERROR_LOGGER
    INTERNAL --> ERROR_LOGGER
    
    ERROR_LOGGER --> ERROR_RESPONSE
    ERROR_RESPONSE --> HTTP_RESPONSE
    ERROR_RESPONSE --> ERROR_CODE
    ERROR_RESPONSE --> ERROR_MSG
    ERROR_RESPONSE --> ERROR_DETAILS
```
