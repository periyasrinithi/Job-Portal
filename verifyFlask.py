# Flask Server Endpoint Integration Validator
# Run with: python verifyFlask.py

import subprocess
import time
import urllib.request
import urllib.parse
import json
import os
import sys

def run_tests():
    print("==================================================")
    print("   Flask Authentication & DB Endpoint Validator   ")
    print("==================================================\n")

    # Start Flask app as a subprocess
    db_file = os.path.join(os.path.dirname(__file__), 'instance', 'matchvantage.db')
    if os.path.exists(db_file):
        try:
            os.remove(db_file) # Start with fresh test database
        except Exception:
            pass

    server_process = None
    try:
        # Launch app.py
        server_process = subprocess.Popen(
            [sys.executable, 'app.py'],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        print("Starting Flask test server...")
        time.sleep(3.0) # Wait for server to bind
    except Exception as e:
        print(f"[FAIL] Could not start server: {e}")
        sys.exit(1)

    url_base = "http://127.0.0.1:5000"
    total_tests = 0
    passed_tests = 0

    def assert_test(condition, message):
        nonlocal total_tests, passed_tests
        total_tests += 1
        if condition:
            passed_tests += 1
            print(f"[PASS] {message}")
        else:
            print(f"[FAIL] {message}")

    try:
        # 1. Test Static Index serving
        req = urllib.request.Request(f"{url_base}/")
        with urllib.request.urlopen(req) as res:
            html = res.read().decode('utf-8')
            assert_test("MatchVantage" in html, "Static root should serve index.html containing branding.")

        # 2. Test Get seeded Students API
        req = urllib.request.Request(f"{url_base}/api/students")
        with urllib.request.urlopen(req) as res:
            students = json.loads(res.read().decode('utf-8'))
            assert_test(len(students) == 5, "Database should be seeded with 5 default students.")
            assert_test(students[0]['name'] == "Sarah Jenkins", "First seeded student should be Sarah Jenkins.")
            assert_test("React" in students[0]['skills'], "Sarah Jenkins should have React skill.")

        # 3. Test Get seeded Jobs API
        req = urllib.request.Request(f"{url_base}/api/jobs")
        with urllib.request.urlopen(req) as res:
            jobs = json.loads(res.read().decode('utf-8'))
            assert_test(len(jobs) == 5, "Database should be seeded with 5 default jobs.")
            assert_test(jobs[0]['company'] == "TechNexus Corp", "First job company should be TechNexus Corp.")

        # 4. Test User Registration
        register_data = json.dumps({
            "email": "teststudent@mit.edu",
            "password": "password123",
            "role": "student",
            "name": "Jane Doe",
            "title": "Data Analyst",
            "experience": 2,
            "minSalary": 80000,
            "locationType": "remote",
            "preferredLocation": "Chicago, IL",
            "bio": "MIT student looking for analyst intern roles.",
            "skills": ["SQL", "Python", "Tableau"]
        }).encode('utf-8')
        
        req = urllib.request.Request(
            f"{url_base}/api/auth/register",
            data=register_data,
            headers={'Content-Type': 'application/json'}
        )
        with urllib.request.urlopen(req) as res:
            result = json.loads(res.read().decode('utf-8'))
            assert_test(result['success'] is True, "Student registration endpoint should return success.")
            assert_test(result['user']['email'] == "teststudent@mit.edu", "Registered user email should match payload.")

        # 5. Check Active User Session
        req = urllib.request.Request(f"{url_base}/api/auth/session")
        with urllib.request.urlopen(req) as res:
            sess = json.loads(res.read().decode('utf-8'))
            assert_test('loggedIn' in sess, "Session status endpoint should return loggedIn status.")

    except Exception as e:
        print(f"[FAIL] HTTP Request Exception: {e}")
    finally:
        # Shut down background Flask server process
        if server_process:
            print("\nShutting down Flask server...")
            server_process.terminate()
            try:
                server_process.wait(timeout=2)
            except subprocess.TimeoutExpired:
                server_process.kill()

    # Summary
    print("\n==================================================")
    print(f" Integration Results: {passed_tests} / {total_tests} Passed ")
    print("==================================================")
    
    if passed_tests == total_tests and total_tests > 0:
        print("All Flask database and auth endpoints verified successfully! [OK]\n")
        sys.exit(0)
    else:
        print("Some integration endpoints failed checks. [FAILED]\n")
        sys.exit(1)

if __name__ == '__main__':
    run_tests()
