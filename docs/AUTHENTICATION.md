
# Authentication and Authorization

Krikbuzz Live uses JWT Bearer authentication
and server-side role-based access control.

## Roles

- fan: Regular registered user.
- admin: Privileged simulator administrator.

Public signup always creates a fan account.
Admin accounts are provisioned through a
controlled database seed script.

## Endpoints

### POST /api/auth/signup

Request:

    {
      "name": "Test Fan",
      "email": "fan@example.com",
      "password": "Cricket@12345"
    }

Success: HTTP 201

Returns a JWT token and public user object.

### POST /api/auth/login

Request:

    {
      "email": "fan@example.com",
      "password": "Cricket@12345"
    }

Success: HTTP 200

Returns a JWT token and public user object.

### GET /api/auth/me

Requires:

    Authorization: Bearer <token>

Returns the authenticated user.

### POST /api/matches/:id/simulate

Requires a valid admin token.

Currently returns HTTP 501 for authorized
admins until the simulator is implemented.

## Security

- Password hashing with bcrypt and 12 rounds.
- JWT signature and expiration validation.
- Issuer and audience verification.
- Server-side role verification.
- Request validation with Zod.
- Authentication endpoint rate limiting.
- Database-enforced unique email addresses.
- No password hashes in API responses.
- Environment-based secret management.

## HTTP Status Codes

- 200: Successful request
- 201: Account created
- 400: Invalid input
- 401: Authentication failed
- 403: Insufficient permissions
- 404: Resource not found
- 409: Duplicate email
- 429: Too many requests
- 501: Simulator not implemented

## Current Limitations

JWT access tokens are stored in browser
sessionStorage. Logout clears the local
session but does not revoke an already
issued token on the server.

Authentication rate limiting uses local
memory and will require shared Redis
storage for multiple server instances.

Email verification, password recovery
and refresh-token rotation are not yet
implemented.
