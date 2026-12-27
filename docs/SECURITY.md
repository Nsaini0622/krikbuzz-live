
# Security

## Authentication

Krikbuzz Live uses JWT-based authentication and
bcrypt password hashing.

Protected endpoints verify user identity.
Admin operations require the admin role.

## Input Validation

Request payloads are validated using schemas.

JSON request bodies are size limited.

Malformed and oversized requests must return
appropriate client error responses.

## Rate Limiting

Authentication, fan chat and AI endpoints use
rate-limiting controls.

Redis provides shared rate-limit state when
distributed mode is enabled.

## Database

Prisma is used for database access.

Concurrent match updates use transaction controls.

Ball sequences and prediction identities have
database uniqueness constraints.

## AI Safety

Chat moderation rejects disallowed content.

Moderation failures are handled conservatively.

Match Q&A uses verified match context.

## Push Notifications

Push subscription endpoints are validated.

Provider endpoints are restricted to an allowlist.

Private VAPID credentials remain server-side.

## Secrets

Never commit:

- Database credentials
- JWT secrets
- AI provider API keys
- VAPID private keys
- Database backups

## Production Requirements

- HTTPS and WSS
- Restricted database and Redis access
- Secure environment variables
- Dependency vulnerability review
- Backup and restore testing
- Monitoring and error reporting

## Known Limitations

The current local deployment uses a single Redis
instance and a single PostgreSQL instance.

Push delivery is best effort.

Automated security tests do not constitute
an independent penetration test.

Browser voice recognition depends on browser
support and may use external speech services.
