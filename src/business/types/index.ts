export interface CreateUserRequest {
  email: string;
  password: string;
  role?: 'PLAYER' | 'CREATOR' | 'ADMIN';
  profileData?: any;
  tenantId?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}

export interface CreateARGRequest {
  title: string;
  description: string;
  settings?: any;
  monetizationConfig?: any;
  domainConfig?: any;
  isPublic?: boolean;
}

export interface CreateNarrativeNodeRequest {
  argExperienceId: string;
  nodeType: 'TEXT' | 'MEDIA' | 'CHOICE' | 'LOCATION' | 'PHONE_CALL' | 'SMS' | 'PUZZLE' | 'WEBSITE';
  title: string;
  content: any;
  triggers?: any;
  position?: any;
  isStartNode?: boolean;
  sortOrder?: number;
}

export interface CreateTeamRequest {
  argExperienceId: string;
  name: string;
  maxMembers?: number;
}

export interface JoinTeamRequest {
  inviteCode: string;
}

export interface CreateLocationTriggerRequest {
  argExperienceId: string;
  narrativeNodeId?: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  triggerData: any;
  maxActivations?: number;
}

export interface LocationCheckinRequest {
  locationTriggerId: string;
  latitude: number;
  longitude: number;
  metadata?: any;
}

export interface CreateTwilioResourceRequest {
  argExperienceId: string;
  resourceType: 'PHONE_NUMBER' | 'IVR_FLOW' | 'SMS_SERVICE';
  phoneNumber?: string;
  configuration: any;
}

export interface SendChatMessageRequest {
  teamId: string;
  message: string;
  metadata?: any;
}

export interface ProgressUpdate {
  nodeId?: string;
  progressData: any;
}

export interface AnalyticsEvent {
  eventType: string;
  eventData: any;
  userId?: string;
  sessionId?: string;
}
