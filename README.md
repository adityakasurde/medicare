# MediCare

MediCare is a full-stack doctor appointment platform with patient, doctor, and administrator roles. It includes secure JWT login, doctor discovery, availability, appointment workflows, medical records, and administrative controls.

## Project layout

- `medicare_frontend` — Vite + React responsive web interface.
- `medicare_backend` — Spring Boot REST API, JPA entities, JWT security, Swagger, and MySQL configuration.

## Features

- Patient and doctor registration with BCrypt password hashing.
- JWT authentication and role-based Spring Security access.
- Doctor search and doctor availability endpoints.
- Protected patient appointment booking and status changes with double-booking protection.
- Doctor approval, rejection, completion, availability, and medical-record capabilities.
- Admin dashboard statistics, doctor activation, and specialization management.
- Responsive public, authentication, discovery, booking, and patient-dashboard UI.

## Run the backend

1. Install Apache Maven and ensure `mvn -version` works in the VS Code PowerShell terminal. This project does not include Maven Wrapper files (`mvnw` / `mvnw.cmd`), and it does not depend on IntelliJ's bundled Maven.
2. Set the local MySQL password only in the terminal: `$env:DB_PASSWORD = 'your-password'`.
3. From `medicare_backend`, run `mvn spring-boot:run` with Java 21 or newer installed.
4. Visit Swagger at `http://localhost:8080/swagger-ui/index.html`.

The default connection creates `medicare_db` if the MySQL user has permission. Configure `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET` for your environment; do not commit real secrets.

Default administrator credentials: `admin@medicare.local` / `Admin@123`.

## Run the frontend

1. In `medicare_frontend`, run `npm install` if dependencies are not already present.
2. Run `npm run dev`.
3. Open the URL shown by Vite (normally `http://localhost:5173`).

Set `VITE_API_URL=http://localhost:8080/api` if the API runs elsewhere.

## VS Code

Open the `Medicare` folder in VS Code. After Maven is installed globally, use **Terminal → Run Task** and choose **MediCare: Backend compile** or **MediCare: Run backend**. These tasks use the standard `mvn` command and have no machine-specific IDE paths. `.env.example` is documentation only; set the variables in your PowerShell session or configure them in your local VS Code launch environment.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/doctors`, `GET /api/doctors/{id}`, `GET /api/doctors/{id}/availability`
- `POST /api/appointments`, `GET /api/appointments/patient`, `GET /api/appointments/doctor`
- `PUT /api/appointments/{id}/approve|reject|cancel|reschedule|complete`
- `GET|PUT /api/patients/profile`, `GET /api/patients/medical-history`
- `GET|POST /api/medical-records`
- `GET /api/admin/dashboard` plus admin doctor/patient/appointment/specialization endpoints.

## Notes

This starter seeds an admin user, six specializations, and one active doctor. New doctor registrations begin in `PENDING` status until an admin activates them.
