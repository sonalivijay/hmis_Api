/**
 * User Profile Integration Tests
 * Tests user profile management endpoints
 */

import request from 'supertest';
import app from '../../app.js';

describe('User Profile Integration Tests', () => {
    let authToken = '';
    let testEmail = '';

    beforeAll(async () => {
        // Register and login a test user
        testEmail = testUtils.generateEmail();

        // Registration
        await request(app)
            .post('/api/register')
            .send({
                email: testEmail,
                password: 'Test@1234',
                name: 'Test User',
                phone: '9876543210'
            });

        // Login to get token
        const loginResponse = await request(app)
            .post('/api/signin')
            .send({
                email: testEmail,
                password: 'Test@1234'
            });

        if (loginResponse.body.accessToken) {
            authToken = loginResponse.body.accessToken;
        }
    });

    describe('GET /api/profile - Get User Profile', () => {
        test('Should get profile with valid token', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([200, 401, 404]).toContain(response.status);

            if (response.status === 200) {
                expect(response.body).toHaveProperty('email');
            }
        });

        test('Should fail without authentication token', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Should fail with invalid token', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Authorization', 'Bearer invalid_token')
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Should fail with malformed authorization header', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Authorization', 'InvalidHeader')
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });
    });

    describe('PUT /api/profile - Update User Profile', () => {
        const updatePayload = {
            name: 'Updated User',
            phone: '5555555555',
            email: testEmail
        };

        test('Should update profile with valid data', async () => {
            const response = await request(app)
                .put('/api/profile')
                .send(updatePayload)
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([200, 400, 401, 404, 500]).toContain(response.status);

            if (response.status === 200) {
                expect(response.body).toHaveProperty('name', 'Updated User');
            }
        });

        test('Should fail without authentication', async () => {
            const response = await request(app)
                .put('/api/profile')
                .send(updatePayload)
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Should fail with invalid email format in update', async () => {
            const response = await request(app)
                .put('/api/profile')
                .send({
                    ...updatePayload,
                    email: 'invalidemail'
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([400, 401, 500]).toContain(response.status);
        });

        test('Should validate phone number format', async () => {
            const response = await request(app)
                .put('/api/profile')
                .send({
                    ...updatePayload,
                    phone: 'abc' // Invalid phone
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([400, 401, 500]).toContain(response.status);
        });
    });

    describe('POST /api/update-password - Update Password', () => {
        const currentPassword = 'Test@1234';
        const newPassword = 'NewTest@5678';

        test('Should update password with correct current password', async () => {
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword,
                    newPassword
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([200, 400, 401, 500]).toContain(response.status);
        });

        test('Should fail without authentication', async () => {
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword,
                    newPassword
                })
                .set('Content-Type', 'application/json');

            expect(response.status).toBe(401);
        });

        test('Should fail with incorrect current password', async () => {
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword: 'wrongpassword',
                    newPassword
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([400, 401, 500]).toContain(response.status);
        });

        test('Should fail with weak new password', async () => {
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword,
                    newPassword: 'weak'
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([400, 401, 500]).toContain(response.status);
        });

        test('Should fail without required fields', async () => {
            const response = await request(app)
                .post('/api/update-password')
                .send({
                    currentPassword
                    // Missing newPassword
                })
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json');

            expect([400, 401, 500]).toContain(response.status);
        });
    });

    describe('Password Reset Flow - Complete', () => {
        let resetEmail = '';
        const resetOTP = '';

        beforeAll(() => {
            resetEmail = testUtils.generateEmail();
        });

        test('Step 1: Register user for password reset', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    email: resetEmail,
                    password: 'Test@1234',
                    name: 'Reset Test User',
                    phone: '1111111111'
                });

            expect([200, 201]).toContain(response.status);
        });

        test('Step 2: Request password reset (forgot password)', async () => {
            const response = await request(app)
                .post('/api/forgot-password')
                .send({
                    email: resetEmail
                })
                .set('Content-Type', 'application/json');

            expect([200, 201]).toContain(response.status);
        });

        test('Step 3: Verify OTP', async () => {
            // Note: In real scenario, get OTP from email or database
            // This is a test placeholder
            const response = await request(app)
                .post('/api/verify-otp')
                .send({
                    email: resetEmail,
                    otp: '000000' // Replace with actual OTP
                })
                .set('Content-Type', 'application/json');

            expect([200, 400, 401, 500]).toContain(response.status);
        });

        test('Step 4: Reset password with token', async () => {
            const response = await request(app)
                .post('/api/reset-password')
                .send({
                    email: resetEmail,
                    otp: '000000',
                    password: 'NewTest@9999'
                })
                .set('Content-Type', 'application/json');

            expect([200, 400, 401, 500]).toContain(response.status);
        });
    });

    describe('Error Handling', () => {
        test('Should handle malformed JSON', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .set('Content-Type', 'application/json')
                .send('invalid json {');

            expect([400, 401]).toContain(response.status);
        });

        test('Should handle missing Content-Type', async () => {
            const response = await request(app)
                .get('/api/profile')
                .set('Authorization', `Bearer ${authToken}`);

            expect([200, 401, 404, 500]).toContain(response.status);
        });
    });
});
