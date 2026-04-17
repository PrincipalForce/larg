import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../../../server';
import { setupTestDatabase, cleanupTestDatabase, createTestUser, createTestARG, prisma } from '../../setup/test-setup';

describe('Sprint 2 - Team Formation and Real-time Collaboration', () => {
  let creator: any;
  let player1: any;
  let player2: any;
  let argExperience: any;
  let creatorToken: string;
  let player1Token: string;
  let player2Token: string;

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupTestDatabase();
    
    // Setup test users
    creator = await createTestUser({ role: 'CREATOR' });
    player1 = await createTestUser({ role: 'PLAYER', email: 'player1@example.com' });
    player2 = await createTestUser({ role: 'PLAYER', email: 'player2@example.com' });
    
    argExperience = await createTestARG(creator.id);

    // Get access tokens
    const creatorLogin = await request(app).post('/api/auth/login').send({
      email: creator.email,
      password: 'password123'
    });
    creatorToken = creatorLogin.body.data.accessToken;

    const player1Login = await request(app).post('/api/auth/login').send({
      email: player1.email,
      password: 'password123'
    });
    player1Token = player1Login.body.data.accessToken;

    const player2Login = await request(app).post('/api/auth/login').send({
      email: player2.email,
      password: 'password123'
    });
    player2Token = player2Login.body.data.accessToken;
  });

  describe('Team Formation and Joining (UAT-004)', () => {
    it('should complete team formation flow', async () => {
      // UAT-004 Step 1: Create new team for ARG
      const createTeamResponse = await request(app)
        .post('/api/teams')
        .set('Authorization', `Bearer ${player1Token}`)
        .send({
          argExperienceId: argExperience.id,
          name: 'Mystery Hunters',
          maxMembers: 5
        })
        .expect(201);

      expect(createTeamResponse.body.success).toBe(true);
      expect(createTeamResponse.body.data).toMatchObject({
        name: 'Mystery Hunters',
        argExperienceId: argExperience.id,
        role: 'leader'
      });

      // UAT-004 Step 2: Generate invite code
      const inviteCode = createTeamResponse.body.data.inviteCode;
      expect(inviteCode).toMatch(/^[A-Z0-9]{6}$/);

      // UAT-004 Step 3: Share code with another player
      // UAT-004 Step 4: Second player joins team
      const joinTeamResponse = await request(app)
        .post('/api/teams/join')
        .set('Authorization', `Bearer ${player2Token}`)
        .send({
          inviteCode
        })
        .expect(200);

      expect(joinTeamResponse.body.success).toBe(true);
      expect(joinTeamResponse.body.data.name).toBe('Mystery Hunters');

      const teamId = createTeamResponse.body.data.id;

      // UAT-004 Step 5: Both players appear in team roster
      const membersResponse = await request(app)
        .get(`/api/teams/${teamId}/members`)
        .set('Authorization', `Bearer ${player1Token}`)
        .expect(200);

      expect(membersResponse.body.data).toHaveLength(2);
      expect(membersResponse.body.data.some((m: any) => m.userId === player1.id && m.role === 'leader')).toBe(true);
      expect(membersResponse.body.data.some((m: any) => m.userId === player2.id && m.role === 'member')).toBe(true);
    });

    it('should enforce team capacity limits', async () => {
      // Create team with max 2 members
      const createResponse = await request(app)
        .post('/api/teams')
        .set('Authorization', `Bearer ${player1Token}`)
        .send({
          argExperienceId: argExperience.id,
          name: 'Small Team',
          maxMembers: 2
        })
        .expect(201);

      const inviteCode = createResponse.body.data.inviteCode;

      // Second player joins successfully
      await request(app)
        .post('/api/teams/join')
        .set('Authorization', `Bearer ${player2Token}`)
        .send({ inviteCode })
        .expect(200);

      // Third player should be rejected
      const thirdPlayer = await createTestUser({ role: 'PLAYER', email: 'player3@example.com' });
      const thirdPlayerLogin = await request(app).post('/api/auth/login').send({
        email: thirdPlayer.email,
        password: 'password123'
      });

      const failedJoinResponse = await request(app)
        .post('/api/teams/join')
        .set('Authorization', `Bearer ${thirdPlayerLogin.body.data.accessToken}`)
        .send({ inviteCode })
        .expect(409);

      expect(failedJoinResponse.body.error).toContain('full');
    });
  });

  describe('Real-time Collaboration (UAT-005)', () => {
    let teamId: string;

    beforeEach(async () => {
      // Setup team for chat testing
      const teamResponse = await request(app)
        .post('/api/teams')
        .set('Authorization', `Bearer ${player1Token}`)
        .send({
          argExperienceId: argExperience.id,
          name: 'Chat Team'
        })
        .expect(201);

      teamId = teamResponse.body.data.id;
      const inviteCode = teamResponse.body.data.inviteCode;

      await request(app)
        .post('/api/teams/join')
        .set('Authorization', `Bearer ${player2Token}`)
        .send({ inviteCode })
        .expect(200);
    });

    it('should handle team chat messaging', async () => {
      // UAT-005 Step 1: Two team members open chat (simulated by API access)
      // UAT-005 Step 2: First member sends message
      const messageResponse = await request(app)
        .post(`/api/teams/${teamId}/chat`)
        .set('Authorization', `Bearer ${player1Token}`)
        .send({
          message: 'I found a clue in the old library!',
          metadata: { location: 'library', clueType: 'book' }
        })
        .expect(201);

      expect(messageResponse.body.success).toBe(true);
      expect(messageResponse.body.data.message).toBe('I found a clue in the old library!');

      // UAT-005 Step 3: Second member receives instantly (check via API)
      const chatHistoryResponse = await request(app)
        .get(`/api/teams/${teamId}/chat`)
        .set('Authorization', `Bearer ${player2Token}`)
        .expect(200);

      expect(chatHistoryResponse.body.data).toHaveLength(1);
      expect(chatHistoryResponse.body.data[0].message).toBe('I found a clue in the old library!');
      expect(chatHistoryResponse.body.data[0].userId).toBe(player1.id);

      // UAT-005 Step 4: Second member responds
      await request(app)
        .post(`/api/teams/${teamId}/chat`)
        .set('Authorization', `Bearer ${player2Token}`)
        .send({
          message: 'Great! I\'ll head there now. What was the book title?'
        })
        .expect(201);

      // UAT-005 Step 5: Both see conversation history
      const fullHistoryResponse = await request(app)
        .get(`/api/teams/${teamId}/chat`)
        .set('Authorization', `Bearer ${player1Token}`)
        .expect(200);

      expect(fullHistoryResponse.body.data).toHaveLength(2);
      expect(fullHistoryResponse.body.data[0].message).toBe('I found a clue in the old library!');
      expect(fullHistoryResponse.body.data[1].message).toBe('Great! I\'ll head there now. What was the book title?');
    });

    it('should support pagination of chat history', async () => {
      // Send multiple messages
      for (let i = 1; i <= 25; i++) {
        await request(app)
          .post(`/api/teams/${teamId}/chat`)
          .set('Authorization', `Bearer ${player1Token}`)
          .send({ message: `Message ${i}` })
          .expect(201);
      }

      // Get first page
      const firstPageResponse = await request(app)
        .get(`/api/teams/${teamId}/chat?limit=10&offset=0`)
        .set('Authorization', `Bearer ${player1Token}`)
        .expect(200);

      expect(firstPageResponse.body.data).toHaveLength(10);

      // Get second page
      const secondPageResponse = await request(app)
        .get(`/api/teams/${teamId}/chat?limit=10&offset=10`)
        .set('Authorization', `Bearer ${player1Token}`)
        .expect(200);

      expect(secondPageResponse.body.data).toHaveLength(10);
    });
  });

  describe('Progress Tracking (UAT-006)', () => {
    let teamId: string;
    let startNodeId: string;

    beforeEach(async () => {
      // Create team
      const teamResponse = await request(app)
        .post('/api/teams')
        .set('Authorization', `Bearer ${player1Token}`)
        .send({
          argExperienceId: argExperience.id,
          name: 'Progress Team'
        })
        .expect(201);

      teamId = teamResponse.body.data.id;

      // Join team
      await request(app)
        .post('/api/teams/join')
        .set('Authorization', `Bearer ${player2Token}`)
        .send({ inviteCode: teamResponse.body.data.inviteCode })
        .expect(200);

      // Create start node
      const nodeResponse = await request(app)
        .post(`/api/arg-experiences/${argExperience.id}/narrative/nodes`)
        .set('Authorization', `Bearer ${creatorToken}`)
        .send({
          nodeType: 'TEXT',
          title: 'Welcome to the Mystery',
          content: { text: 'Your adventure begins...' },
          isStartNode: true
        })
        .expect(201);

      startNodeId = nodeResponse.body.data.id;
    });

    it('should track team progress through nodes', async () => {
      // UAT-006 Step 1: Team completes narrative node
      const completeNodeResponse = await request(app)
        .post(`/api/narrative/nodes/${startNodeId}/complete`)
        .set('Authorization', `Bearer ${player1Token}`)
        .send({
          completionData: {
            answers: ['mystery', 'adventure'],
            timeSpent: 300,
            teamId: teamId
          }
        })
        .expect(200);

      expect(completeNodeResponse.body.success).toBe(true);
      expect(completeNodeResponse.body.data.completed).toBe(true);

      // UAT-006 Step 2: Check team progress dashboard
      const progressResponse = await request(app)
        .get(`/api/teams/${teamId}/progress`)
        .set('Authorization', `Bearer ${player1Token}`)
        .expect(200);

      expect(progressResponse.body.success).toBe(true);

      // UAT-006 Step 3: Progress shows completed node
      const individualProgressResponse = await request(app)
        .get(`/api/narrative/progress/${argExperience.id}`)
        .set('Authorization', `Bearer ${player1Token}`)
        .expect(200);

      expect(individualProgressResponse.body.data.completedNodes).toHaveLength(1);
      expect(individualProgressResponse.body.data.completedNodes[0].nodeId).toBe(startNodeId);

      // UAT-006 Step 4: Start next node in sequence
      // (Would require creating connected nodes and testing navigation)
    });
  });
});
