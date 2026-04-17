import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../../server';
import { setupTestDatabase, cleanupTestDatabase, prisma } from '../../setup/test-setup';

describe('Sprint 1 - Authentication Flow (UAT-003)', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupTestDatabase();
  });

  it('should enforce authentication on protected endpoints', async () => {
    // UAT-003 Step 1: Attempt to access protected endpoint
    const response = await request(app)
      .get('/api/arg-experiences')
      .expect(401);

    expect(response.body).toEqual({
      success: false,
      error: 'Access token required'
    });
  });

  it('should allow access after successful authentication', async () => {
    // Register a new user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        role: 'CREATOR'
      })
      .expect(201);

    expect(registerResponse.body.success).toBe(true);
    expect(registerResponse.body.data).toHaveProperty('accessToken');
    expect(registerResponse.body.data).toHaveProperty('user');

    const { accessToken } = registerResponse.body.data;

    // UAT-003 Step 2: Login with credentials (already done via register)
    // UAT-003 Step 3: Access same endpoint with JWT token
    const protectedResponse = await request(app)
      .get('/api/arg-experiences')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(protectedResponse.body.success).toBe(true);
    expect(protectedResponse.body.data).toBeInstanceOf(Array);
  });

  it('should handle login flow correctly', async () => {
    // First register a user
    await request(app)
      .post('/api/auth/register')
      .send({
        email: 'login-test@example.com',
        password: 'password123',
        role: 'CREATOR'
      })
      .expect(201);

    // Then login with those credentials
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login-test@example.com',
        password: 'password123'
      })
      .expect(200);

    expect(loginResponse.body.success).toBe(true);
    expect(loginResponse.body.data).toHaveProperty('accessToken');
    expect(loginResponse.body.data.user.email).toBe('login-test@example.com');

    // Use the token to access protected endpoint
    const { accessToken } = loginResponse.body.data;
    await request(app)
      .get('/api/arg-experiences')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
  });

  it('should reject invalid credentials', async () => {
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'nonexistent@example.com',
        password: 'wrongpassword'
      })
      .expect(401);

    expect(loginResponse.body.success).toBe(false);
    expect(loginResponse.body.error).toBe('Invalid credentials');
  });
});
