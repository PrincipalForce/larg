import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../../server';
import { setupTestDatabase, cleanupTestDatabase, createTestUser, createTestARG, prisma } from '../../setup/test-setup';

describe('Sprint 1 - Narrative Node Management (UAT-002)', () => {
  let accessToken: string;
  let user: any;
  let argExperience: any;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupTestDatabase();
    
    // Setup test data
    user = await createTestUser({ role: 'CREATOR' });
    argExperience = await createTestARG(user.id);

    // Get access token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: 'password123'
      });
    
    accessToken = loginResponse.body.data.accessToken;
  });

  it('should complete narrative node creation flow', async () => {
    // UAT-002 Step 1: Open ARG experience (verify access)
    const argResponse = await request(app)
      .get(`/api/arg-experiences/${argExperience.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(argResponse.body.data.id).toBe(argExperience.id);

    // UAT-002 Step 2: Create new narrative node
    // UAT-002 Step 3: Set node type to 'website'
    const createNodeResponse = await request(app)
      .post(`/api/arg-experiences/${argExperience.id}/narrative/nodes`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        nodeType: 'WEBSITE',
        title: 'Mysterious Website Portal',
        content: {
          url: 'https://mysterious-portal.example.com',
          description: 'A cryptic website with hidden clues',
          requiredActions: ['find_hidden_code', 'enter_password']
        },
        position: { x: 100, y: 150 },
        triggers: {
          keywords: ['portal', 'gateway'],
          timeLimit: 3600
        },
        isStartNode: true,
        sortOrder: 1
      })
      .expect(201);

    expect(createNodeResponse.body.success).toBe(true);
    expect(createNodeResponse.body.data).toMatchObject({
      nodeType: 'WEBSITE',
      title: 'Mysterious Website Portal',
      argExperienceId: argExperience.id,
      isStartNode: true
    });

    const nodeId = createNodeResponse.body.data.id;

    // UAT-002 Step 4: Add content and position (done above)
    // UAT-002 Step 5: Save node
    // Expected: Node appears in narrative graph with correct properties
    const narrativeResponse = await request(app)
      .get(`/api/arg-experiences/${argExperience.id}/narrative`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(narrativeResponse.body.success).toBe(true);
    expect(narrativeResponse.body.data.nodes).toHaveLength(1);
    expect(narrativeResponse.body.data.nodes[0]).toMatchObject({
      id: nodeId,
      nodeType: 'WEBSITE',
      title: 'Mysterious Website Portal',
      position: { x: 100, y: 150 },
      isStartNode: true
    });
  });

  it('should handle different node types', async () => {
    const nodeTypes = ['TEXT', 'MEDIA', 'CHOICE', 'LOCATION', 'PHONE_CALL', 'SMS', 'PUZZLE'];
    
    for (const nodeType of nodeTypes) {
      const response = await request(app)
        .post(`/api/arg-experiences/${argExperience.id}/narrative/nodes`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          nodeType,
          title: `Test ${nodeType} Node`,
          content: { test: 'content' },
          position: { x: 0, y: 0 }
        })
        .expect(201);

      expect(response.body.data.nodeType).toBe(nodeType);
    }
  });

  it('should enforce start node uniqueness', async () => {
    // Create first start node
    await request(app)
      .post(`/api/arg-experiences/${argExperience.id}/narrative/nodes`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        nodeType: 'TEXT',
        title: 'First Start Node',
        content: { text: 'Welcome to the ARG!' },
        isStartNode: true
      })
      .expect(201);

    // Try to create second start node
    const secondStartResponse = await request(app)
      .post(`/api/arg-experiences/${argExperience.id}/narrative/nodes`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        nodeType: 'TEXT',
        title: 'Second Start Node',
        content: { text: 'This should fail' },
        isStartNode: true
      })
      .expect(400);

    expect(secondStartResponse.body.error).toContain('start node');
  });

  it('should allow node updates and deletions', async () => {
    // Create node
    const createResponse = await request(app)
      .post(`/api/arg-experiences/${argExperience.id}/narrative/nodes`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        nodeType: 'TEXT',
        title: 'Original Title',
        content: { text: 'Original content' }
      })
      .expect(201);

    const nodeId = createResponse.body.data.id;

    // Update node
    const updateResponse = await request(app)
      .put(`/api/narrative/nodes/${nodeId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Updated Title',
        content: { text: 'Updated content with more details' }
      })
      .expect(200);

    expect(updateResponse.body.data.title).toBe('Updated Title');

    // Delete node
    await request(app)
      .delete(`/api/narrative/nodes/${nodeId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(204);

    // Verify deletion
    const narrativeResponse = await request(app)
      .get(`/api/arg-experiences/${argExperience.id}/narrative`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(narrativeResponse.body.data.nodes).toHaveLength(0);
  });
});
