# Server Architecture Tests Documentation

## Test Structure

```
__tests__/
├── unit/                    # Unit tests for individual components
│   ├── errors.test.ts      # Error classes and handling
│   ├── dto.test.ts         # Data validation and DTOs
│   └── errorHandler.test.ts # Error middleware
├── integration/            # Integration tests for full workflows
│   ├── auth.test.ts        # Existing auth tests
│   └── auth.improved.test.ts # New architecture tests
└── utils/                  # Test utilities and setup
    └── testSetup.ts        # Database setup and helpers
```

## Test Categories

### 1. **Unit Tests**

#### Error Handling (`errors.test.ts`)
- Tests all custom error classes (AppError, ValidationError, etc.)
- Verifies proper error inheritance and properties
- Ensures error context and stack traces work correctly

#### DTO Validation (`dto.test.ts`)
- Tests input validation for authentication and problems
- Verifies sanitization of user input
- Tests edge cases and validation rules
- Ensures proper error messages for validation failures

#### Error Handler Middleware (`errorHandler.test.ts`)
- Tests error middleware functionality
- Verifies proper error response formatting
- Tests async error catching
- Ensures proper logging and context

### 2. **Integration Tests**

#### Improved Auth Controller (`auth.improved.test.ts`)
- Tests complete authentication flow with new architecture
- Verifies DTO validation integration
- Tests error handling in real scenarios
- Ensures backward compatibility
- Tests security improvements (cookies, headers)

## Test Database Setup

### Docker Test Environment
```bash
# Start test database
npm run test:db:up

# Run tests
npm run test

# Stop test database
npm run test:db:down

# Full test cycle
npm run test:full
```

### Test Database Configuration
- **Database**: PostgreSQL 15 on port 5433
- **Redis**: Redis 7 on port 6380
- **Environment**: Isolated test environment
- **Data**: Cleaned between tests

## Running Tests

### Individual Test Categories
```bash
# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Specific Test Files
```bash
# Run specific test file
npx jest __tests__/unit/errors.test.ts

# Run tests matching pattern
npx jest --testNamePattern="should validate"
```

## Test Data and Fixtures

### Test User Creation
```typescript
const testUser = await TestSetup.createTestUser({
  email: 'test@example.com',
  password: await bcrypt.hash('Password123', 10),
  username: 'testuser'
});
```

### Test Problem Creation
```typescript
const testProblem = await TestSetup.createTestProblem({
  title: 'Test Problem',
  difficulty: 'easy',
  category: 'array'
});
```

## Test Coverage Areas

### ✅ Implemented Tests

1. **Error System**
   - All custom error classes
   - Error inheritance and properties
   - Error context and logging

2. **Input Validation**
   - Email format validation
   - Password strength checking
   - Input sanitization
   - Validation error aggregation

3. **Authentication Flow**
   - User registration with validation
   - Login with error handling
   - Token generation and cookies
   - Logout functionality

4. **Middleware Integration**
   - Validation middleware chaining
   - Error handling middleware
   - Async error catching

5. **Security Features**
   - Input sanitization
   - Secure cookie configuration
   - Password safety checks

### 🚧 Future Test Additions

1. **Problem Management**
   - Problem CRUD operations
   - Test case management
   - Submission handling

2. **Authorization**
   - Role-based access control
   - Permission checking
   - Protected routes

3. **Performance**
   - Load testing
   - Concurrent request handling
   - Database query optimization

## Test Environment Best Practices

### Database Management
- Each test file gets clean database state
- Transactions rolled back after each test
- No test pollution between files
- Realistic test data creation

### Mock Strategy
- Real database for integration tests
- Mocked external services
- Controlled test environment
- Consistent test data

### Error Testing
- Both happy path and error scenarios
- Edge cases and boundary conditions
- Invalid input handling
- Network and database errors

## Continuous Integration

### Pre-commit Hooks
```bash
# Lint and test before commit
npm run lint && npm run test:unit
```

### CI Pipeline Steps
1. Start test database
2. Run unit tests
3. Run integration tests
4. Generate coverage report
5. Clean up test environment

## Test Debugging

### Debug Individual Tests
```bash
# Debug with inspector
node --inspect-brk node_modules/.bin/jest __tests__/unit/errors.test.ts --runInBand

# Verbose output
npm run test -- --verbose

# See database logs
npm run test:db:logs
```

### Common Issues
- Database connection timeouts → Check Docker container health
- Test isolation failures → Verify database cleanup
- Module resolution errors → Check import paths and file extensions

## Architecture Testing Benefits

### Validation Testing
- Ensures robust input validation
- Catches validation bypasses
- Tests error message quality
- Verifies sanitization effectiveness

### Error Handling Testing
- Consistent error responses
- Proper error logging
- Context preservation
- Development vs production modes

### Integration Testing
- End-to-end workflow validation
- Middleware chain testing
- Real database interactions
- Security feature verification

### Regression Prevention
- Backward compatibility checks
- API contract preservation
- Response format consistency
- Security regression detection
