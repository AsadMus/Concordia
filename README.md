
# ConChordia

A Music Industry Customer Relationship Management System

California State University, San Bernardino  
CSE 4050 - Web Application Development  
Fall 2026

## Development Team

- Lyss Advincula
- Daniel Garibay
- Asad Muscati
- Juan Raya
- Jacob Reynel

## Project Overview

ConChordia is a web-based customer relationship management
system designed for independent artists, managers, and music
industry professionals.

The application centralizes professional contacts, collaborations,
bookings, opportunities, financial records, and organization
memberships into one platform.

## Features

- User registration and authentication
- Artist and manager account types
- Personalized dashboard
- Professional profile management
- Contact and relationship management
- Project and collaboration tracking
- Calendar and booking management
- Calendar export in ICS format
- Opportunity pipeline management
- Revenue and expense tracking
- Interactive professional network mapping
- Team and collective management
- Administrator assignments
- Artist CRM access permissions
- Manager calendars with individual artist filters
- In-app deadline and payment notifications
- Account settings and password management
- Light, dark, and automatic themes

## Technologies

### Frontend

- HTML5
- CSS3
- JavaScript
- SVG
- REST API integration

### Backend

- Node.js
- Express.js
- PostgreSQL
- JSON Web Tokens (JWT)
- bcryptjs
- dotenv
- node-postgres (pg)

### Development Tools

- Visual Studio Code
- Git
- GitHub
- pgAdmin
- Chrome Developer Tools

## Project Structure

```text
Concordia/
    frontend/
        images/
        js/
            api.js
            profile-dropdown.js
            notifications.js
        dashboard.html
        artist-profile.html
        contacts.html
        projects.html
        calendar.html
        opportunities.html
        revenue.html
        network.html
        settings.html
        style.css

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

    README.md
```

## Installation Instructions

### 1. Install prerequisites

- Node.js LTS: https://nodejs.org
- PostgreSQL: https://www.postgresql.org/download/
- Git: https://git-scm.com
- pgAdmin

### 2. Clone the repository

```bash
git clone https://github.com/AsadMus/Concordia.git
cd Concordia
cd backend
```

### 3. Create the database

Open pgAdmin and connect to your PostgreSQL server.

Create a new database named:

```text
conchordia
```

### 4. Install dependencies

```bash
npm install
```

On Windows PowerShell, use `npm.cmd install` if script
execution is restricted.

### 5. Configure environment variables

Copy `.env.example` to `.env`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS or Linux:

```bash
cp .env.example .env
```

Update the environment variables in `.env`:

```env
PORT=3000
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/conchordia
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=7d
SHOW_RESET_LINK=true
APP_URL=http://localhost:3000
```

Replace YOUR_PASSWORD with your PostgreSQL password and
YOUR_LONG_RANDOM_SECRET with a secure random secret.

Never commit the .env file to GitHub.

### 6. Initialize the database

For a new, empty database only:

```bash
npm run db:init
```

WARNING: Database initialization drops existing application
tables. Do not run this command against a database containing
records you want to preserve.

Optional demonstration data:

```bash
npm run db:seed
```

### 7. Start the application

```bash
npm start
```

Windows PowerShell alternative:

```powershell
npm.cmd start
```

Open the application in your browser:

http://localhost:3000

Create an artist or manager account using the registration page.

## Running the Application Again

After the initial installation, start the application with:

```bash
cd backend
npm start
```

Do not initialize the database again during normal startup.

## Account Types

### Artist

Artists can manage their professional profiles, contacts,
projects, bookings, opportunities, revenue, and professional
connections.

Artists can also join teams and collectives through invitation
codes.

### Manager

Managers can manage their own CRM records, create organizations,
invite artists and administrators, and access authorized artist
records.

Manager calendars support individual artist filters and
color-coded events.

### Organization Administrator

Administrators can access assigned artists according to their
organization permissions.

Permissions support three access levels:

- None
- View
- Edit

Organization ownership and administrator access are checked
through the backend.

Organization owners cannot access artist contact records.
Assigned administrators may access contacts when authorized.

## Application Architecture

ConChordia uses a three-layer architecture:

1. Presentation Layer: HTML, CSS, and JavaScript.
2. Application Layer: Node.js and Express REST API.
3. Data Layer: PostgreSQL relational database.

The frontend communicates with the backend through authenticated
HTTP requests. The backend validates requests, checks access
permissions, and performs database operations.

## Security

- Password hashing using bcryptjs
- JWT-based authentication
- Authenticated API requests
- User-specific CRM records
- Organization membership and permission checks
- Parameterized database queries
- Environment variables for database credentials and secrets

## Notifications

The application generates in-app reminders from existing
database records.

Supported reminders include:

- Upcoming bookings
- Upcoming follow-ups
- Upcoming and overdue project deadlines
- Upcoming opportunity deadlines
- Upcoming and overdue expense payments

Notifications use a seven-day upcoming reminder window.

Managers can receive reminders for authorized artist records.

Notification preferences can be configured in Settings.

## Current Limitations

- Notification preferences are stored locally in the browser.
- Notifications are in-app reminders rather than email or push
  notifications.
- Calendar events belonging to managed artists are read-only
  within the manager calendar.
- Password reset links use a development workflow rather than
  an integrated email delivery service.
- Local data backups do not replace PostgreSQL database backups.
- Some privacy and appearance preferences are browser-local.

## Troubleshooting

| Problem | Solution |
|---|---|
| Database authentication failed | Check DATABASE_URL in .env |
| Database does not exist | Create the conchordia database |
| PostgreSQL connection refused | Verify PostgreSQL is running |
| Port 3000 already in use | Stop the existing server |
| npm script execution restricted | Use npm.cmd on Windows |
| Missing dependencies | Run npm install inside backend |
| Changes are not visible | Refresh with Ctrl+Shift+R |

## Repository

https://github.com/AsadMus/Concordia

Additional backend documentation is available in
[backend/README.md](backend/README.md).

## Academic Project

Developed for CSE 4050 - Web Application Development at
California State University, San Bernardino, Fall 2026.
