# Hospital Management System

A full-stack Hospital Management System built with HTML, CSS, JavaScript, Node.js, Express and SQLite.

## Features
- Dashboard with patient, doctor, appointment and unpaid-bill summaries
- Patient registration, search, editing and deletion
- Doctor directory with specialties, consultation fees and availability
- Appointment scheduling with doctor time-slot conflict protection
- Appointment status tracking: Scheduled, Completed and Cancelled
- Billing records with Paid / Unpaid status
- Responsive interface for desktop and mobile
- SQLite database initialized automatically with sample doctors

## Requirements
- Node.js 18 or newer
- npm

## Run locally
```bash
npm install
npm start
```
Open **http://localhost:3000**.

For development:
```bash
npm run dev
```

## Project structure
```text
Hospital-Management-System/
├── data/                 # SQLite database created at runtime
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   └── database.js
├── .gitignore
├── package.json
├── server.js
└── README.md
```

## API overview
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard` | Dashboard statistics |
| GET, POST | `/api/patients` | List and register patients |
| PUT, DELETE | `/api/patients/:id` | Update and delete patients |
| GET, POST | `/api/doctors` | List and add doctors |
| PUT, DELETE | `/api/doctors/:id` | Update and delete doctors |
| GET, POST | `/api/appointments` | List and schedule appointments |
| PATCH, DELETE | `/api/appointments/:id` | Update or delete appointments |
| GET, POST | `/api/bills` | List and create bills |
| PATCH, DELETE | `/api/bills/:id` | Update or delete bills |

## Important
This is an educational/demo project, not a certified clinical system. It does not include authentication, role-based access, medical records, prescriptions, or production-grade privacy controls. Do not enter real patient data. Add authentication, authorization, audit logs, encryption, backups and security review before any real-world deployment.

## Author
Add your name and GitHub profile here.
