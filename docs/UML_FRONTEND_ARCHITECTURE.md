# Frontend UML Architecture - JudgeAndSolve

## 1. Frontend System Architecture

```mermaid
graph TB
    subgraph "User Interface Layer"
        BROWSER[Web Browser]
        MOBILE[Mobile Browser]
    end
    
    subgraph "Next.js Application"
        subgraph "App Router (Next.js 14)"
            APP_LAYOUT[app/layout.tsx]
            APP_PAGE[app/page.tsx]
            AUTH_PAGES[app/auth/...tsx]
            PROBLEM_PAGES[app/problems/...tsx]
            PROFILE_PAGES[app/me/...tsx]
            STATS_PAGES[app/stats/...tsx]
        end
        
        subgraph "Component Layer"
            UI_COMPONENTS[ui/components]
            FEATURE_COMPONENTS[Feature Components]
            LAYOUT_COMPONENTS[Layout Components]
            FORM_COMPONENTS[Form Components]
        end
        
        subgraph "State Management"
            ZUSTAND_STORES[Zustand Stores]
            LOCAL_STATE[Component State]
            CACHE[Query Cache]
        end
        
        subgraph "Business Logic Layer"
            HOOKS[Custom Hooks]
            SERVICES[API Services]
            DOMAIN[Domain Logic]
        end
        
        subgraph "Infrastructure Layer"
            HTTP_CLIENT[HTTP Client]
            AUTH_MANAGER[Auth Manager]
            ERROR_HANDLER[Error Handler]
            UTILS[Utilities]
        end
    end
    
    subgraph "External Services"
        BACKEND_API[Backend API]
        OAUTH_PROVIDERS[OAuth Providers]
    end
    
    %% Connections
    BROWSER --> APP_LAYOUT
    MOBILE --> APP_LAYOUT
    
    APP_LAYOUT --> FEATURE_COMPONENTS
    AUTH_PAGES --> FEATURE_COMPONENTS
    PROBLEM_PAGES --> FEATURE_COMPONENTS
    PROFILE_PAGES --> FEATURE_COMPONENTS
    
    FEATURE_COMPONENTS --> UI_COMPONENTS
    FEATURE_COMPONENTS --> HOOKS
    FEATURE_COMPONENTS --> ZUSTAND_STORES
    
    HOOKS --> SERVICES
    HOOKS --> DOMAIN
    
    SERVICES --> HTTP_CLIENT
    SERVICES --> AUTH_MANAGER
    
    HTTP_CLIENT --> BACKEND_API
    AUTH_MANAGER --> OAUTH_PROVIDERS
```

## 2. Component Architecture Diagram

```mermaid
graph TB
    subgraph "Layout Components"
        CLIENT_LAYOUT[ClientLayout]
        HEADER[Header]
        THEME_TOGGLE[ThemeToggle]
        AUTH_LOADER[AuthLoader]
    end
    
    subgraph "Authentication Components"
        AUTH_PROVIDER[AuthProvider]
        SOCIAL_AUTH[SocialAuthButton]
        LOGIN_FORM[LoginForm]
        SIGNUP_FORM[SignupForm]
    end
    
    subgraph "Dashboard Components"
        DASHBOARD[Dashboard]
        USER_STATS[UserStats]
        RECENT_SUBMISSIONS[RecentSubmissions]
        ACHIEVEMENT_CARDS[AchievementCards]
    end
    
    subgraph "Problem Components"
        PROBLEM_LIST[ProblemList]
        PROBLEM_CARD[ProblemCard]
        PROBLEM_DETAIL[ProblemDetail]
        CODE_EDITOR[CodeEditor]
        TEST_CASES[TestCases]
        SUBMISSION_RESULT[SubmissionResult]
    end
    
    subgraph "Profile Components"
        PROFILE_VIEW[ProfileView]
        PROFILE_EDIT[ProfileEdit]
        SUBMISSION_HISTORY[SubmissionHistory]
        STATISTICS_CHART[StatisticsChart]
    end
    
    subgraph "UI Components (Shadcn/ui)"
        BUTTON[Button]
        INPUT[Input]
        CARD[Card]
        DIALOG[Dialog]
        TOAST[Toast]
        TABLE[Table]
        DROPDOWN[DropdownMenu]
    end
    
    %% Relationships
    CLIENT_LAYOUT --> HEADER
    CLIENT_LAYOUT --> AUTH_PROVIDER
    CLIENT_LAYOUT --> THEME_TOGGLE
    
    HEADER --> AUTH_LOADER
    AUTH_PROVIDER --> SOCIAL_AUTH
    
    DASHBOARD --> USER_STATS
    DASHBOARD --> RECENT_SUBMISSIONS
    DASHBOARD --> ACHIEVEMENT_CARDS
    
    PROBLEM_LIST --> PROBLEM_CARD
    PROBLEM_DETAIL --> CODE_EDITOR
    PROBLEM_DETAIL --> TEST_CASES
    PROBLEM_DETAIL --> SUBMISSION_RESULT
    
    PROFILE_VIEW --> PROFILE_EDIT
    PROFILE_VIEW --> SUBMISSION_HISTORY
    PROFILE_VIEW --> STATISTICS_CHART
    
    %% UI Component Usage
    PROBLEM_CARD --> CARD
    PROBLEM_CARD --> BUTTON
    CODE_EDITOR --> DIALOG
    SUBMISSION_RESULT --> TABLE
    AUTH_LOADER --> TOAST
```

## 3. State Management Architecture

```mermaid
graph TB
    subgraph "Global State (Zustand)"
        AUTH_STORE[Auth Store]
        USER_STORE[User Store]
        THEME_STORE[Theme Store]
    end
    
    subgraph "Component State"
        FORM_STATE[Form State]
        UI_STATE[UI State]
        LOADING_STATE[Loading State]
    end
    
    subgraph "Cache Layer"
        QUERY_CACHE[Query Cache]
        LOCAL_STORAGE[LocalStorage]
        SESSION_STORAGE[SessionStorage]
    end
    
    subgraph "State Actions"
        AUTH_ACTIONS[Auth Actions]
        USER_ACTIONS[User Actions]
        UI_ACTIONS[UI Actions]
    end
    
    subgraph "State Selectors"
        AUTH_SELECTORS[Auth Selectors]
        USER_SELECTORS[User Selectors]
        COMPUTED_STATE[Computed State]
    end
    
    %% State Flow
    AUTH_STORE --> AUTH_ACTIONS
    AUTH_STORE --> AUTH_SELECTORS
    USER_STORE --> USER_ACTIONS
    USER_STORE --> USER_SELECTORS
    
    AUTH_ACTIONS --> LOCAL_STORAGE
    USER_ACTIONS --> QUERY_CACHE
    
    FORM_STATE --> UI_ACTIONS
    UI_STATE --> LOADING_STATE
    
    QUERY_CACHE --> SESSION_STORAGE
    LOCAL_STORAGE --> SESSION_STORAGE
```

## 4. Custom Hooks Architecture

```mermaid
classDiagram
    %% Authentication Hooks
    class useAuth {
        +user: User | null
        +isAuthenticated: boolean
        +isLoading: boolean
        +login(credentials): Promise~void~
        +logout(): void
        +refreshToken(): Promise~void~
    }
    
    class useAuthGuard {
        +isProtected: boolean
        +redirectTo: string
        +checkAuth(): boolean
        +requireAuth(): void
    }
    
    class useProtectedRoute {
        +isAllowed: boolean
        +userRole: UserRole
        +checkPermission(role): boolean
    }
    
    %% Data Fetching Hooks
    class useProblems {
        +problems: Problem[]
        +loading: boolean
        +error: Error | null
        +fetchProblems(filters): Promise~Problem[]~
        +searchProblems(query): Promise~Problem[]~
    }
    
    class useProblemSolving {
        +currentProblem: Problem | null
        +submission: Submission | null
        +submitCode(code, language): Promise~void~
        +getSubmissionStatus(id): Promise~Submission~
    }
    
    class useSubmissionDetail {
        +submission: Submission | null
        +testResults: TestResult[]
        +loading: boolean
        +fetchSubmission(id): Promise~void~
        +retrySubmission(): Promise~void~
    }
    
    class useProfile {
        +profile: UserProfile | null
        +statistics: UserStats
        +updateProfile(data): Promise~void~
        +getSubmissionHistory(): Promise~Submission[]~
    }
    
    class useDashboard {
        +stats: DashboardStats
        +recentSubmissions: Submission[]
        +achievements: Achievement[]
        +refreshDashboard(): Promise~void~
    }
    
    %% UI/UX Hooks
    class useFormValidation {
        +errors: ValidationErrors
        +isValid: boolean
        +validate(field, value): boolean
        +validateForm(data): ValidationResult
    }
    
    class useErrorHandler {
        +error: Error | null
        +showError: boolean
        +handleError(error): void
        +clearError(): void
        +retryAction(): void
    }
    
    %% Hook Dependencies
    useAuthGuard --> useAuth
    useProtectedRoute --> useAuth
    useProblemSolving --> useAuth
    useProfile --> useAuth
    useDashboard --> useAuth
    useSubmissionDetail --> useErrorHandler
    useProblems --> useErrorHandler
```

## 5. Service Layer Architecture

```mermaid
classDiagram
    %% Service Interfaces
    class IProblemService {
        <<interface>>
        +getProblems(filters): Promise~Problem[]~
        +getProblem(id): Promise~Problem~
        +searchProblems(query): Promise~Problem[]~
    }
    
    class IProblemsService {
        <<interface>>
        +fetchProblems(page, limit): Promise~ProblemsResponse~
        +fetchProblemsByDifficulty(difficulty): Promise~Problem[]~
        +fetchProblemsByTag(tagId): Promise~Problem[]~
    }
    
    class IProfileService {
        <<interface>>
        +getProfile(): Promise~UserProfile~
        +updateProfile(data): Promise~UserProfile~
        +getSubmissionHistory(): Promise~Submission[]~
        +getStatistics(): Promise~UserStats~
    }
    
    %% Service Implementations
    class ProblemService {
        -apiClient: ApiClient
        +getProblems(filters): Promise~Problem[]~
        +getProblem(id): Promise~Problem~
        +searchProblems(query): Promise~Problem[]~
        +submitSolution(data): Promise~Submission~
    }
    
    class ProblemsService {
        -apiClient: ApiClient
        +fetchProblems(page, limit): Promise~ProblemsResponse~
        +fetchProblemsByDifficulty(difficulty): Promise~Problem[]~
        +fetchProblemsByTag(tagId): Promise~Problem[]~
    }
    
    class ProfileService {
        -apiClient: ApiClient
        +getProfile(): Promise~UserProfile~
        +updateProfile(data): Promise~UserProfile~
        +getSubmissionHistory(): Promise~Submission[]~
        +getStatistics(): Promise~UserStats~
    }
    
    class SubmissionService {
        -apiClient: ApiClient
        +createSubmission(data): Promise~Submission~
        +getSubmission(id): Promise~Submission~
        +getSubmissionsByUser(): Promise~Submission[]~
        +pollSubmissionStatus(id): Promise~Submission~
    }
    
    class DashboardService {
        -apiClient: ApiClient
        +getDashboardStats(): Promise~DashboardStats~
        +getRecentSubmissions(): Promise~Submission[]~
        +getUserAchievements(): Promise~Achievement[]~
    }
    
    %% Base API Client
    class ApiClient {
        -baseURL: string
        -authToken: string
        +get(url, config): Promise~Response~
        +post(url, data, config): Promise~Response~
        +put(url, data, config): Promise~Response~
        +delete(url, config): Promise~Response~
        +setAuthToken(token): void
        +handleError(error): void
    }
    
    %% Relationships
    IProblemService <|-- ProblemService
    IProblemsService <|-- ProblemsService
    IProfileService <|-- ProfileService
    
    ProblemService --> ApiClient
    ProblemsService --> ApiClient
    ProfileService --> ApiClient
    SubmissionService --> ApiClient
    DashboardService --> ApiClient
```

## 6. Authentication Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant AuthProvider
    participant AuthStore
    participant AuthService
    participant LocalStorage
    participant BackendAPI
    
    %% Initial Authentication Check
    User->>AuthProvider: App loads
    AuthProvider->>LocalStorage: Check for stored token
    LocalStorage-->>AuthProvider: Return token/null
    
    alt Token exists
        AuthProvider->>BackendAPI: Validate token
        BackendAPI-->>AuthProvider: Token valid/invalid
        
        alt Token valid
            AuthProvider->>AuthStore: Set authenticated state
            AuthStore-->>AuthProvider: State updated
        else Token invalid
            AuthProvider->>LocalStorage: Clear invalid token
            AuthProvider->>AuthStore: Set unauthenticated
        end
    end
    
    %% Login Flow
    User->>AuthProvider: Login request
    AuthProvider->>BackendAPI: POST /auth/login
    BackendAPI-->>AuthProvider: Return tokens + user
    AuthProvider->>AuthStore: Update auth state
    AuthProvider->>LocalStorage: Store tokens
    AuthStore-->>User: Redirect to dashboard
    
    %% OAuth Flow
    User->>AuthProvider: OAuth login (GitHub)
    AuthProvider->>BackendAPI: Redirect to GitHub
    BackendAPI-->>User: Redirect to GitHub OAuth
    User->>BackendAPI: OAuth callback
    BackendAPI-->>AuthProvider: Return tokens + user
    AuthProvider->>AuthStore: Update auth state
    AuthProvider->>LocalStorage: Store tokens
    AuthStore-->>User: Redirect to dashboard
    
    %% Token Refresh
    AuthProvider->>BackendAPI: API call with expired token
    BackendAPI-->>AuthProvider: 401 Unauthorized
    AuthProvider->>BackendAPI: POST /auth/refresh
    BackendAPI-->>AuthProvider: New access token
    AuthProvider->>LocalStorage: Update stored token
    AuthProvider->>BackendAPI: Retry original request
    BackendAPI-->>AuthProvider: Success response
```

## 7. Problem Solving Flow

```mermaid
sequenceDiagram
    participant User
    participant ProblemPage
    participant CodeEditor
    participant SubmissionService
    participant ProblemStore
    participant BackendAPI
    participant BullMQ
    
    %% Problem Loading
    User->>ProblemPage: Navigate to problem
    ProblemPage->>BackendAPI: GET /problems/:id
    BackendAPI-->>ProblemPage: Problem details + test cases
    ProblemPage->>ProblemStore: Cache problem data
    ProblemPage->>CodeEditor: Initialize with problem template
    
    %% Code Submission
    User->>CodeEditor: Write and submit code
    CodeEditor->>SubmissionService: submitCode(problemId, code, language)
    SubmissionService->>BackendAPI: POST /submissions
    BackendAPI->>BullMQ: Queue submission for processing
    BackendAPI-->>SubmissionService: Submission created (status: Pending)
    SubmissionService-->>CodeEditor: Show submission queued
    CodeEditor-->>User: Display "Code submitted, processing..."
    
    %% Status Polling
    loop Every 2 seconds
        SubmissionService->>BackendAPI: GET /submissions/:id
        BackendAPI-->>SubmissionService: Current submission status
        
        alt Status: Running
            SubmissionService-->>CodeEditor: Update progress
            CodeEditor-->>User: Show "Running test case X/Y"
        else Status: Completed
            SubmissionService-->>CodeEditor: Show final results
            CodeEditor-->>User: Display verdict and test results
            break
        end
    end
```

## 8. Component Data Flow

```mermaid
graph LR
    subgraph "Page Component"
        PAGE[Problem Page]
    end
    
    subgraph "Custom Hooks"
        USE_PROBLEM[useProblemSolving]
        USE_AUTH[useAuth]
        USE_ERROR[useErrorHandler]
    end
    
    subgraph "Services"
        PROBLEM_SVC[ProblemService]
        SUBMISSION_SVC[SubmissionService]
    end
    
    subgraph "Global State"
        AUTH_STORE[AuthStore]
        PROBLEM_CACHE[ProblemCache]
    end
    
    subgraph "Local State"
        FORM_STATE[Form State]
        UI_STATE[UI State]
        EDITOR_STATE[Editor State]
    end
    
    subgraph "Child Components"
        CODE_EDITOR[CodeEditor]
        TEST_RESULTS[TestResults]
        PROBLEM_DESC[ProblemDescription]
    end
    
    %% Data Flow
    PAGE --> USE_PROBLEM
    PAGE --> USE_AUTH
    PAGE --> USE_ERROR
    
    USE_PROBLEM --> PROBLEM_SVC
    USE_PROBLEM --> SUBMISSION_SVC
    USE_AUTH --> AUTH_STORE
    
    PROBLEM_SVC --> PROBLEM_CACHE
    SUBMISSION_SVC --> PROBLEM_CACHE
    
    PAGE --> FORM_STATE
    PAGE --> UI_STATE
    
    PAGE --> CODE_EDITOR
    PAGE --> TEST_RESULTS
    PAGE --> PROBLEM_DESC
    
    CODE_EDITOR --> EDITOR_STATE
    CODE_EDITOR --> FORM_STATE
    
    TEST_RESULTS --> UI_STATE
    PROBLEM_DESC --> PROBLEM_CACHE
```

## 9. Error Handling Architecture

```mermaid
graph TB
    subgraph "Error Sources"
        API_ERROR[API Errors]
        NETWORK_ERROR[Network Errors]
        VALIDATION_ERROR[Validation Errors]
        AUTH_ERROR[Auth Errors]
        RUNTIME_ERROR[Runtime Errors]
    end
    
    subgraph "Error Boundaries"
        APP_BOUNDARY[App Error Boundary]
        ROUTE_BOUNDARY[Route Error Boundary]
        COMPONENT_BOUNDARY[Component Error Boundary]
    end
    
    subgraph "Error Handling Hooks"
        USE_ERROR[useErrorHandler]
        USE_TOAST[useToast]
        ERROR_SERVICE[ErrorService]
    end
    
    subgraph "Error Display"
        TOAST_MSG[Toast Messages]
        ERROR_PAGE[Error Page]
        INLINE_ERROR[Inline Errors]
        FALLBACK_UI[Fallback UI]
    end
    
    subgraph "Error Recovery"
        RETRY_LOGIC[Retry Logic]
        REFRESH_TOKEN[Token Refresh]
        FALLBACK_DATA[Fallback Data]
    end
    
    %% Error Flow
    API_ERROR --> USE_ERROR
    NETWORK_ERROR --> USE_ERROR
    VALIDATION_ERROR --> USE_ERROR
    AUTH_ERROR --> USE_ERROR
    RUNTIME_ERROR --> APP_BOUNDARY
    
    APP_BOUNDARY --> ERROR_PAGE
    ROUTE_BOUNDARY --> FALLBACK_UI
    COMPONENT_BOUNDARY --> FALLBACK_UI
    
    USE_ERROR --> ERROR_SERVICE
    ERROR_SERVICE --> USE_TOAST
    USE_TOAST --> TOAST_MSG
    
    USE_ERROR --> RETRY_LOGIC
    AUTH_ERROR --> REFRESH_TOKEN
    API_ERROR --> FALLBACK_DATA
    
    ERROR_SERVICE --> INLINE_ERROR
    RETRY_LOGIC --> API_ERROR
```

## 10. Responsive Design Architecture

```mermaid
graph TB
    subgraph "Breakpoint System"
        MOBILE[Mobile: 0-768px]
        TABLET[Tablet: 768-1024px]
        DESKTOP[Desktop: 1024px+]
    end
    
    subgraph "Layout Components"
        RESPONSIVE_LAYOUT[ResponsiveLayout]
        GRID_SYSTEM[Grid System]
        FLEX_COMPONENTS[Flex Components]
    end
    
    subgraph "Adaptive Features"
        MOBILE_NAV[Mobile Navigation]
        DRAWER_MENU[Drawer Menu]
        COLLAPSIBLE[Collapsible Sections]
        RESPONSIVE_TABLES[Responsive Tables]
    end
    
    subgraph "Content Adaptation"
        TRUNCATED_TEXT[Truncated Text]
        STACKED_LAYOUT[Stacked Layout]
        HORIZONTAL_SCROLL[Horizontal Scroll]
        MODAL_TO_DRAWER[Modal to Drawer]
    end
    
    subgraph "CSS Framework"
        TAILWIND[Tailwind CSS]
        RESPONSIVE_UTILS[Responsive Utilities]
        CUSTOM_CSS[Custom CSS]
    end
    
    %% Relationships
    MOBILE --> MOBILE_NAV
    MOBILE --> DRAWER_MENU
    MOBILE --> STACKED_LAYOUT
    
    TABLET --> COLLAPSIBLE
    TABLET --> RESPONSIVE_TABLES
    TABLET --> HORIZONTAL_SCROLL
    
    DESKTOP --> GRID_SYSTEM
    DESKTOP --> FLEX_COMPONENTS
    
    RESPONSIVE_LAYOUT --> TAILWIND
    GRID_SYSTEM --> RESPONSIVE_UTILS
    ADAPTIVE_FEATURES --> CUSTOM_CSS
```
