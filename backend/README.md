
# ConChordia Backend

The ConChordia backend provides a REST API using Node.js,
Express.js, and PostgreSQL.

The backend also serves the frontend application at:

http://localhost:3000

## Installation

See the [main README](../README.md) for complete installation
and configuration instructions.

## Available Commands

| Command | Description |
|---|---|
| npm install | Install backend dependencies |
| npm start | Start the application |
| npm run dev | Start with automatic server restarts |
| npm run db:init | Initialize database tables |
| npm run db:seed | Populate demonstration data |

WARNING: The database initialization command deletes existing
application tables. Only use it for a new database or an
intentional reset.

## Backend Structure

```text
backend/
    sql/
        schema.sql
    src/
        db/
        middleware/
        routes/
        server.js
    .env.example
    package.json
    README.md
```

## Authentication

ConChordia uses JSON Web Tokens for authentication and bcryptjs
for password hashing.

The login endpoint returns an authentication token and user
information.

Protected API requests include the following HTTP header:

```http
Authorization: Bearer YOUR_TOKEN
```

The frontend API helper in frontend/js/api.js handles
authenticated requests and session management.

## API Overview

| Endpoint | Purpose |
|---|---|
| /api/auth/signup | Account registration |
| /api/auth/login | Account authentication |
| /api/auth/me | Retrieve and update account information |
| /api/auth/password | Change account password |
| /api/contacts | Contact management |
| /api/projects | Project and collaboration management |
| /api/bookings | Calendar and booking management |
| /api/opportunities | Opportunity pipeline management |
| /api/transactions | Revenue and expense management |
| /api/transactions/summary | Financial summary |
| /api/network | Professional network management |
| /api/organizations | Team and collective management |

The CRM routes support record retrieval and modification through
the applicable GET, POST, PUT, PATCH, and DELETE methods.

## Organization Access

Organizations support three membership and management roles:

- Owner
- Administrator
- Artist

Owners manage organization memberships and administrator
assignments.

Administrators are assigned to specific artists and access
their CRM records according to organization permissions.

Artist CRM permissions include:

- Contacts
- Projects
- Bookings
- Opportunities
- Revenue

Permission levels are none, view, and edit.

Owners cannot access artist contact records. Assigned
administrators may access contacts when authorized.

## Artist CRM Endpoints

Retrieve authorized artist records:

```http
GET /api/organizations/:id/artist/:category?email=ARTIST_EMAIL
```

Update an authorized artist record:

```http
PUT /api/organizations/:id/artist/:category/:recordId
```

The update request includes the artist email and the fields
being updated.

Retrieve artist permissions:

```http
GET /api/organizations/:id/permissions?email=ARTIST_EMAIL
```

Organization access and record ownership are checked by the
backend before protected records are returned or modified.

## Database

The PostgreSQL schema is located at:

```text
sql/schema.sql
```

The database contains the following 15 tables:

| Table | Purpose |
|---|---|
| users | Account and profile information |
| password_resets | Password reset tokens |
| contacts | Professional contacts |
| contact_connections | Professional relationship connections |
| projects | Music projects |
| project_collaborators | Project collaborator relationships |
| bookings | Bookings and calendar events |
| booking_performers | Booking performer relationships |
| follow_ups | Contact follow-up records |
| interactions | Communication history |
| opportunities | Professional opportunities |
| transactions | Income and expenses |
| organizations | Teams and collectives |
| organization_members | Membership roles and permissions |
| organization_assignments | Administrator-to-artist assignments |

The schema uses primary keys, foreign keys, constraints, indexes,
and cascading relationships.

Some tables support planned or foundational functionality beyond
the features currently exposed in the frontend.

## Data Access and Security

- Personal CRM records are scoped to the authenticated user.
- Delegated artist access requires authorized organization
  membership.
- Administrator access is restricted to assigned artists.
- Record updates require appropriate edit access.
- Database queries use parameterized values.
- Passwords are stored as hashes.
- Database credentials and JWT secrets are configured through
  environment variables.

## Notification Integration

The frontend notification module retrieves existing CRM records
through authenticated API requests.

Reminders are generated from booking dates, project deadlines,
opportunity deadlines, follow-ups, and outstanding payments.

No separate notification database table is required for the
current implementation.

## Environment Variables

| Variable | Purpose |
|---|---|
| PORT | Application server port |
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET | Authentication token signing secret |
| JWT_EXPIRES_IN | Authentication token lifetime |
| SHOW_RESET_LINK | Development password reset link visibility |
| APP_URL | Application base URL |

Use .env.example as the configuration template.

Never commit the actual .env file.

## Development Notes

The application currently uses a development password reset
workflow. Production deployment would require additional
configuration, including secure hosting, HTTPS, production
secrets, and email delivery.

Notification preferences and certain interface preferences are
stored locally in the browser.

## Academic Project

ConChordia  
California State University, San Bernardino  
CSE 4050 - Web Application Development  
Fall 2026
