-- ConChordia database schema (PostgreSQL)
-- Every CRM table has a user_id so one artist can never see another's data.
-- Run with: npm run db:init

DROP TABLE IF EXISTS organization_assignments,
  organization_members, organizations,
  transactions, opportunities, interactions, follow_ups,
  booking_performers, bookings, project_collaborators, projects,
  contact_connections, contacts, password_resets, users CASCADE;

-- ---------- Accounts (signup.html / login.html) ----------
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  phone         VARCHAR(30)  UNIQUE,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  account_type  VARCHAR(20) NOT NULL DEFAULT 'artist' CHECK (account_type IN ('artist', 'manager')),
  stage_name    VARCHAR(150),            -- artist-profile.html
  genres        TEXT[],
  bio           TEXT,
  location      VARCHAR(150),            -- artist-profile.html "City, State"
  socials       JSONB        NOT NULL DEFAULT '{}',  -- {"instagram": "...", "tiktok": "...", "youtube": "...", "spotify": "..."}
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------- Password reset links (forgot-password.html / reset-password.html) ----------
-- Only a SHA-256 hash of the token is stored, so a leaked database can't be used to reset passwords.
CREATE TABLE password_resets (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT        NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Contacts + relationship status (features i, vii) ----------
CREATE TABLE contacts (
  id                  SERIAL PRIMARY KEY,
  user_id             INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                VARCHAR(150) NOT NULL,
  stage_name          VARCHAR(150),
  role                VARCHAR(50),   -- artist, producer, engineer, DJ, promoter, venue, manager...
  genres              TEXT[],
  email               VARCHAR(255),
  phone               VARCHAR(30),
  socials             JSONB DEFAULT '{}',  -- {"instagram": "...", "spotify": "..."}
  location            VARCHAR(150),
  relationship_status VARCHAR(30) NOT NULL DEFAULT 'New Contact'
    CHECK (relationship_status IN ('New Contact', 'Warm Lead', 'Active Partner', 'Frequent Collaborator')),
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- "Who I know through whom" edges (feature ix, network.html)
CREATE TABLE contact_connections (
  id              SERIAL PRIMARY KEY,
  user_id         INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_a       INT REFERENCES contacts(id) ON DELETE CASCADE,
  contact_b       INT REFERENCES contacts(id) ON DELETE CASCADE,
  description     VARCHAR(255),
  strength        VARCHAR(20) NOT NULL DEFAULT 'New',
  connected_date  DATE,
  connection_type VARCHAR(30) NOT NULL DEFAULT 'Introduced',
  notes           TEXT,

  CHECK (
    contact_a IS NULL
    OR contact_b IS NULL
    OR contact_a <> contact_b
  ),

  CHECK (
    contact_a IS NOT NULL
    OR contact_b IS NOT NULL
  )
);

-- ---------- Collaboration tracker (feature iii, projects.html) ----------
CREATE TABLE projects (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  type        VARCHAR(30) NOT NULL DEFAULT 'Song',   -- Song, Album, EP, Video, ...
  status      VARCHAR(30) NOT NULL DEFAULT 'Not Started'
    CHECK (status IN ('Not Started', 'In Progress', 'On Hold', 'Completed')),
  deadline    DATE,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE project_collaborators (
  project_id  INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  contact_id  INT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  credit      VARCHAR(100),           -- "ft.", "producer", "mix engineer"
  PRIMARY KEY (project_id, contact_id)
);

-- ---------- Booking tracker (feature iv, calendar.html "Upcoming Events") ----------
CREATE TABLE bookings (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  venue_name  VARCHAR(200),
  venue_city  VARCHAR(150),
  venue_contact_id INT REFERENCES contacts(id) ON DELETE SET NULL,
  starts_at   TIMESTAMPTZ NOT NULL,
  status      VARCHAR(30) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Inquiry', 'Pending', 'Confirmed', 'Completed', 'Cancelled')),
  fee         NUMERIC(10, 2) DEFAULT 0,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_performers (
  booking_id  INT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  contact_id  INT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  PRIMARY KEY (booking_id, contact_id)
);

-- ---------- Communication + follow-ups (feature vi) ----------
CREATE TABLE follow_ups (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id  INT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  due_date    DATE NOT NULL,
  reason      VARCHAR(255),
  completed   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE interactions (               -- meeting notes / communication history
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id  INT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  channel     VARCHAR(30),              -- email, text, call, DM, in person
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  summary     TEXT NOT NULL
);

-- ---------- Opportunity pipeline (feature v) ----------
CREATE TABLE opportunities (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  type        VARCHAR(50),              -- gig, sponsorship, feature, playlist, audition...
  source      VARCHAR(200),
  stage       VARCHAR(30) NOT NULL DEFAULT 'Just Found'
    CHECK (stage IN ('Just Found', 'Applied', 'Under Review', 'Accepted', 'Booked', 'Rejected')),
  deadline    DATE,
  contact_id  INT REFERENCES contacts(id) ON DELETE SET NULL,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Revenue tracking (feature viii) ----------
CREATE TABLE transactions (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        VARCHAR(10) NOT NULL CHECK (kind IN ('income', 'expense')),
  amount      NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  description VARCHAR(255),
  booking_id  INT REFERENCES bookings(id) ON DELETE SET NULL,
  project_id  INT REFERENCES projects(id) ON DELETE SET NULL,
  contact_id  INT REFERENCES contacts(id) ON DELETE SET NULL,
  due_date    DATE,                     -- for outstanding balances
  paid        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ON contacts (user_id);
CREATE INDEX ON projects (user_id);
CREATE INDEX ON bookings (user_id, starts_at);
CREATE INDEX ON follow_ups (user_id, due_date);
CREATE INDEX ON opportunities (user_id, stage);
CREATE INDEX ON transactions (user_id);

CREATE TABLE IF NOT EXISTS organizations (
    id SERIAL PRIMARY KEY,
    owner_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL
        CHECK (type IN ('team', 'collective')),
    artist_code VARCHAR(11) NOT NULL UNIQUE,
    admin_code VARCHAR(11) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        (type = 'team' AND admin_code IS NULL)
        OR
        (type = 'collective' AND admin_code IS NOT NULL)
    )
);

CREATE TABLE IF NOT EXISTS organization_members (
    organization_id INT NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,
    user_id INT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    member_role VARCHAR(20) NOT NULL
        CHECK (member_role IN ('artist', 'admin')),
    permissions JSONB NOT NULL DEFAULT '{
        "contacts": "none",
        "projects": "none",
        "bookings": "none",
        "opportunities": "none",
        "revenue": "none"
    }'::jsonb,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_organizations_owner
ON organizations(owner_id);

CREATE INDEX IF NOT EXISTS idx_organization_members_user
ON organization_members(user_id);

/* Additional contact fields */
ALTER TABLE contacts
ADD COLUMN IF NOT EXISTS company VARCHAR(150);

/* Additional project fields */
ALTER TABLE projects
ADD COLUMN IF NOT EXISTS fee NUMERIC,
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30)
    DEFAULT 'Not Applicable',
ADD COLUMN IF NOT EXISTS manual_collaborators JSONB
    DEFAULT '[]'::jsonb;

/* Calendar event categories */
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS category VARCHAR(30)
    DEFAULT 'Booking';

/* Additional opportunity fields */
ALTER TABLE opportunities
ADD COLUMN IF NOT EXISTS estimated_value NUMERIC,
ADD COLUMN IF NOT EXISTS organization TEXT,
ADD COLUMN IF NOT EXISTS opportunity_link TEXT;

/* Additional revenue fields */
ALTER TABLE transactions
ADD COLUMN IF NOT EXISTS category VARCHAR(100),
ADD COLUMN IF NOT EXISTS transaction_date DATE,
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50),
ADD COLUMN IF NOT EXISTS notes TEXT,
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30);

/* Administrator and artist assignments */
CREATE TABLE IF NOT EXISTS organization_assignments (
    organization_id INT NOT NULL,
    admin_id INT NOT NULL,
    artist_id INT NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (organization_id, admin_id, artist_id),

    FOREIGN KEY (organization_id, admin_id)
        REFERENCES organization_members(organization_id, user_id)
        ON DELETE CASCADE,

    FOREIGN KEY (organization_id, artist_id)
        REFERENCES organization_members(organization_id, user_id)
        ON DELETE CASCADE,

    CHECK (admin_id <> artist_id)
);

CREATE INDEX IF NOT EXISTS idx_assignments_admin
ON organization_assignments(organization_id, admin_id);

CREATE INDEX IF NOT EXISTS idx_assignments_artist
ON organization_assignments(organization_id, artist_id);