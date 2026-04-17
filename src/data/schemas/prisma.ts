generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  PLAYER
  CREATOR
  ADMIN
}

enum ARGStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

enum NodeType {
  TEXT
  MEDIA
  CHOICE
  LOCATION
  PHONE_CALL
  SMS
  PUZZLE
  WEBSITE
}

enum TwilioResourceType {
  PHONE_NUMBER
  IVR_FLOW
  SMS_SERVICE
}

model User {
  id              String    @id @default(uuid())
  email           String    @unique
  passwordHash    String
  role            UserRole
  profileData     Json?
  tenantId        String?
  createdAt       DateTime  @default(now())
  lastActiveAt    DateTime?
  isActive        Boolean   @default(true)
  
  // Relations
  argExperiences  ARGExperience[]
  teamMemberships TeamMember[]
  playerProgress  PlayerProgress[]
  chatMessages    ChatMessage[]
  checkins        LocationCheckin[]
  
  @@map("users")
}

model ARGExperience {
  id                  String    @id @default(uuid())
  title               String
  description         String
  creatorId           String
  tenantId            String?
  status              ARGStatus @default(DRAFT)
  narrativeGraph      Json
  settings            Json
  monetizationConfig  Json?
  domainConfig        Json?
  createdAt           DateTime  @default(now())
  publishedAt         DateTime?
  isPublic            Boolean   @default(true)
  
  // Relations
  creator             User                @relation(fields: [creatorId], references: [id])
  narrativeNodes      NarrativeNode[]
  teams               Team[]
  locationTriggers    LocationTrigger[]
  twilioResources     TwilioResource[]
  analytics           ARGAnalytics[]
  
  @@map("arg_experiences")
}

model NarrativeNode {
  id                  String    @id @default(uuid())
  argExperienceId     String
  nodeType            NodeType
  title               String
  content             Json
  triggers            Json
  position            Json
  isStartNode         Boolean   @default(false)
  sortOrder           Int       @default(0)
  createdAt           DateTime  @default(now())
  
  // Relations
  argExperience       ARGExperience         @relation(fields: [argExperienceId], references: [id], onDelete: Cascade)
  incomingConnections NodeConnection[]      @relation("ToNode")
  outgoingConnections NodeConnection[]      @relation("FromNode")
  completions         NodeCompletion[]
  locationTriggers    LocationTrigger[]
  
  @@map("narrative_nodes")
}

model NodeConnection {
  id          String  @id @default(uuid())
  fromNodeId  String
  toNodeId    String
  conditions  Json
  
  // Relations
  fromNode    NarrativeNode @relation("FromNode", fields: [fromNodeId], references: [id], onDelete: Cascade)
  toNode      NarrativeNode @relation("ToNode", fields: [toNodeId], references: [id], onDelete: Cascade)
  
  @@unique([fromNodeId, toNodeId])
  @@map("node_connections")
}

model Team {
  id              String    @id @default(uuid())
  argExperienceId String
  name            String
  inviteCode      String    @unique
  progress        Json      @default("{}")
  maxMembers      Int       @default(10)
  isActive        Boolean   @default(true)
  createdAt       DateTime  @default(now())
  
  // Relations
  argExperience   ARGExperience     @relation(fields: [argExperienceId], references: [id])
  members         TeamMember[]
  chatMessages    ChatMessage[]
  progressEntries PlayerProgress[]
  
  @@map("teams")
}

model TeamMember {
  id        String   @id @default(uuid())
  teamId    String
  userId    String
  role      String   @default("member")
  joinedAt  DateTime @default(now())
  
  // Relations
  team      Team     @relation(fields: [teamId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([teamId, userId])
  @@map("team_members")
}

model ChatMessage {
  id        String   @id @default(uuid())
  teamId    String
  userId    String
  message   String
  metadata  Json?
  createdAt DateTime @default(now())
  
  // Relations
  team      Team     @relation(fields: [teamId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@map("chat_messages")
}

model PlayerProgress {
  id              String   @id @default(uuid())
  userId          String
  teamId          String?
  argExperienceId String
  progressData    Json
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  // Relations
  user            User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  team            Team?         @relation(fields: [teamId], references: [id], onDelete: SetNull)
  
  @@unique([userId, argExperienceId])
  @@map("player_progress")
}

model NodeCompletion {
  id              String   @id @default(uuid())
  userId          String
  nodeId          String
  completedAt     DateTime @default(now())
  completionData  Json?
  
  // Relations
  node            NarrativeNode @relation(fields: [nodeId], references: [id], onDelete: Cascade)
  
  @@unique([userId, nodeId])
  @@map("node_completions")
}

model LocationTrigger {
  id                String    @id @default(uuid())
  argExperienceId   String
  narrativeNodeId   String?
  latitude          Float
  longitude         Float
  radiusMeters      Int
  triggerData       Json
  isActive          Boolean   @default(true)
  maxActivations    Int?
  activationCount   Int       @default(0)
  createdAt         DateTime  @default(now())
  
  // Relations
  argExperience     ARGExperience     @relation(fields: [argExperienceId], references: [id])
  narrativeNode     NarrativeNode?    @relation(fields: [narrativeNodeId], references: [id])
  checkins          LocationCheckin[]
  
  @@map("location_triggers")
}

model LocationCheckin {
  id                String    @id @default(uuid())
  userId            String
  locationTriggerId String
  latitude          Float
  longitude         Float
  checkedInAt       DateTime  @default(now())
  metadata          Json?
  
  // Relations
  user              User              @relation(fields: [userId], references: [id])
  locationTrigger   LocationTrigger   @relation(fields: [locationTriggerId], references: [id])
  
  @@map("location_checkins")
}

model TwilioResource {
  id              String              @id @default(uuid())
  argExperienceId String
  resourceType    TwilioResourceType
  twilioSid       String              @unique
  phoneNumber     String?
  configuration   Json
  isActive        Boolean             @default(true)
  createdAt       DateTime            @default(now())
  
  // Relations
  argExperience   ARGExperience       @relation(fields: [argExperienceId], references: [id])
  callLogs        TwilioCallLog[]
  messageLogs     TwilioMessageLog[]
  
  @@map("twilio_resources")
}

model TwilioCallLog {
  id                String         @id @default(uuid())
  twilioResourceId  String
  callSid           String         @unique
  fromNumber        String
  toNumber          String
  status            String
  duration          Int?
  callData          Json?
  createdAt         DateTime       @default(now())
  
  // Relations
  twilioResource    TwilioResource @relation(fields: [twilioResourceId], references: [id])
  
  @@map("twilio_call_logs")
}

model TwilioMessageLog {
  id                String         @id @default(uuid())
  twilioResourceId  String
  messageSid        String         @unique
  fromNumber        String
  toNumber          String
  body              String
  status            String
  direction         String
  messageData       Json?
  createdAt         DateTime       @default(now())
  
  // Relations
  twilioResource    TwilioResource @relation(fields: [twilioResourceId], references: [id])
  
  @@map("twilio_message_logs")
}

model ARGAnalytics {
  id              String    @id @default(uuid())
  argExperienceId String
  eventType       String
  eventData       Json
  userId          String?
  sessionId       String?
  timestamp       DateTime  @default(now())
  
  // Relations
  argExperience   ARGExperience @relation(fields: [argExperienceId], references: [id])
  
  @@index([argExperienceId, eventType])
  @@index([timestamp])
  @@map("arg_analytics")
}

```typescript
