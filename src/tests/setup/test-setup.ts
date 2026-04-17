import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import Redis from 'ioredis';

// Load test environment variables
dotenv.config({ path: '.env.test' });

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

export const redis = new Redis(process.env.REDIS_URL!);

// Setup test database
export async function setupTestDatabase() {
  try {
    // Reset database schema
    execSync('npx prisma migrate reset --force', { 
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL }
    });
    
    // Apply migrations
    execSync('npx prisma migrate deploy', { 
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL }
    });
    
    // Generate Prisma client
    execSync('npx prisma generate', { stdio: 'inherit' });
    
    console.log('Test database setup complete');
  } catch (error) {
    console.error('Failed to setup test database:', error);
    throw error;
  }
}

// Cleanup test database
export async function cleanupTestDatabase() {
  try {
    await prisma.$executeRaw`TRUNCATE TABLE "users", "arg_experiences", "narrative_nodes", "teams", "team_members", "location_triggers", "twilio_resources" RESTART IDENTITY CASCADE`;
    await redis.flushdb();
  } catch (error) {
    console.error('Failed to cleanup test database:', error);
    throw error;
  }
}

// Create test user helper
export async function createTestUser(data: Partial<any> = {}) {
  const bcrypt = await import('bcryptjs');
  const defaultUser = {
    email: `test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash('password123', 12),
    role: 'CREATOR',
    isActive: true,
    ...data
  };
  
  return await prisma.user.create({
    data: defaultUser
  });
}

// Create test ARG helper
export async function createTestARG(creatorId: string, data: Partial<any> = {}) {
  const defaultARG = {
    title: 'Test ARG Experience',
    description: 'A test ARG for integration testing',
    creatorId,
    status: 'DRAFT',
    narrativeGraph: { nodes: [], connections: [] },
    settings: {},
    isPublic: true,
    ...data
  };
  
  return await prisma.aRGExperience.create({
    data: defaultARG
  });
}

// Create test team helper
export async function createTestTeam(argExperienceId: string, data: Partial<any> = {}) {
  const defaultTeam = {
    argExperienceId,
    name: 'Test Team',
    inviteCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
    maxMembers: 10,
    progress: {},
    ...data
  };
  
  return await prisma.team.create({
    data: defaultTeam
  });
}
