# MatchVantage: Smart Student-Job Matching Platform

A full-stack web application designed to match student skillsets and preferences with relevant employer job postings using a client-side weighted scoring algorithm. Built with a Python-Flask backend and a glassmorphic front-end UI.

## Tech Stack
- **Backend**: Python, Flask, Flask-Login, Flask-SQLAlchemy (SQLite Database)
- **Frontend**: HTML5, Vanilla CSS3 (Custom variables, glassmorphism), ES6 JavaScript (No-module mode)
- **Testing**: Automated integration checks (`verifyFlask.py`) and algorithm validation (`verifyMatches.js`)

---

## How to Set Up and Run (Command Line)

Follow these steps in your terminal (Command Prompt, PowerShell, or bash):

### 1. Clone or Extract the Repository
Navigate to the project root directory:
```bash
cd candidate-job-matching-platform
```

### 2. Install Dependencies
Install all required Python packages from the `requirements.txt` list:
```bash
pip install -r requirements.txt
```

### 3. Run the Platform
Start the Flask web application:
```bash
python app.py
```
This command compiles the database, initializes SQLite schemas, seeds initial mock data (5 students, 5 jobs, and recruiters), and binds the server. 

Open your browser and navigate to:
```text
http://127.0.0.1:5000
```

---

## Testing & Verification

You can run automated test scripts to ensure the scoring engine and backend APIs behave as expected:

### 1. Test Backend APIs & Database
To test Flask endpoints, logins, and registrations, run:
```bash
python verifyFlask.py
```

### 2. Test Scoring Logic
To verify the math algorithm (skills, experience, location, and salary calculations), run:
```bash
node verifyMatches.js
```
