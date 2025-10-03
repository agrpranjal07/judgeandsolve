# API Documentation

## Final API Design Goals

### Base URLs (Target)
- **Development**: `http://localhost:4000/api/v1`
- **Staging**: `https://staging-api.judgeandsolve.me/api/v1`
- **Production**: `https://api.judgeandsolve.me/api/v1`

## Authentication Strategy

JWT-based authentication with OAuth integration for production.

### Headers (Standard)
```http
Authorization: Bearer <your-jwt-token>
Content-Type: application/json
X-API-Version: v1
```

### Authentication Flow Goals
1. **JWT Authentication**: Primary authentication method
2. **OAuth Integration**: GitHub and Google social login
3. **Refresh Token Rotation**: Enhanced security for long sessions  
4. **Rate Limiting**: Per-user and per-endpoint limits

## Core API Endpoints (Current Implementation)

### Authentication Endpoints

#### Register User (Implemented)
```http
POST /api/v1/auth/signup
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com", 
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "username": "johndoe",
      "email": "john@example.com",
      "role": "User"
    },
    "tokens": {
      "accessToken": "jwt-access-token",
      "refreshToken": "jwt-refresh-token"
    }
  }
}
```

#### OAuth Login (Implementation Goal)
```http
# Social authentication endpoints
GET /api/v1/auth/github    # Redirect to GitHub OAuth
GET /api/v1/auth/google    # Redirect to Google OAuth

# OAuth callback handling (needs completion)
GET /api/v1/auth/github/callback
GET /api/v1/auth/google/callback
```

### API Enhancement Goals

#### Rate Limiting (Planned)
```http
# Rate limit headers to be implemented
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999  
X-RateLimit-Reset: 1640995200
```

#### Error Response Standardization (Current)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "email",
      "reason": "Invalid email format"
    }
  }
}
```

#### Pagination (Target Implementation)
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "pages": 5
  }
}
```

## Problem Management API (Implemented)

#### Get Problems
```http
GET /api/v1/problems?difficulty=Easy&tag=array&page=1&limit=20
```

#### Get Problem Details  
```http
GET /api/v1/problems/:id
```

#### Submit Solution
```http
POST /api/v1/submissions
Content-Type: application/json

{
  "problemId": "problem-uuid",
  "code": "def solution():\n    return []",
  "language": "python"
}
```

## Judge Service Architecture

### Asynchronous Processing with BullMQ

The judge service uses BullMQ for reliable, asynchronous code execution:

```
POST /api/v1/submissions → BullMQ Queue → Judge Worker → Judge Service
                            ↓              ↓             ↓
                    Job Created     Job Processing    Code Execution
                       Status         Real-time        Results
                      "Pending"        Progress        Returned
```

#### Submit Code (Asynchronous)
```http
POST /api/v1/submissions
Authorization: Bearer <token>
Content-Type: application/json

{
  "problemId": "problem-uuid",
  "language": "python", 
  "code": "def solution():\n    return 'Hello World'"
}
```

**Immediate Response:**
```json
{
  "success": true,
  "data": {
    "submission": {
      "id": "submission-uuid",
      "problemId": "problem-uuid", 
      "userId": "user-uuid",
      "language": "python",
      "code": "...",
      "status": "Pending", 
      "queuePosition": 3,
      "createdAt": "2025-09-25T10:30:00Z"
    }
  }
}
```

#### Judge Service API (Internal)

*Note: This endpoint is called internally by BullMQ workers, not directly by clients.*

```http
POST /judge
Content-Type: application/json

{
  "submissionId": "uuid",
  "code": "user code here", 
  "language": "python",
  "testcases": [...],
  "timeLimit": 1000,
  "memoryLimit": 256
}
```

## Future API Enhancements

### Real-time Features (Planned)
- WebSocket endpoints for live submission status updates
- Server-sent events for notifications  
- Real-time leaderboards and contests

### Queue Management & Monitoring
- **BullMQ Dashboard**: Available at `/admin/queues` for monitoring job processing
- **Queue Statistics API**: Job completion rates, average processing time
- **Priority Queue Management**: Premium user priority settings

### Advanced Analytics API (Planned)  
- User performance metrics
- Problem difficulty analysis
- Platform usage statistics

### Admin API (Planned)
- User management endpoints
- Problem moderation tools
- System health monitoring
- Queue management and job retry controls

---

**API Status**: Core functionality complete, OAuth and advanced features planned
**Documentation**: Auto-generated OpenAPI spec planned for Phase 2

### Problems

#### Get All Problems
```http
GET /api/v1/problems?page=1&limit=20&difficulty=Easy&tags=array,string
```

**Response:**
```json
{
  "success": true,
  "data": {
    "problems": [
      {
        "id": "uuid",
        "title": "Two Sum",
        "difficulty": "Easy",
        "tags": ["array", "hash-table"],
        "description": "...",
        "sampleInput": "...",
        "sampleOutput": "..."
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalItems": 95,
      "hasNextPage": true,
      "hasPreviousPage": false
    }
  }
}
```

#### Get Problem by ID
```http
GET /api/v1/problems/:id
```

#### Create Problem (Admin only)
```http
POST /api/v1/problems
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "title": "New Problem",
  "description": "Problem description...",
  "difficulty": "Medium",
  "sampleInput": "input example",
  "sampleOutput": "output example",
  "tags": ["array", "dynamic-programming"]
}
```

#### Update Problem (Admin only)
```http
PUT /api/v1/problems/:id
Authorization: Bearer <admin-token>
```

#### Delete Problem (Admin only)
```http
DELETE /api/v1/problems/:id
Authorization: Bearer <admin-token>
```

### Submissions

#### Submit Code
```http
POST /api/v1/submissions
Authorization: Bearer <token>
Content-Type: application/json

{
  "problemId": "problem-uuid",
  "language": "python",
  "code": "def solution():\n    return 'Hello World'"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "submission": {
      "id": "submission-uuid",
      "problemId": "problem-uuid",
      "userId": "user-uuid",
      "language": "python",
      "code": "...",
      "status": "Pending",
      "createdAt": "2025-09-25T10:30:00Z"
    }
  }
}
```

#### Get Submission Status (Polling)
```http
GET /api/v1/submissions/:id
Authorization: Bearer <token>
```

**Response (Processing):**
```json
{
  "success": true,
  "data": {
    "submission": {
      "id": "submission-uuid",
      "status": "Running",
      "progress": {
        "testCasesCompleted": 3,
        "totalTestCases": 10,
        "currentTestCase": "Basic test case #4"
      },
      "queuePosition": 0,
      "processingStartedAt": "2025-09-25T10:30:15Z"
    }
  }
}
```

**Response (Completed):**
```json
{
  "success": true,
  "data": {
    "submission": {
      "id": "submission-uuid",
      "status": "Accepted",
      "verdict": "Accepted",
      "executionTime": 245,
      "memoryUsed": 1024,
      "completedAt": "2025-09-25T10:30:45Z",
      "testCaseResults": [
        {
          "testcaseId": "tc1",
          "status": "Passed",
          "executionTime": 120,
          "memoryUsed": 512,
          "output": "expected output"
        }
      ]
      ]
    }
  }
}
```

#### Get User Submissions
```http
GET /api/v1/submissions/user/me?page=1&limit=20
Authorization: Bearer <token>
```

### Test Cases

#### Get Problem Test Cases (Sample only for users)
```http
GET /api/v1/problems/:problemId/testcases
Authorization: Bearer <token>
```

#### Create Test Case (Admin only)  
```http
POST /api/v1/problems/:problemId/testcases
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "input": "test input",
  "expectedOutput": "expected output",
  "isSample": true
}
```

### Tags

#### Get All Tags
```http
GET /api/v1/tags
```

#### Create Tag (Admin only)
```http
POST /api/v1/tags
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "name": "dynamic-programming",
  "description": "Problems involving dynamic programming"
}
```

### Statistics

#### Get User Statistics
```http
GET /api/v1/stats/user/:userId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalSubmissions": 45,
      "acceptedSubmissions": 32,
      "totalProblems": 25,
      "easyProblems": 15,
      "mediumProblems": 8,
      "hardProblems": 2,
      "acceptanceRate": 71.1,
      "ranking": 156
    }
  }
}
```

#### Get Leaderboard
```http
GET /api/v1/stats/leaderboard?page=1&limit=50
```

#### Get Platform Statistics
```http
GET /api/v1/stats/platform
```

### Admin Panel

#### Get All Users (Admin only)
```http
GET /api/v1/admin/users?page=1&limit=50
Authorization: Bearer <admin-token>
```

#### Update User Role (Admin only)
```http
PUT /api/v1/admin/users/:userId/role
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "role": "Moderator"
}
```

#### Get Platform Analytics (Admin only)
```http
GET /api/v1/admin/analytics
Authorization: Bearer <admin-token>
```

### AI Reviews

#### Get AI Review for Submission
```http
GET /api/v1/ai/reviews/:submissionId
Authorization: Bearer <token>
```

#### Request AI Review
```http
POST /api/v1/ai/reviews
Authorization: Bearer <token>
Content-Type: application/json

{
  "submissionId": "submission-uuid"
}
```

## Error Responses

All API endpoints return errors in the following format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input provided",
    "details": {
      "field": "email",
      "message": "Invalid email format"
    }
  }
}
```

### Common Error Codes

- `VALIDATION_ERROR` (400): Invalid input data
- `UNAUTHORIZED` (401): Missing or invalid authentication
- `FORBIDDEN` (403): Insufficient permissions
- `NOT_FOUND` (404): Resource not found
- `CONFLICT` (409): Resource already exists
- `INTERNAL_SERVER_ERROR` (500): Server error

## Rate Limiting

- **Authentication endpoints**: 5 requests per minute
- **Submission endpoints**: 10 requests per minute  
- **General API**: 100 requests per minute
- **Admin endpoints**: 200 requests per minute

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1632150000
```

## WebSocket Events (Planned)

For real-time updates on submissions:

```javascript
// Connect to WebSocket
const socket = io('ws://localhost:4000');

// Listen for submission updates
socket.on('submission-update', (data) => {
  console.log('Submission status:', data.status);
});

// Subscribe to submission updates
socket.emit('subscribe-submission', { submissionId: 'uuid' });
```
