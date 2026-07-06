# Testing Setup for DHS API

This directory contains comprehensive test files for the DHS API. Follow the steps below to set up and run tests.

## Quick Start

### 1. Install Dependencies
```bash
npm install
npm install --save-dev jest supertest
```

### 2. Create Test Environment File
Copy `.env.example` and create `.env.test`:
```bash
cp .env.example .env.test
```

### 3. Configure .env.test
Update the following variables:
```
NODE_ENV=test
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=dhs_api_test
PORT=3001
JWT_SECRET=test_secret_key
```

### 4. Initialize Test Database
```bash
# Create test database
createdb dhs_api_test

# Connect and initialize
psql dhs_api_test -U postgres
```

### 5. Run Tests
```bash
# Run all tests
npm test

# Run with watch mode
npm test:watch

# Run with coverage report
npm test:coverage

# Run only integration tests
npm test:integration

# Run only unit tests
npm test:unit
```

---

## Test Files Structure

```
tests/
├── setup.js                          # Global test setup and utilities
├── integration/
│   ├── auth.integration.test.js      # Authentication tests
│   ├── user.integration.test.js      # User profile tests
│   └── facilities.integration.test.js # Facilities tests
└── fixtures/
    ├── users.json                    # Sample user data
    ├── facilities.json               # Sample facility data
    └── requests.json                 # Sample request payloads
```

---

## Available Test Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run all tests once |
| `npm test:watch` | Run tests in watch mode (re-run on file changes) |
| `npm test:coverage` | Run tests with coverage report |
| `npm test:integration` | Run only integration tests |
| `npm test:unit` | Run only unit tests |

---

## Test Coverage

### Authentication Tests (`auth.integration.test.js`)
- ✓ User Registration
- ✓ User Login
- ✓ Password Reset Flow
- ✓ Token Validation
- ✓ Unauthorized Access Handling

### User Profile Tests (`user.integration.test.js`)
- ✓ Get User Profile
- ✓ Update User Profile
- ✓ Update Password
- ✓ Complete Password Reset Flow
- ✓ Error Handling

### Facilities Tests (`facilities.integration.test.js`)
- ✓ Get Facility List
- ✓ Get Drug/Equipment List
- ✓ Get OPD/IPD Reports
- ✓ Create Physical Infrastructure Reports
- ✓ Create HR Department Reports
- ✓ Query Validation
- ✓ Authentication Requirements

---

## Manual Testing with Postman

### Import Collection
1. Open Postman
2. Click "Import"
3. Select `DHS_API_Tests.postman_collection.json`
4. Configure environment variables
5. Start testing!

See [POSTMAN_COLLECTION_INSTRUCTIONS.md](../POSTMAN_COLLECTION_INSTRUCTIONS.md) for detailed guide.

---

## Global Test Utilities

The test setup (`tests/setup.js`) provides global utilities available in all tests:

```javascript
// Generate random email
testUtils.generateEmail() 
// Returns: "test_1716800000000@example.com"

// Generate strong password
testUtils.generatePassword()
// Returns: "Test@1234"

// Generate UUID
testUtils.generateUUID()

// Wait for time
testUtils.wait(1000) // Wait 1 second

// Sample data
testUtils.sampleUser
testUtils.sampleFacility
testUtils.samplePhysicalInfra
testUtils.sampleHRDepartment
```

### Using Utilities in Tests

```javascript
describe('User Tests', () => {
  test('should register user', async () => {
    const email = testUtils.generateEmail();
    const password = testUtils.generatePassword();
    
    const response = await request(app)
      .post('/api/register')
      .send({
        email,
        password,
        name: 'Test User',
        phone: '9876543210'
      });
    
    expect(response.status).toBe(200);
  });
});
```

---

## Environment Variables

### Development (.env)
```
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=password
DB_NAME=dhs_api
PORT=3000
JWT_SECRET=dev_secret_key
```

### Testing (.env.test)
```
NODE_ENV=test
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=password
DB_NAME=dhs_api_test
PORT=3001
JWT_SECRET=test_secret_key
```

---

## Running Tests in CI/CD

### GitHub Actions Example
Create `.github/workflows/test.yml`:

```yaml
name: API Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:13
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '16'
      - run: npm install
      - run: npm test
```

---

## Test Reports

### Generate Coverage Report
```bash
npm test:coverage
```

This creates a `coverage/` directory with:
- `lcov-report/index.html` - HTML coverage report
- `coverage.json` - JSON coverage data

### View HTML Report
```bash
open coverage/lcov-report/index.html
```

---

## Debugging Tests

### Run with Debug Output
```bash
NODE_DEBUG=* npm test
```

### Run Single Test File
```bash
npm test -- tests/integration/auth.integration.test.js
```

### Run Tests Matching Pattern
```bash
npm test -- --testNamePattern="should login"
```

### Debug in VS Code
1. Add breakpoint in test file
2. Run: `node --inspect-brk node_modules/.bin/jest --runInBand`
3. Open `chrome://inspect` in Chrome
4. Click "Inspect" on the Node process

---

## Common Issues & Solutions

### Issue: Cannot find module 'jest'
**Solution:**
```bash
npm install --save-dev jest
```

### Issue: Database connection refused
**Solution:**
```bash
# Check PostgreSQL is running
psql -U postgres -c "SELECT 1"

# Create test database
createdb dhs_api_test
```

### Issue: Port already in use
**Solution:**
```bash
# Kill process on port 3001
lsof -ti :3001 | xargs kill -9

# Or use different port
PORT=3002 npm test
```

### Issue: Tests timeout
**Solution:** In `package.json`, increase timeout:
```json
"jest": {
  "testTimeout": 20000
}
```

### Issue: Module import errors
**Solution:** Ensure `"type": "module"` in package.json and use `.js` extensions

---

## Best Practices

1. **Organize tests by feature** - Group related tests together
2. **Use descriptive names** - Test names should explain what's being tested
3. **One assertion per test** - Each test should verify one behavior
4. **Use fixtures** - Store test data in separate files
5. **Clean up** - Reset database state between tests
6. **Mock external services** - Don't make real API calls
7. **Test error cases** - Verify error handling
8. **Keep tests independent** - One test shouldn't affect another

---

## Writing New Tests

### Test Template
```javascript
/**
 * Feature Tests
 * Description of what's being tested
 */

import request from 'supertest';
import app from '../../app.js';

describe('Feature Name', () => {
  let testData;

  beforeAll(async () => {
    // Setup test data
    testData = { ... };
  });

  afterAll(async () => {
    // Cleanup
  });

  describe('Specific Functionality', () => {
    test('should do something', async () => {
      const response = await request(app)
        .post('/api/endpoint')
        .send(testData);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('key');
    });
  });
});
```

---

## Support & Documentation

- [Jest Documentation](https://jestjs.io/)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [API Documentation](../API_TESTING_GUIDE.md)
- [Postman Guide](../POSTMAN_COLLECTION_INSTRUCTIONS.md)

---

**Last Updated:** May 2026
