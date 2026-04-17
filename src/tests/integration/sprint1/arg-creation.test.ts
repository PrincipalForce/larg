import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../../server';
import { setupTestDatabase, cleanupTestDatabase, prisma } from '../../setup/test-setup';

describe('Sprint 1 - Creator Registration and ARG Creation (UAT-001)', () => {
  let accessToken: string;
  let userId: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupTestDatabase();
    
    // UAT-001 Step 1: Register new creator account
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'creator@example.com',
        password: 'password123',
        role: 'CREATOR'
      })
      .expect(201);

    accessToken = registerResponse.body.data.accessToken;
    userId = registerResponse.body.data.user.id;
  });

  it('should complete full ARG creation flow', async () => {
    // UAT-001 Step 2: Login with credentials (already done in beforeEach)
    expect(accessToken).toBeDefined();

    // UAT-001 Step 3: Create new ARG experience
    const createARGResponse = await request(app)
      .post('/api/arg-experiences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Mystery of the Lost City',
        description: 'An immersive ARG experience set in an ancient lost civilization',
        isPublic: true,
        settings: {
          difficulty: 'medium',
          estimatedDuration: '2-4 hours'
        }
      })
      .expect(201);

    expect(createARGResponse.body.success).toBe(true);
    expect(createARGResponse.body.data).toMatchObject({
      title: 'Mystery of the Lost City',
      description: 'An immersive ARG experience set in an ancient lost civilization',
      creatorId: userId,
      status: 'DRAFT',
      isPublic: true
    });

    const argId = createARGResponse.body.data.id;

    // UAT-001 Step 4: Add title and description (already done above)
    // UAT-001 Step 5: Save as draft
    const listResponse = await request(app)
      .get('/api/arg-experiences')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    // Expected: ARG experience created and listed in creator dashboard
    expect(listResponse.body.success).toBe(true);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].id).toBe(argId);
    expect(listResponse.body.data[0].status).toBe('DRAFT');
  });

  it('should validate required fields for ARG creation', async () => {
    const invalidResponse = await request(app)
      .post('/api/arg-experiences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: '',
        description: ''
      })
      .expect(400);

    expect(invalidResponse.body.success).toBe(false);
    expect(invalidResponse.body.error).toBe('Validation failed');
  });

  it('should allow updating ARG after creation', async () => {
    // Create ARG
    const createResponse = await request(app)
      .post('/api/arg-experiences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Original Title',
        description: 'Original description'
      })
      .expect(201);

    const argId = createResponse.body.data.id;

    // Update ARG
    const updateResponse = await request(app)
      .put(`/api/arg-experiences/${argId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Updated Title',
        description: 'Updated description with more details'
      })
      .expect(200);

    expect(updateResponse.body.data.title).toBe('Updated Title');
    expect(updateResponse.body.data.description).toBe('Updated description with more details');
  });
});
