# Job Portal Web Application

A complete Flask final-project web application where job seekers can search and apply for jobs, employers can manage listings and applicants, and admins can manage users, jobs, and applications.

## Features

- User registration and login
- Role-based dashboards for Job Seekers, Employers, and Admins
- Employer job posting, editing, deleting, and applicant review
- Job search filters by keyword, location, and category
- Job seeker application flow with resume upload
- Admin panel for users, jobs, and applications
- SQLite database setup with demo data
- Bootstrap responsive UI

## Project Structure

```text
Complete_Job_Portal/
├── app.py
├── requirements.txt
├── README.md
├── templates/
├── static/
│   ├── css/style.css
│   └── js/script.js
└── uploads/
```

## Installation

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Open:

```text
http://127.0.0.1:5000
```

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@jobportal.com | admin123 |
| Employer | employer@jobportal.com | employer123 |
| Job Seeker | seeker@jobportal.com | seeker123 |

The database is created automatically on first run as `jobportal.db`.

## Submission Notes

Submit this project folder or the ZIP file. Include screenshots of the home page, job listing page, login page, dashboards, admin panel, and application form. A 2-5 minute demo video can show login, job posting, searching, applying, and admin management.
