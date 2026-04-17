import { z } from 'zod';

export const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['PLAYER', 'CREATOR', 'ADMIN']).optional(),
  profileData: z.any().optional(),
  tenantId: z.string().optional()
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
});

export const createARGSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  description: z.string().min(1, 'Description is required').max(2000, 'Description too long'),
  settings: z.any().optional(),
  monetizationConfig: z.any().optional(),
  domainConfig: z.any().optional(),
  isPublic: z.boolean().optional()
});

export const createNarrativeNodeSchema = z.object({
  argExperienceId: z.string().uuid('Invalid ARG experience ID'),
  nodeType: z.enum(['TEXT', 'MEDIA', 'CHOICE', 'LOCATION', 'PHONE_CALL', 'SMS', 'PUZZLE', 'WEBSITE']),
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  content: z.any(),
  triggers: z.any().optional(),
  position: z.any().optional(),
  isStartNode: z.boolean().optional(),
  sortOrder: z.number().optional()
});

export const createTeamSchema = z.object({
  argExperienceId: z.string().uuid('Invalid ARG experience ID'),
  name: z.string().min(1, 'Team name is required').max(100, 'Team name too long'),
  maxMembers: z.number().min(1).max(100).optional()
});

export const joinTeamSchema = z.object({
  inviteCode: z.string().min(1, 'Invite code is required')
});

export const createLocationTriggerSchema = z.object({
  argExperienceId: z.string().uuid('Invalid ARG experience ID'),
  narrativeNodeId: z.string().uuid().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusMeters: z.number().min(1).max(10000),
  triggerData: z.any(),
  maxActivations: z.number().min(1).optional()
});

export const locationCheckinSchema = z.object({
  locationTriggerId: z.string().uuid('Invalid location trigger ID'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  metadata: z.any().optional()
});

export const createTwilioResourceSchema = z.object({
  argExperienceId: z.string().uuid('Invalid ARG experience ID'),
  resourceType: z.enum(['PHONE_NUMBER', 'IVR_FLOW', 'SMS_SERVICE']),
  phoneNumber: z.string().optional(),
  configuration: z.any()
});

export const sendChatMessageSchema = z.object({
  teamId: z.string().uuid('Invalid team ID'),
  message: z.string().min(1, 'Message cannot be empty').max(2000, 'Message too long'),
  metadata: z.any().optional()
});

export const progressUpdateSchema = z.object({
  nodeId: z.string().uuid().optional(),
  progressData: z.any()
});

export const analyticsEventSchema = z.object({
  eventType: z.string().min(1, 'Event type is required'),
  eventData: z.any(),
  userId: z.string().uuid().optional(),
  sessionId: z.string().optional()
});
