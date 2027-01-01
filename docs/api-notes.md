# CampKart API Notes

- **Base Path**: `/api/v1/`
- **OpenAPI Schema**: `/api/schema/`
- **Interactive Swagger Docs**: `/api/docs/`
- **Error Envelope**: `{"detail": "...", "code": "..."}`
- **Authentication**: Short-lived JWT access token in memory (`Authorization: Bearer <token>`); refresh token stored in an `httpOnly` cookie.
