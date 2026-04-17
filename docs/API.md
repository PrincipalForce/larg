# LARG API Documentation

Base URL: `https://your-domain.com/api`

All API requests require authentication unless otherwise specified. Include JWT token in Authorization header:
```
Authorization: Bearer <jwt_token>
```

## Authentication Endpoints

### POST /api/auth/register
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123",
  "role": "CREATOR"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-uuid",
      "email": "user@example.com",
      "role": "CREATOR",
      "createdAt": "2024-01-01T00:00:00Z"
    },
    "token": "jwt.token.here"
  }
}
```

### POST /api/auth/login
Authenticate user and get JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-uuid",
      "email": "user@example.com",
      "role": "CREATOR"
    },
    "token": "jwt.token.here"
  }
}
```

### POST /api/auth/refresh
Refresh JWT token.

**Request Body:**
```json
{
  "token": "current.jwt.token"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "token": "new.jwt.token"
  }
}
```

## ARG Experience Endpoints

### GET /api/arg-experiences
List ARG experiences for authenticated user.

**Query Parameters:**
- `status` (optional): Filter by status (DRAFT, PUBLISHED, ARCHIVED)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "experiences": [
      {
        "id": "arg-uuid",
        "title": "Mystery of the Lost City",
        "description": "An archaeological mystery spanning multiple continents",
        "status": "PUBLISHED",
        "createdAt": "2024-01-01T00:00:00Z",
        "publishedAt": "2024-01-15T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "totalPages": 3
    }
  }
}
```

### POST /api/arg-experiences
Create a new ARG experience.

**Request Body:**
```json
{
  "title": "Mystery of the Lost City",
  "description": "An archaeological mystery spanning multiple continents",
  "settings": {
    "maxTeamSize": 6,
    "allowPublicJoin": true,
    "difficulty": "INTERMEDIATE"
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "arg-uuid",
    "title": "Mystery of the Lost City",
    "description": "An archaeological mystery spanning multiple continents",
    "status": "DRAFT",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### GET /api/arg-experiences/:id
Get ARG experience details.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "arg-uuid",
    "title": "Mystery of the Lost City",
    "description": "An archaeological mystery spanning multiple continents",
    "status": "PUBLISHED",
    "narrativeGraph": {
      "nodes": [],
      "connections": []
    },
    "settings": {
      "maxTeamSize": 6,
      "allowPublicJoin": true
    },
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### PUT /api/arg-experiences/:id
Update ARG experience.

**Request Body:**
```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "settings": {
    "maxTeamSize": 8
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "arg-uuid",
    "title": "Updated Title",
    "description": "Updated description",
    "settings": {
      "maxTeamSize": 8,
      "allowPublicJoin": true
    },
    "updatedAt": "2024-01-02T00:00:00Z"
  }
}
```

### POST /api/arg-experiences/:id/publish
Publish ARG experience.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "arg-uuid",
    "status": "PUBLISHED",
    "publishedAt": "2024-01-02T00:00:00Z"
  }
}
```

## Narrative Building Endpoints

### GET /api/arg-experiences/:id/narratives
Get narrative graph for ARG experience.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "nodes": [
      {
        "id": "node-uuid",
        "nodeType": "WEBSITE",
        "title": "Archaeological Journal Entry",
        "content": {
          "template": "journal",
          "text": "Day 47: We've discovered something extraordinary...",
          "images": ["image1.jpg"]
        },
        "position": {"x": 100, "y": 200},
        "isStartNode": true
      }
    ],
    "connections": [
      {
        "fromNodeId": "node-uuid-1",
        "toNodeId": "node-uuid-2",
        "conditions": {
          "type": "puzzle_solved",
          "puzzleId": "puzzle-1"
        }
      }
    ]
  }
}
```

### POST /api/arg-experiences/:id/narratives/nodes
Create narrative node.

**Request Body:**
```json
{
  "nodeType": "WEBSITE",
  "title": "Archaeological Journal Entry",
  "content": {
    "template": "journal",
    "text": "Day 47: We've discovered something extraordinary...",
    "images": []
  },
  "position": {"x": 100, "y": 200},
  "triggers": {
    "completion": {
      "type": "code_input",
      "expectedCode": "ATLANTIS"
    }
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "node-uuid",
    "nodeType": "WEBSITE",
    "title": "Archaeological Journal Entry",
    "content": {
      "template": "journal",
      "text": "Day 47: We've discovered something extraordinary...",
      "images": []
    },
    "position": {"x": 100, "y": 200},
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### PUT /api/narratives/nodes/:id
Update narrative node.

**Request Body:**
```json
{
  "title": "Updated Journal Entry",
  "content": {
    "template": "journal",
    "text": "Updated content...",
    "images": ["new-image.jpg"]
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "node-uuid",
    "title": "Updated Journal Entry",
    "content": {
      "template": "journal",
      "text": "Updated content...",
      "images": ["new-image.jpg"]
    },
    "updatedAt": "2024-01-02T00:00:00Z"
  }
}
```

### DELETE /api/narratives/nodes/:id
Delete narrative node.

**Response (200):**
```json
{
  "success": true,
  "message": "Node deleted successfully"
}
```

## Team Management Endpoints

### GET /api/teams
List user's teams.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "teams": [
      {
        "id": "team-uuid",
        "name": "Mystery Hunters",
        "argExperienceId": "arg-uuid",
        "memberCount": 4,
        "maxMembers": 6,
        "inviteCode": "MH2024",
        "progress": {
          "completedNodes": 3,
          "totalNodes": 12
        },
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ]
  }
}
```

### POST /api/teams
Create new team.

**Request Body:**
```json
{
  "name": "Mystery Hunters",
  "argExperienceId": "arg-uuid",
  "maxMembers": 6
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "team-uuid",
    "name": "Mystery Hunters",
    "inviteCode": "MH2024",
    "maxMembers": 6,
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### POST /api/teams/join
Join team with invite code.

**Request Body:**
```json
{
  "inviteCode": "MH2024"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "team": {
      "id": "team-uuid",
      "name": "Mystery Hunters",
      "memberCount": 5
    },
    "message": "Successfully joined team"
  }
}
```

### GET /api/teams/:id/chat
Get team chat messages.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Messages per page (default: 50)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "message-uuid",
        "userId": "user-uuid",
        "userName": "Alice",
        "message": "I think the cipher is a Caesar shift",
        "timestamp": "2024-01-01T12:30:00Z"
      }
    ]
  }
}
```

### POST /api/teams/:id/chat
Send chat message.

**Request Body:**
```json
{
  "message": "I found a clue in the library scene!"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "message-uuid",
    "message": "I found a clue in the library scene!",
    "timestamp": "2024-01-01T12:35:00Z"
  }
}
```

## Location-Based Endpoints

### GET /api/locations/nearby
Find nearby location triggers.

**Query Parameters:**
- `lat`: Latitude (required)
- `lng`: Longitude (required)
- `radius`: Search radius in meters (default: 1000)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "triggers": [
      {
        "id": "trigger-uuid",
        "latitude": 40.7128,
        "longitude": -74.0060,
        "radiusMeters": 50,
        "title": "Central Library",
        "description": "Check the archaeology section",
        "distance": 25.5
      }
    ]
  }
}
```

### POST /api/locations/checkin
Check in at location.

**Request Body:**
```json
{
  "triggerId": "trigger-uuid",
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "reward": {
      "type": "clue",
      "content": "The ancient map fragment points to coordinates 41.8781, -87.6298"
    },
    "nextStep": {
      "nodeId": "next-node-uuid",
      "title": "Decode the Coordinates"
    }
  }
}
```

### POST /api/locations/triggers
Create location trigger.

**Request Body:**
```json
{
  "argExperienceId": "arg-uuid",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "radiusMeters": 50,
  "triggerData": {
    "title": "Central Library",
    "description": "Check the archaeology section",
    "reward": "Ancient map fragment"
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "trigger-uuid",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "radiusMeters": 50,
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

## Phone System Endpoints

### POST /api/phone/numbers
Provision phone number for ARG.

**Request Body:**
```json
{
  "argExperienceId": "arg-uuid",
  "areaCode": "555",
  "capabilities": ["voice", "sms"]
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "resource-uuid",
    "phoneNumber": "+15551234567",
    "capabilities": ["voice", "sms"],
    "status": "active"
  }
}
```

### POST /api/phone/flows
Create IVR flow.

**Request Body:**
```json
{
  "argExperienceId": "arg-uuid",
  "phoneResourceId": "resource-uuid",
  "flow": {
    "greeting": "Welcome to the Archaeological Society hotline...",
    "menu": [
      {
        "digit": "1",
        "action": "play_message",
        "message": "The expedition departed on March 15th..."
      },
      {
        "digit": "2",
        "action": "collect_input",
        "prompt": "Enter the 4-digit code found in the journal",
        "expectedInput": "1847"
      }
    ]
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "flow-uuid",
    "phoneResourceId": "resource-uuid",
    "status": "active",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

## Webhook Endpoints

### POST /api/webhooks/twilio/voice
Handle Twilio voice webhooks.

**Request Body:** (Twilio TwiML format)

**Response (200):** TwiML XML response

### POST /api/webhooks/twilio/sms
Handle Twilio SMS webhooks.

**Request Body:** (Twilio webhook format)

**Response (200):** TwiML XML response

### POST /api/webhooks/stripe
Handle Stripe payment webhooks.

**Request Body:** (Stripe webhook format)

**Response (200):**
```json
{
  "received": true
}
```

## Analytics Endpoints

### GET /api/analytics/:argId
Get ARG analytics.

**Query Parameters:**
- `timeframe`: Time period (7d, 30d, 90d, 1y)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalPlayers": 156,
      "activeTeams": 23,
      "completionRate": 68.5,
      "averagePlayTime": 14400
    },
    "engagement": {
      "dailyActiveUsers": [
        {"date": "2024-01-01", "users": 12},
        {"date": "2024-01-02", "users": 18}
      ],
      "nodeCompletions": {
        "node-1": 145,
        "node-2": 132,
        "node-3": 98
      }
    }
  }
}
```

## File Upload Endpoints

### POST /api/upload/media
Upload media files.

**Request:** Multipart form with file

**Response (200):**
```json
{
  "success": true,
  "data": {
    "url": "https://cdn.larg.com/media/file-uuid.jpg",
    "filename": "original-name.jpg",
    "size": 1024000,
    "type": "image/jpeg"
  }
}
```

## Discovery Endpoints

### GET /api/discover
Discover public ARG experiences.

**Query Parameters:**
- `category` (optional): Filter by category
- `difficulty` (optional): Filter by difficulty
- `page` (optional): Page number
- `search` (optional): Search term

**Response (200):**
```json
{
  "success": true,
  "data": {
    "experiences": [
      {
        "id": "arg-uuid",
        "title": "Mystery of the Lost City",
        "description": "An archaeological mystery...",
        "difficulty": "INTERMEDIATE",
        "playerCount": 156,
        "rating": 4.7,
        "tags": ["mystery", "archaeology", "puzzle"]
      }
    ]
  }
}
```

### POST /api/websites/generate
Generate TINAG website.

**Request Body:**
```json
{
  "nodeId": "node-uuid",
  "template": "journal",
  "domain": "archaeologist-journal.com",
  "content": {
    "title": "Dr. Sarah Chen's Research Journal",
    "entries": [
      {
        "date": "March 15, 2024",
        "content": "The artifact appears to be pre-Columbian..."
      }
    ]
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "url": "https://archaeologist-journal.com",
    "status": "deployed",
    "sslStatus": "active"
  }
}
```

## Error Responses

All endpoints may return these error responses:

**400 Bad Request:**
```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

**401 Unauthorized:**
```json
{
  "success": false,
  "error": "Authentication required"
}
```

**403 Forbidden:**
```json
{
  "success": false,
  "error": "Insufficient permissions"
}
```

**404 Not Found:**
```json
{
  "success": false,
  "error": "Resource not found"
}
```

**500 Internal Server Error:**
```json
{
  "success": false,
  "error": "Internal server error"
}
```
