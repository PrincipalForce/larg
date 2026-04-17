import { z } from 'zod';

// Narrative Graph Schema
export const narrativeGraphSchema = z.object({
  nodes: z.array(z.object({
    id: z.string(),
    type: z.string(),
    position: z.object({
      x: z.number(),
      y: z.number()
    })
  })),
  connections: z.array(z.object({
    id: z.string(),
    fromNodeId: z.string(),
    toNodeId: z.string()
  }))
});

// Node Content Schema
export const nodeContentSchema = z.object({
  text: z.string().optional(),
  media: z.object({
    type: z.enum(['image', 'video', 'audio']),
    url: z.string().url()
  }).optional(),
  choices: z.array(z.object({
    id: z.string(),
    text: z.string().max(200),
    targetNodeId: z.string().optional()
  })).optional(),
  puzzle: z.object({
    type: z.enum(['riddle', 'code', 'math', 'location']),
    question: z.string(),
    answer: z.string(),
    hints: z.array(z.string()).optional()
  }).optional()
});

// Triggers Schema
export const triggersSchema = z.object({
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    radiusMeters: z.number().min(1).max(10000)
  }).optional(),
  time: z.object({
    hour: z.number().min(0).max(23),
    minute: z.number().min(0).max(59),
    toleranceMinutes: z.number().min(1).max(60).default(5)
  }).optional(),
  keyword: z.object({
    keywords: z.array(z.string().min(1).max(50)),
    caseSensitive: z.boolean().default(false)
  }).optional()
});

// Settings Schema
export const argSettingsSchema = z.object({
  maxPlayers: z.number().min(1).max(1000).optional(),
  allowTeams: z.boolean().default(true),
  requireLocation: z.boolean().default(false),
  timeLimit: z.number().min(1).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  tags: z.array(z.string().max(30)).max(10).default([])
});

// Position Schema
export const positionSchema = z.object({
  x: z.number(),
  y: z.number()
});

// Twilio Configuration Schemas
export const ivrFlowConfigSchema = z.object({
  flowDefinition: z.object({
    description: z.string(),
    states: z.array(z.object({
      name: z.string(),
      type: z.string(),
      properties: z.record(z.any())
    }))
  }),
  greeting: z.string().max(500).optional(),
  prompt: z.string().max(500).optional()
});

export const phoneConfigSchema = z.object({
  greeting: z.string().max(500).optional(),
  autoReply: z.boolean().default(false),
  autoReplyMessage: z.string().max(1600).optional(),
  keywords: z.array(z.object({
    keyword: z.string().max(50),
    response: z.string().max(1600)
  })).optional()
});
