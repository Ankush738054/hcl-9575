# Job Portal & Applicant Tracking System

## Overview

This project is a full-stack job portal and applicant tracking system. It provides public job search, role-based accounts, candidate profiles and applications, recruiter job and applicant management, and an admin dashboard.

The backend is a Spring Boot REST API. The frontend is a React and TypeScript single-page application served by Nginx. Docker Compose runs MySQL, the backend, and the frontend together.

## Live Deployment

Deployed on AWS EC2 with Docker Compose over HTTP. The instance may be stopped to save credits.

## Features by Role

### Candidate

- Register, log in, and log out.
- Search and view public job listings.
- Create or update a candidate profile.
- Apply to a job.
- View application history.
- Withdraw an application while the application status allows it.

### Recruiter

- Register or log in as a recruiter.
- Create or update the recruiter company profile.
- Create, edit, view, and close jobs.
- View applications for a job.
- Change application status through supported workflow transitions.

### Admin

- View platform users and filter them by role or active status.
- Activate or deactivate a user.
- View dashboard statistics for users, jobs, and applications.

## Tech Stack

| Area | Technology |
|---|---|
| Backend | Java 21, Spring Boot 4.2, Spring MVC, Spring Security, Spring Data JPA |
| Authentication | JWT and BCrypt password encoding |
| Database | MySQL 8.4 in Docker; integration tests use MySQL 8.0 Testcontainers |
| API documentation | SpringDoc OpenAPI and Swagger UI |
| Frontend | React 19, TypeScript 7, React Router 7, Axios |
| Styling | Tailwind CSS 4 |
| Frontend server | Nginx |
| Containers | Docker and Docker Compose |
| CI | Jenkins with Maven and Docker |

## Architecture

```mermaid
flowchart LR
    Browser -->|HTTP| Nginx["Nginx frontend"]
    Nginx -->|/api/v1| Backend["Spring Boot API"]
    Backend -->|JPA| MySQL["MySQL database"]
    Backend -->|JWT| Browser
```

The frontend container exposes port 80 internally. Docker Compose publishes it on host port `3001` by default. The backend is published on host and container port `8080`. Nginx proxies `/api/` requests to the backend container.

## Project Structure

```text
Job-Portal/
├── Backend/
│   ├── src/main/java/org/hcl/backend/
│   ├── src/main/resources/application.properties
│   ├── src/test/java/
│   ├── Dockerfile
│   └── pom.xml
├── Frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── routes/
│   ├── nginx.conf
│   ├── Dockerfile
│   ├── vite.config.ts
│   └── package.json
├── jenkins/Dockerfile
├── docker-compose.yml
└── Jenkinsfile
```

## Environment Variables

Create a local `.env` file in the `Job-Portal` directory for Docker Compose. Use placeholders only; do not commit real secrets.

| Variable | Purpose | Placeholder |
|---|---|---|
| `FRONTEND_PORT` | Host port for the frontend; defaults to `3001` | `<host-port>` |
| `DB_PASSWORD` | MySQL root password and backend database password | `<database-password>` |
| `DB_USERNAME` | Database username | `<database-username>` |
| `SPRING_DATASOURCE_URL` | JDBC MySQL connection URL; set by Docker Compose | `<jdbc-url>` |
| `JWT_SECRET` | Secret used to sign and verify JWT tokens | `<jwt-secret>` |
| `JWT_EXPIRATION_MS` | JWT validity period in milliseconds; defaults to `86400000` | `<milliseconds>` |
| `ADMIN_NAME` | Initial administrator display name | `<admin-name>` |
| `ADMIN_EMAIL` | Initial administrator email | `<admin-email>` |
| `ADMIN_PASSWORD` | Initial administrator password | `<admin-password>` |
| `CORS_ALLOWED_ORIGIN` | Allowed frontend origin; defaults to `http://localhost:5173` | `<frontend-origin>` |
| `APP_FRONTEND_URL` | Public frontend base URL used in password reset links; Docker defaults to `http://localhost:3001` | `<public-frontend-url>` |
| `APP_STORAGE_DIR` | Local folder for uploaded resumes and images; defaults to `./uploads` (`docker-compose` uses `/app/uploads`) | `/app/uploads` |
| `MAIL_HOST` | SMTP host; defaults to `smtp.gmail.com` | `smtp.gmail.com` |
| `MAIL_PORT` | SMTP port; defaults to `587` | `587` |
| `MAIL_USERNAME` | Gmail address used for SMTP authentication | `<gmail-address>` |
| `MAIL_PASSWORD` | Gmail App Password (not your normal Gmail password) | `<gmail-app-password>` |
| `MAIL_FROM` | Sender address; defaults to `MAIL_USERNAME` when unset | `<sender-email>` |
| `VITE_API_BASE_URL` | Frontend API base path in production builds; Docker defaults to `/api/v1` | `<api-base-url>` |

### Gmail App Password Setup

1. Turn on 2-Step Verification on the Google account you will send emails from.
2. Create an App Password under **Google Account → Security → App passwords**.
3. Set `MAIL_USERNAME` to your Gmail address and `MAIL_PASSWORD` to the generated App Password in your local or server `.env` file.
4. Never commit `.env` or real credentials to Git.

## Email Verification & Password Reset Flow

- **Registration & OTP:** Registering creates the user with `email_verified = false`, stores a BCrypt-hashed 6-digit OTP (valid for `10` minutes), and sends the email after the database commit. If sending fails, registration still succeeds so the user can resend later.
- **OTP Limits:** Max `5` failed verification attempts per OTP (failed attempts are persisted even when returning `400`; the 5th failure blocks with `429`). Resending has a `60`-second cooldown and a limit of `3` resends per hour (rolling window, not a permanent lock).
- **Login:** Password and active status are checked first; unverified accounts receive `403` only after the correct password is provided.
- **Password Reset:** `forgot-password` and `resend-otp` always return generic `200` messages to avoid revealing which accounts exist. Reset tokens are SHA-256 hashed and valid for `30` minutes. A successful password reset also marks the user's email as verified.

## Existing Database Migration (Upgrading from v1.0)

Before starting the new backend against an existing database:

1. **Back up the database** (e.g., with `mysqldump`).
2. Run the following SQL **BEFORE** starting the new backend so all existing users are marked verified:

```sql
ALTER TABLE users ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT TRUE;
```

3. Start the new backend. New registrations will explicitly set `email_verified = false`, and `AdminSeed` will ensure the seeded admin user is marked verified.

## v2.1 Features & Existing Database Upgrade

v2.1 adds PDF resume management (max 2 per candidate, 2MB max per file, 3MB max request), apply-with-resume, richer candidate/recruiter profile fields (`about`, `location`, `linkedinUrl`, `githubUrl`, `portfolioUrl`, `designation`), and JPG/PNG image uploads (profile photo, cover image, company logo/cover).

### Upgrade Steps (v2.0 → v2.1)

1. **Back up the MySQL database** (e.g., with `mysqldump`).
2. Run the three SQL migration scripts in order **BEFORE** starting the new backend:
   1. `Backend/src/main/resources/db/migration/v2_1_resumes.sql`
   2. `Backend/src/main/resources/db/migration/v2_1_profiles.sql`
   3. `Backend/src/main/resources/db/migration/v2_1_images.sql`
3. Start the updated stack with `docker compose up -d --build`.

### Uploads Volume & Backup

Uploaded files are persisted in the Docker named volume `uploads_data` mounted at `/app/uploads` inside the `backend` container.

Example backup command:

```bash
docker run --rm -v <project-name>_uploads_data:/data:ro -v "$(pwd)":/backup alpine tar czf /backup/uploads-backup.tar.gz -C /data .
```

> **Warning:** `docker compose down -v` removes **both** the database volume (`db_data`) and the uploaded files volume (`uploads_data`). This permanently deletes all database records and uploaded resumes/images.

The Docker Compose file sets `DB_USERNAME` to `root`. The backend also reads optional `.env` properties during local development.

## Run with Docker Compose

Requirements:

- Docker
- Docker Compose

Create `.env` in the `Job-Portal` directory:

```text
FRONTEND_PORT=3001
DB_PASSWORD=<database-password>
JWT_SECRET=<jwt-secret>
ADMIN_NAME=<admin-name>
ADMIN_EMAIL=<admin-email>
ADMIN_PASSWORD=<admin-password>
APP_FRONTEND_URL=<public-frontend-url>
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=<gmail-address>
MAIL_PASSWORD=<gmail-app-password>
MAIL_FROM=<sender-email>
```

On a deployed server, set `APP_FRONTEND_URL` to the public URL users open in their browser (for example `http://<server-public-ip>` or `https://<your-domain>`) so password reset links point to the right address.

Start the application:

```bash
cd Job-Portal
docker compose up -d --build
```

Open:

- Frontend: `http://localhost:3001`
- Backend API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

Set `FRONTEND_PORT` to another host port to change the frontend address.

Stop the application:

```bash
docker compose down
```

`docker compose down -v` also removes the persisted MySQL volume.

## Run Locally for Development

Requirements:

- Java 21
- Maven, or the included Maven wrapper
- Node.js 22 or a compatible Node.js version
- A running MySQL database

1. Start MySQL and create a database named `job_portal`.
2. Configure database and application variables in `Backend/.env` or your shell.

Example variable names:

```text
DB_USERNAME=<database-username>
DB_PASSWORD=<database-password>
JWT_SECRET=<jwt-secret>
ADMIN_NAME=<admin-name>
ADMIN_EMAIL=<admin-email>
ADMIN_PASSWORD=<admin-password>
JWT_EXPIRATION_MS=86400000
CORS_ALLOWED_ORIGIN=http://localhost:5173
APP_FRONTEND_URL=http://localhost:5173
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=<gmail-address>
MAIL_PASSWORD=<gmail-app-password>
MAIL_FROM=<sender-email>
```

Start the backend:

```bash
cd Job-Portal/Backend
./mvnw spring-boot:run
```

On Windows PowerShell, use `./mvnw.cmd spring-boot:run` if the shell wrapper command is not available.

Start the frontend in another terminal:

```bash
cd Job-Portal/Frontend
npm ci
npm run dev
```

Vite runs on the default Vite port `5173`. It proxies `/api/v1` requests to `http://localhost:8080`.

## API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a candidate or recruiter |
| `POST` | `/api/v1/auth/login` | Public | Log in and receive a JWT |
| `POST` | `/api/v1/auth/verify-email` | Public | Verify email using the 6-digit OTP |
| `POST` | `/api/v1/auth/resend-otp` | Public | Resend a verification OTP (generic response) |
| `POST` | `/api/v1/auth/forgot-password` | Public | Request a password reset link (generic response) |
| `POST` | `/api/v1/auth/reset-password` | Public | Reset password using a valid reset token |
| `GET` | `/api/v1/jobs` | Public | Search and page through jobs |
| `GET` | `/api/v1/jobs/{id}` | Public | Get one job |
| `POST` | `/api/v1/jobs` | Recruiter | Create a job |
| `PUT` | `/api/v1/jobs/{id}` | Recruiter | Update a job |
| `PATCH` | `/api/v1/jobs/{id}/close` | Recruiter or Admin | Close a job |
| `GET` | `/api/v1/recruiter/jobs` | Recruiter | List the recruiter jobs |
| `GET` | `/api/v1/recruiters/me/company` | Recruiter | Get the recruiter company |
| `PUT` | `/api/v1/recruiters/me/company` | Recruiter | Create or update the recruiter company |
| `GET` | `/api/v1/candidates/me` | Candidate | Get the candidate profile |
| `PUT` | `/api/v1/candidates/me` | Candidate | Create or update the candidate profile |
| `POST` | `/api/v1/candidates/me/resumes` | Candidate | Upload a PDF resume (max 2, 2MB each) |
| `GET` | `/api/v1/candidates/me/resumes` | Candidate | List non-deleted resumes (newest first) |
| `GET` | `/api/v1/candidates/me/resumes/{id}/download` | Candidate | Download own resume PDF |
| `DELETE` | `/api/v1/candidates/me/resumes/{id}` | Candidate | Delete (or soft-delete if used) a resume |
| `PUT` / `GET` / `DELETE` | `/api/v1/candidates/me/photo` | Candidate | Upload, view, or remove profile photo |
| `PUT` / `GET` / `DELETE` | `/api/v1/candidates/me/cover` | Candidate | Upload, view, or remove cover image |
| `GET` / `PUT` | `/api/v1/recruiters/me/profile` | Recruiter | Get or update recruiter designation |
| `PUT` / `GET` / `DELETE` | `/api/v1/recruiters/me/photo` | Recruiter | Upload, view, or remove recruiter photo |
| `PUT` / `DELETE` | `/api/v1/recruiters/me/company/logo` | Recruiter | Upload or remove company logo |
| `PUT` / `DELETE` | `/api/v1/recruiters/me/company/cover` | Recruiter | Upload or remove company cover |
| `GET` | `/api/v1/companies/{id}/logo` | Public | Fetch company logo image |
| `GET` | `/api/v1/companies/{id}/cover` | Public | Fetch company cover image |
| `POST` | `/api/v1/jobs/{jobId}/applications` | Candidate | Apply to a job (requires `resumeId`) |
| `GET` | `/api/v1/applications/me` | Candidate | List candidate applications |
| `PATCH` | `/api/v1/applications/{id}/withdraw` | Candidate | Withdraw an application |
| `GET` | `/api/v1/jobs/{jobId}/applications` | Recruiter | List applicants for a job |
| `GET` | `/api/v1/applications/{id}/resume` | Recruiter | Download applicant resume PDF |
| `GET` | `/api/v1/applications/{id}/candidate-photo` | Recruiter | View applicant profile photo |
| `GET` | `/api/v1/applications/{id}/candidate-cover` | Recruiter | View applicant cover image |
| `PATCH` | `/api/v1/applications/{id}/status` | Recruiter | Update an application status |
| `GET` | `/api/v1/admin/users` | Admin | List and filter users |
| `PATCH` | `/api/v1/admin/users/{id}/status` | Admin | Activate or deactivate a user |
| `GET` | `/api/v1/admin/stats` | Admin | Get admin dashboard statistics |

## Tests

The backend test suite uses JUnit 5, Spring test support, MockMvc, and Testcontainers.

Run all backend tests:

```bash
cd Job-Portal/Backend
./mvnw test
```

On Windows:

```powershell
cd Job-Portal\Backend
.\mvnw.cmd test
```

Jenkins publishes Maven Surefire XML reports from `Backend/target/surefire-reports/*.xml`.

The frontend `package.json` has build and development scripts but no configured test script or frontend test suite.

## Jenkins Pipeline

The `Jenkinsfile` runs on any Jenkins agent and has three stages:

1. Compile the backend with Maven.
2. Run backend tests and collect JUnit XML reports.
3. Build Docker images for `jobportal-backend` and `jobportal-frontend`.

The Jenkins environment includes test-only build values. The repository does not include an automated deployment stage in this pipeline.

The `jenkins/Dockerfile` provides a Jenkins LTS JDK 21 image with Docker CLI and Maven installed.

## AWS Deployment Steps

The following steps match the Docker Compose setup. AWS resource names and server addresses are not stored in this repository.

1. Create an Ubuntu EC2 instance (ARM, `t4g.small`) with a 20 GB disk.
2. In the security group, allow TCP `80` from anywhere and TCP `22` only from your own IP. Do not open `8080` or `3306`.
3. Install Docker with the Compose plugin, and add 2 GB of swap.
4. Clone the branch: `git clone -b job-portal <repository-url> app`
5. In `app/Job-Portal`, create `.env` with strong secret values and `FRONTEND_PORT=80`.
6. Run `docker compose up -d --build`.
7. Open `http://<server-public-ip>` in a browser.
8. Check with `docker compose ps` and `docker compose logs`.

The Jenkins pipeline builds images but does not publish or deploy them to AWS. AWS deployment is currently a manual Docker Compose deployment.

## Known Limitations

- Deployment configuration uses HTTP. HTTPS and TLS certificates are not configured yet.
- Docker Compose publishes the backend directly on port `8080`.
- No domain name is configured.
- The repository does not contain AWS provisioning scripts, Terraform, or CloudFormation.
- The Jenkins pipeline does not push images or deploy them to EC2.
- Frontend automated tests are not configured.

## Future Scope

- AI Resume Analyzer is not built yet.
- Add HTTPS and a TLS-enabled domain or load balancer.
- Add automated image publishing and EC2 deployment from Jenkins.
- Add frontend test coverage.
- Add stronger production secret management and infrastructure provisioning.
