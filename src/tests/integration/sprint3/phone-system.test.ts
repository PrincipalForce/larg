import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../../../server';
import { setupTestDatabase, cleanupTestDatabase, createTestUser, createTestARG, prisma } from '../../setup/test-setup';

// Mock Twilio SDK
vi.mock('twilio', () => {
  return {
    Twilio: vi.fn(() => ({
      incomingPhoneNumbers: {
        create: vi.fn(() => Promise.resolve({
          sid: 'PN123456789',
          phoneNumber: '+15551234567'
        }))
      },
      studio: {
