@echo off
echo ==================================================
echo   Starting Candidate-Job Matching Platform (MatchVantage)
echo ==================================================
echo.

:: Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in your PATH.
    echo Please install Python from https://www.python.org/ and check "Add Python to PATH".
    pause
    exit /b 1
)

echo [INFO] Verifying Python dependencies...
python -c "import flask, flask_sqlalchemy, flask_login, werkzeug" >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Missing dependencies detected. Installing requirements...
    pip install -r requirements.txt
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies. Please run 'pip install -r requirements.txt' manually.
        pause
        exit /b 1
    )
)

echo [INFO] Launching Flask server...
echo Server will run at http://127.0.0.1:5000/
echo Press Ctrl+C in this window to stop the server.
echo.
python app.py
pause
