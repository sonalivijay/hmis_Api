/**
 * Authentication Integration Tests
 * Tests user authentication flow including login, registration, and password reset
 */

import request from 'supertest';
import app from '../../app.js';

describe('User Authentication Integration Tests', () => {
    let testEmail = '';
    let testPassword = 'Test@1234';
    let authToken = '';
    const userId = '';

    beforeAll(() => {
        testEmail = testUtils.generateEmail();
    });

    describe('POST /api/register - User Registration', () => {
        test('Should register new user successfully', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    email: testEmail,
                    password: testPassword,
                    name: 'Test User',
                    phone: '9876543210',
                    role: 'user'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('email');
            expect(response.body.email).toBe(testEmail);
        });

        test('Should fail registration with duplicate email', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    email: testEmail,
                    password: testPassword,
                    name: 'Another User',
                    phone: '1234567890',
                    role: 'user'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(400);
        });

        test('Should fail with missing required fields', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    email: testEmail,
                    password: testPassword
                    // Missing name and phone
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        test('Should fail with invalid email format', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    email: 'invalidemail',
                    password: testPassword,
                    name: 'Test User',
                    phone: '9876543210'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(400);
        });

        test('Should fail with weak password', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    email: testUtils.generateEmail(),
                    password: 'weak',
                    name: 'Test User',
                    phone: '9876543210'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(400);
        });
    });

    describe('POST /api/signin - User Login', () => {
        test('Should login with correct credentials', async () => {
            const response = await request(app)
                .post('/api/signin')
                .send({
                    email: testEmail,
                    password: testPassword
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('accessToken');
            authToken = response.body.accessToken;
        });

        test('Should fail with incorrect password', async () => {
            const response = await request(app)
                .post('/api/signin')
                .send({
                    email: testEmail,
                    password: 'wrongpassword'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Should fail with non-existent email', async () => {
            const response = await request(app)
                .post('/api/signin')
                .send({
                    email: 'nonexistent@example.com',
                    password: testPassword
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Should fail with missing credentials', async () => {
            const response = await request(app)
                .post('/api/signin')
                .send({
                    email: testEmail
                    // Missing password
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(400);
        });
    });

    describe('POST /api/forgot-password - Password Reset Request', () => {
        test('Should send OTP to registered email', async () => {
            const response = await request(app)
                .post('/api/forgot-password')
                .send({
                    email: testEmail
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('message');
        });

        test('Should fail with non-existent email', async () => {
            const response = await request(app)
                .post('/api/forgot-password')
                .send({
                    email: 'nonexistent@example.com'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(404);
        });

        test('Should fail with invalid email format', async () => {
            const response = await request(app)
                .post('/api/forgot-password')
                .send({
                    email: 'invalidemail'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(400);
        });
    });

    describe('POST /api/update-password - Update Password (Authenticated)', () => {
        test('Should update password with valid token', async () => {
            const newPassword = 'NewTest@5678';
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword: testPassword,
                    newPassword
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(200);

            // Update test password for next tests
            testPassword = newPassword;
        });

        test('Should fail without authentication token', async () => {
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword: testPassword,
                    newPassword: 'NewTest@9999'
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Should fail with wrong current password', async () => {
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword: 'wrongpassword',
                    newPassword: 'NewTest@9999'
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });
    });

    describe('Unauthorized Access Tests', () => {
        test('Protected endpoints should reject invalid token', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Authorization', 'Bearer invalid_token')
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Protected endpoints should reject missing token', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Protected endpoints should work with valid token', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([200, 404]).toContain(response.status);
        });
    });
});
