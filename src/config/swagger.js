const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Golf Links API',
      version: '1.0.0',
      description: `
Golf Links backend API for hosting and matching golf games.

## Enums (Prisma)

Values are **uppercase strings**. Clients send them only where documented below; most status fields are **server-managed** and returned on GET responses.

### Gender
\`MALE\` | \`FEMALE\` | \`OTHER\` | \`PREFER_NOT_TO_SAY\`

| Action | How |
|--------|-----|
| **Set** | \`POST /api/auth/register\` body field \`gender\` (required). Case-insensitive; spaces/hyphens become underscores (e.g. \`"Prefer not to say"\` → \`PREFER_NOT_TO_SAY\`). |
| **Update** | Not supported. \`PATCH /api/profile/me\` cannot change gender. |
| **Get** | Not exposed on profile endpoints currently. Stored on the user at registration. |

### OtpType
\`REGISTRATION\` | \`PASSWORD_RESET\`

| Action | How |
|--------|-----|
| **Set (client)** | \`POST /api/auth/resend-otp\` body field \`type\` (optional; defaults to registration flow when omitted where applicable). Use \`REGISTRATION\` to resend signup OTP, \`PASSWORD_RESET\` to resend reset OTP. |
| **Set (server)** | \`POST /api/auth/forgot-password\` creates a \`PASSWORD_RESET\` OTP automatically — do **not** send \`type\` on that endpoint. \`POST /api/auth/register\` creates a \`REGISTRATION\` OTP automatically. |
| **Get** | Not returned as a public resource. OTP records are internal. |

### JoinRequestStatus
\`PENDING\` | \`ACCEPTED\` | \`DECLINED\`

| Action | How |
|--------|-----|
| **Set to PENDING** | Automatic on \`POST /api/games/{gameId}/join\`. Do **not** send \`status\` in the body (only \`message\`). |
| **Update to ACCEPTED** | Host calls \`PATCH /api/join-requests/{id}/accept\` (no body). There is **no** generic status PATCH. |
| **Update to DECLINED** | Host calls \`PATCH /api/join-requests/{id}/decline\` (no body). |
| **Get** | Read \`status\` on join-request objects from \`GET /api/my-games/hosting\` (pending/accepted requests on your games), \`GET /api/my-games/joined\` (your requests), and the join response from create/accept/decline. |

### GameStatus
\`OPEN\` | \`FULL\` | \`COMPLETED\` | \`CANCELLED\`

| Action | How |
|--------|-----|
| **Set to OPEN** | Automatic default when hosting: \`POST /api/games\`. Do **not** send \`status\` in the create body. |
| **Update to FULL** | Automatic when accepted players fill all spots (after accept). No client status field. |
| **Update to COMPLETED** | Automatic when listing past games (\`GET /api/my-games/past/*\`) for games whose date/time have passed. |
| **CANCELLED** | Present in the database enum but **no cancel API** exists yet — clients cannot set this. |
| **Get** | Read \`status\` on game objects from \`GET /api/games\`, \`GET /api/games/{id}\`, and My Games endpoints. Find Games only returns upcoming \`OPEN\` / \`FULL\` games (not your own hosted games). |
`,
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Gender: {
          type: 'string',
          enum: ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'],
          description:
            'User gender. Set only at registration (`POST /api/auth/register`). Values: MALE, FEMALE, OTHER, PREFER_NOT_TO_SAY (UI label: "Prefer not to say"). Not updatable via profile.',
          example: 'MALE',
        },
        OtpType: {
          type: 'string',
          enum: ['REGISTRATION', 'PASSWORD_RESET'],
          description:
            'OTP purpose. Client sends on `POST /api/auth/resend-otp`. Register uses REGISTRATION; forgot-password uses PASSWORD_RESET automatically.',
          example: 'REGISTRATION',
        },
        JoinRequestStatus: {
          type: 'string',
          enum: ['PENDING', 'ACCEPTED', 'DECLINED'],
          description:
            'Join request lifecycle. Created as PENDING. Change via accept/decline endpoints only — never send status in a request body.',
          example: 'PENDING',
        },
        GameStatus: {
          type: 'string',
          enum: ['OPEN', 'FULL', 'COMPLETED', 'CANCELLED'],
          description:
            'Game lifecycle. Defaults to OPEN on create. FULL when spots are filled. COMPLETED when the game is past. CANCELLED exists in schema but has no client API yet.',
          example: 'OPEN',
        },
        RegisterRequest: {
          type: 'object',
          required: ['email', 'password', 'gender', 'age', 'handicap'],
          properties: {
            fullName: { type: 'string', example: 'James Whitfield' },
            firstName: { type: 'string', example: 'James' },
            lastName: { type: 'string', example: 'Whitfield' },
            email: { type: 'string', format: 'email', example: 'james@example.com' },
            password: { type: 'string', minLength: 6, example: 'password123' },
            gender: { $ref: '#/components/schemas/Gender' },
            age: { type: 'integer', example: 38 },
            handicap: { type: 'number', example: 14 },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string' },
          },
        },
        VerifyEmailRequest: {
          type: 'object',
          required: ['email', 'code'],
          properties: {
            email: { type: 'string', format: 'email' },
            code: { type: 'string', example: '123456' },
          },
        },
        ResetPasswordRequest: {
          type: 'object',
          required: ['resetToken', 'newPassword'],
          properties: {
            resetToken: { type: 'string' },
            newPassword: { type: 'string', minLength: 6 },
          },
        },
        CreateGameRequest: {
          type: 'object',
          required: [
            'courseName',
            'locationName',
            'latitude',
            'longitude',
            'date',
            'time',
            'spotsAvailable',
            'ageMin',
            'ageMax',
            'handicapMin',
            'handicapMax',
            'costPerRound',
          ],
          properties: {
            courseName: { type: 'string', example: 'Sunningdale Golf Club' },
            locationName: { type: 'string', example: 'Sunningdale, Berkshire, UK' },
            latitude: { type: 'number', example: 51.4012 },
            longitude: { type: 'number', example: -0.6356 },
            date: { type: 'string', format: 'date', example: '2026-07-19' },
            time: { type: 'string', example: '08:30' },
            spotsAvailable: { type: 'integer', example: 3 },
            ageMin: { type: 'integer', example: 25 },
            ageMax: { type: 'integer', example: 60 },
            handicapMin: { type: 'number', example: 0 },
            handicapMax: { type: 'number', example: 18 },
            costPerRound: { type: 'number', example: 35 },
            notes: {
              type: 'string',
              example: 'Happy to share a buggy. Meeting at the pro shop 15 mins before.',
            },
          },
        },
        JoinRequestBody: {
          type: 'object',
          required: ['message'],
          description:
            'Create a join request. Status is always set to PENDING by the server — do not send a status field. `spotsRequested` defaults to 1 and cannot exceed remaining spots.',
          properties: {
            message: { type: 'string', example: 'Looking forward to a good round!' },
            spotsRequested: {
              type: 'integer',
              minimum: 1,
              example: 2,
              description: 'Number of spots to book (self + guests). Defaults to 1.',
            },
          },
        },
        JoinRequest: {
          type: 'object',
          description: 'Join request as returned by create/accept/decline and My Games hosting/joined lists.',
          properties: {
            id: { type: 'string', format: 'uuid' },
            gameId: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            message: { type: 'string' },
            spotsRequested: { type: 'integer', example: 1 },
            status: { $ref: '#/components/schemas/JoinRequestStatus' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Game: {
          type: 'object',
          description:
            'Game object. `status` is server-managed (OPEN → FULL → COMPLETED). Clients never PATCH status directly.',
          properties: {
            id: { type: 'string', format: 'uuid' },
            courseName: { type: 'string' },
            locationName: { type: 'string' },
            status: { $ref: '#/components/schemas/GameStatus' },
            date: { type: 'string', format: 'date' },
            time: { type: 'string', example: '08:30' },
            spotsAvailable: { type: 'integer' },
            costPerRound: { type: 'number' },
          },
        },
        UpdateProfileRequest: {
          type: 'object',
          description:
            'Profile fields only. Cannot update gender, GameStatus, or JoinRequestStatus from here.',
          properties: {
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            phone: { type: 'string' },
            location: { type: 'string' },
            homeCourse: { type: 'string' },
            handicap: { type: 'number', minimum: 0, maximum: 54, example: 12.4 },
            about: { type: 'string' },
          },
        },
        SubmitReviewRequest: {
          type: 'object',
          required: ['revieweeId', 'punctuality', 'friendliness', 'handicapAccuracy'],
          properties: {
            revieweeId: { type: 'string', format: 'uuid' },
            punctuality: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
            friendliness: { type: 'integer', minimum: 1, maximum: 5, example: 4 },
            handicapAccuracy: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
            notes: { type: 'string', maxLength: 2000, example: 'Great company on the round.' },
            rating: {
              type: 'integer',
              minimum: 1,
              maximum: 5,
              description: 'Optional overall rating. Computed from category scores when omitted.',
            },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            currentPage: { type: 'integer', example: 1 },
            totalPages: { type: 'integer', example: 5 },
            limit: { type: 'integer', example: 10 },
            totalItems: { type: 'integer', example: 48 },
            hasPrevious: { type: 'boolean', example: false },
            hasNext: { type: 'boolean', example: true },
          },
        },
        GolfCourse: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1487 },
            name: { type: 'string', example: 'Sunningdale (New)' },
          },
        },
        LocationSuggestion: {
          type: 'object',
          properties: {
            placeId: { type: 'integer' },
            displayName: {
              type: 'string',
              example: 'Sunningdale Golf Club, Ridgemount Road, Sunningdale, United Kingdom',
            },
            latitude: { type: 'number', example: 51.4012 },
            longitude: { type: 'number', example: -0.6356 },
            type: { type: 'string', example: 'golf_course' },
            address: { type: 'object' },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Health check',
          responses: {
            200: { description: 'Server is running' },
          },
        },
      },
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new user',
          description:
            'Creates a user and sends a REGISTRATION OTP. Required enum: `gender` = Gender (`MALE` | `FEMALE` | `OTHER` | `PREFER_NOT_TO_SAY`).',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } },
            },
          },
          responses: {
            201: { description: 'User registered, OTP sent to email' },
            409: { description: 'Email already registered' },
          },
        },
      },
      '/api/auth/verify-email': {
        post: {
          tags: ['Auth'],
          summary: 'Verify email with OTP',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/VerifyEmailRequest' } },
            },
          },
          responses: {
            200: { description: 'Email verified, returns JWT token' },
          },
        },
      },
      '/api/auth/resend-otp': {
        post: {
          tags: ['Auth'],
          summary: 'Resend OTP',
          description:
            'Resend an OTP. Body `type` uses OtpType: `REGISTRATION` (signup verify) or `PASSWORD_RESET` (forgot password).',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email'],
                  properties: {
                    email: { type: 'string', format: 'email' },
                    type: { $ref: '#/components/schemas/OtpType' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'OTP resent' } },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login with email and password',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
            },
          },
          responses: {
            200: { description: 'Login successful' },
            401: { description: 'Incorrect password' },
            404: { description: 'Email not found' },
          },
        },
      },
      '/api/auth/forgot-password': {
        post: {
          tags: ['Auth'],
          summary: 'Request password reset OTP',
          description:
            'Creates a PASSWORD_RESET OTP automatically. Do not send OtpType — only `{ email }`.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email'],
                  properties: { email: { type: 'string', format: 'email' } },
                },
              },
            },
          },
          responses: { 200: { description: 'OTP sent' } },
        },
      },
      '/api/auth/verify-reset-otp': {
        post: {
          tags: ['Auth'],
          summary: 'Verify password reset OTP',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'code'],
                  properties: {
                    email: { type: 'string', format: 'email' },
                    code: { type: 'string', example: '123456' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'OTP verified, reset token returned' } },
        },
      },
      '/api/auth/set-new-password': {
        post: {
          tags: ['Auth'],
          summary: 'Set new password after OTP verification',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['resetToken', 'newPassword'],
                  properties: {
                    resetToken: { type: 'string' },
                    newPassword: { type: 'string', minLength: 6 },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Password reset successful' } },
        },
      },
      '/api/games': {
        post: {
          tags: ['Games'],
          summary: 'Host a new game',
          description:
            'Creates a game with GameStatus `OPEN` by default. Do not send `status` in the body — it is server-managed.',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/CreateGameRequest' } },
            },
          },
          responses: {
            201: {
              description: 'Game created with status OPEN',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: { $ref: '#/components/schemas/Game' },
                    },
                  },
                },
              },
            },
          },
        },
        get: {
          tags: ['Games'],
          summary: 'Find games (public)',
          description:
            'No login required. Returns upcoming games with GameStatus `OPEN` or `FULL`. If a valid Bearer token is provided, the caller\'s own hosted games are excluded; anonymous callers receive all matching games.',
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1, minimum: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, minimum: 1, maximum: 100 } },
            { name: 'latitude', in: 'query', schema: { type: 'number' } },
            { name: 'longitude', in: 'query', schema: { type: 'number' } },
            { name: 'radiusKm', in: 'query', schema: { type: 'number', default: 50 } },
            {
              name: 'sort',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['all', 'latest_first', 'lowest_cost', 'highest_cost'],
              },
            },
          ],
          responses: { 200: { description: 'Paginated list of games (each has GameStatus)' } },
        },
      },
      '/api/games/{id}': {
        get: {
          tags: ['Games'],
          summary: 'Get game by ID',
          description:
            'Public endpoint; no login required. Returns game details including server-managed `status` (GameStatus).',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Game details including status' } },
        },
        delete: {
          tags: ['Games'],
          summary: 'Delete a hosted game',
          description:
            'Host only. A game can be deleted only if no join request has been accepted yet. Once any player is accepted, deletion is blocked.',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Game deleted successfully' },
            400: { description: 'Game has accepted players and cannot be deleted' },
            403: { description: 'Not the host of this game' },
            404: { description: 'Game not found' },
          },
        },
      },
      '/api/games/{gameId}/join': {
        post: {
          tags: ['Join Requests'],
          summary: 'Request to join a game',
          description:
            'Login required. Creates a join request with JoinRequestStatus `PENDING`. Body: `{ message, spotsRequested? }`. `spotsRequested` defaults to 1 and must be within remaining spots. To change status later, use accept/decline endpoints (host only).',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'gameId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/JoinRequestBody' } },
            },
          },
          responses: {
            201: {
              description: 'Join request created with status PENDING',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: { $ref: '#/components/schemas/JoinRequest' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/my-games/counts': {
        get: {
          tags: ['My Games'],
          summary: 'Get tab counts for My Games',
          description:
            'Returns upcoming hosting/joined counts and nested past counts (hosted, joined, hostedToReview).',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description:
                'Counts for Hosting, Joined, and Past tabs (past.hosted, past.joined, past.hostedToReview)',
            },
          },
        },
      },
      '/api/my-games/hosting': {
        get: {
          tags: ['My Games'],
          summary: 'Get upcoming hosted games with join requests',
          description:
            'Read GameStatus on each game and JoinRequestStatus on nested `joinRequests` (PENDING / ACCEPTED / DECLINED). Use accept/decline endpoints to change request status.',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: { 200: { description: 'Paginated upcoming hosted games with join request statuses' } },
        },
      },
      '/api/my-games/joined': {
        get: {
          tags: ['My Games'],
          summary: 'Get upcoming join requests',
          description:
            'Returns your join requests for upcoming games. Read `status` (JoinRequestStatus) and nested `game.status` (GameStatus).',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: { 200: { description: 'Paginated upcoming joined/pending games with statuses' } },
        },
      },
      '/api/my-games/past/hosted': {
        get: {
          tags: ['My Games'],
          summary: 'Get past hosted games with participants for review',
          description:
            'Past hosted games. Server may mark GameStatus as COMPLETED when date/time has passed. Includes accepted participants for reviews.',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: {
            200: {
              description: 'Paginated past hosted games with participants and review status',
            },
          },
        },
      },
      '/api/my-games/past/joined': {
        get: {
          tags: ['My Games'],
          summary: 'Get past accepted joined games',
          description:
            'Your past ACCEPTED join requests. Game status is treated as COMPLETED for past games.',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: { 200: { description: 'Paginated past joined games' } },
        },
      },
      '/api/join-requests/{id}/accept': {
        patch: {
          tags: ['Join Requests'],
          summary: 'Accept a join request',
          description:
            'Host-only. Sets JoinRequestStatus to `ACCEPTED` (no request body). May also set GameStatus to `FULL` when spots are filled. Creates a chat conversation.',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'Request accepted (status ACCEPTED)',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: { $ref: '#/components/schemas/JoinRequest' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/join-requests/{id}/decline': {
        patch: {
          tags: ['Join Requests'],
          summary: 'Decline a join request',
          description:
            'Host-only. Sets JoinRequestStatus to `DECLINED` (no request body). There is no generic status update endpoint.',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'Request declined (status DECLINED)',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: { $ref: '#/components/schemas/JoinRequest' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/profile/me': {
        get: {
          tags: ['Profile'],
          summary: 'Get my profile',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Profile data' } },
        },
        patch: {
          tags: ['Profile'],
          summary: 'Update my profile',
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/UpdateProfileRequest' } },
            },
          },
          responses: { 200: { description: 'Profile updated' } },
        },
      },
      '/api/location/search': {
        get: {
          tags: ['Location'],
          summary: 'Search UK and Ireland locations by address or postcode',
          description:
            'Public endpoint; no login required. Searches the United Kingdom and Republic of Ireland. The `q` value may be a postcode, Eircode, street address, town, city, place name, or golf course name.',
          parameters: [
            {
              name: 'q',
              in: 'query',
              required: true,
              description: 'UK/Ireland address, place name, postcode, Eircode, or course name',
              schema: { type: 'string', example: 'SW1A 1AA' },
            },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: { 200: { description: 'Paginated UK and Ireland location suggestions' } },
        },
      },
      '/api/courses': {
        get: {
          tags: ['Courses'],
          summary: 'Get or search all golf course names',
          description:
            'Public endpoint; no login required. Returns the stored 2,861-course catalogue in alphabetical order; IDs are assigned in that same order. Use `search` for case-insensitive autocomplete. After selection, call `/api/courses/{courseId}/locations`.',
          parameters: [
            {
              name: 'search',
              in: 'query',
              description: 'Optional partial course name',
              schema: { type: 'string', example: 'Sunningdale' },
            },
          ],
          responses: {
            200: {
              description: 'All matching golf course names (no pagination)',
            },
          },
        },
      },
      '/api/courses/{courseId}/locations': {
        get: {
          tags: ['Courses'],
          summary: 'Get location suggestions for a selected golf course',
          description:
            'Public endpoint; no login required. Uses the stored course name to find matching Nominatim location suggestions in the UK and Republic of Ireland. The response includes the selected course and paginated suggestions.',
          parameters: [
            {
              name: 'courseId',
              in: 'path',
              required: true,
              schema: { type: 'integer' },
              example: 1487,
            },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', default: 10, maximum: 100 },
            },
          ],
          responses: {
            200: { description: 'Selected course and matching location suggestions' },
            404: { description: 'Golf course not found' },
          },
        },
      },
      '/api/location/reverse': {
        get: {
          tags: ['Location'],
          summary: 'Reverse geocode coordinates',
          description: 'Public endpoint; no login required.',
          parameters: [
            { name: 'lat', in: 'query', schema: { type: 'number' }, description: 'Alias for latitude' },
            { name: 'lon', in: 'query', schema: { type: 'number' }, description: 'Alias for longitude' },
            { name: 'latitude', in: 'query', schema: { type: 'number' } },
            { name: 'longitude', in: 'query', schema: { type: 'number' } },
          ],
          responses: { 200: { description: 'Location details' } },
        },
      },
      '/api/chat/conversations': {
        get: {
          tags: ['Chat'],
          summary: 'Get all conversations',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: { 200: { description: 'Paginated conversation list' } },
        },
      },
      '/api/chat/conversations/{conversationId}/messages': {
        get: {
          tags: ['Chat'],
          summary: 'Get messages in a conversation',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'conversationId', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: { 200: { description: 'Paginated message list' } },
        },
        post: {
          tags: ['Chat'],
          summary: 'Send a message',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'conversationId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['content'],
                  properties: { content: { type: 'string' } },
                },
              },
            },
          },
          responses: { 201: { description: 'Message sent' } },
        },
      },
      '/api/chat/conversations/{conversationId}/seen': {
        patch: {
          tags: ['Chat'],
          summary: 'Mark messages as seen',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'conversationId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['messageIds'],
                  properties: {
                    messageIds: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Messages marked as seen' } },
        },
      },
      '/api/chat/messages/{messageId}': {
        patch: {
          tags: ['Chat'],
          summary: 'Edit a message',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'messageId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['content'],
                  properties: { content: { type: 'string' } },
                },
              },
            },
          },
          responses: { 200: { description: 'Message edited' } },
        },
        delete: {
          tags: ['Chat'],
          summary: 'Delete a message',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'messageId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'Message deleted' } },
        },
      },
      '/api/reviews/{gameId}': {
        post: {
          tags: ['Reviews'],
          summary: 'Submit a single player rating (1-5, no message)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'gameId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/SubmitReviewRequest' } },
            },
          },
          responses: { 201: { description: 'Review submitted' } },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
