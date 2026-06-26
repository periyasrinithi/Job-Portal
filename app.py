import os
from flask import Flask, jsonify, request, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash

# --- Flask App Configuration ---
app = Flask(__name__, static_folder='.', static_url_path='')
app.config['SECRET_KEY'] = 'matchvantage_secret_key_123'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///matchvantage.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'

# --- Database Models ---

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # 'student' or 'employer'
    
    # 1-to-1 relationship with StudentProfile
    student_profile = db.relationship('StudentProfile', backref='user', uselist=False, cascade="all, delete-orphan")
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
        
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class StudentProfile(db.Model):
    __tablename__ = 'student_profiles'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    title = db.Column(db.String(100), nullable=False)
    avatar = db.Column(db.String(10), nullable=False)
    experience = db.Column(db.Integer, default=0)
    skills = db.Column(db.Text, default="")  # Comma-separated list (e.g. "React,TypeScript")
    location_type = db.Column(db.String(20), default="remote")  # 'remote', 'hybrid', 'onsite'
    preferred_location = db.Column(db.String(100), default="")
    min_salary = db.Column(db.Integer, default=0)
    bio = db.Column(db.Text, default="")

class Job(db.Model):
    __tablename__ = 'jobs'
    id = db.Column(db.Integer, primary_key=True)
    company = db.Column(db.String(100), nullable=False)
    logo_color = db.Column(db.String(10), default="#6366f1")
    title = db.Column(db.String(100), nullable=False)
    experience_required = db.Column(db.Integer, default=0)
    skills_required = db.Column(db.Text, default="")  # Comma-separated
    location_type = db.Column(db.String(20), default="remote")
    location = db.Column(db.String(100), default="")
    salary_max = db.Column(db.Integer, default=0)
    description = db.Column(db.Text, default="")

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- Static Routing ---

@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

# --- API Endpoints ---

# Registration Endpoint
@app.route('/api/auth/register', methods=['POST'])
def api_register():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', 'student')
    
    if not email or not password:
        return jsonify({'success': False, 'message': 'Email and password are required.'}), 400
        
    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'Email is already registered.'}), 400
        
    user = User(email=email, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.flush() # Flush to get user.id
    
    if role == 'student':
        name = data.get('name', 'New Student')
        title = data.get('title', 'Junior Developer')
        exp = int(data.get('experience', 0))
        salary = int(data.get('minSalary', 60000))
        location_type = data.get('locationType', 'remote')
        location = data.get('preferredLocation', 'Remote Hub')
        bio = data.get('bio', '')
        skills = ",".join(data.get('skills', []))
        
        initials = "".join([n[0] for n in name.split() if n]).upper()[:2] or "ST"
        
        profile = StudentProfile(
            user_id=user.id,
            name=name,
            title=title,
            avatar=initials,
            experience=exp,
            skills=skills,
            location_type=location_type,
            preferred_location=location,
            min_salary=salary,
            bio=bio
        )
        db.session.add(profile)
    else:
        # For employer registration, create a default job posting for their company
        company_name = data.get('name', 'My Company')
        sector = data.get('title', 'SaaS Operations')
        urgency = int(data.get('experience', 2))
        budget = int(data.get('minSalary', 100000))
        location_type = data.get('locationType', 'remote')
        location = data.get('preferredLocation', 'Remote')
        
        colors = ["#4F46E5", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B"]
        logo_color = colors[user.id % len(colors)]
        
        new_job = Job(
            company=company_name,
            logo_color=logo_color,
            title=f"{sector} Coordinator",
            experience_required=urgency,
            skills_required="JavaScript,Git",
            location_type=location_type,
            location=location,
            salary_max=budget,
            description=f"Welcome to {company_name}! This is your default listing. You can post new vacancies to matching students directly."
        )
        db.session.add(new_job)

    db.session.commit()
    login_user(user)
    
    # Prefix student id with std- for JavaScript client state
    user_id_payload = f"std-{profile.id}" if role == 'student' else user.id

    return jsonify({
        'success': True,
        'message': 'Registration successful.',
        'user': {
            'id': user_id_payload,
            'email': user.email,
            'role': user.role,
            'name': profile.name if role == 'student' else company_name
        }
    })

# Login Endpoint
@app.route('/api/auth/login', methods=['POST'])
def api_login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', 'student')
    
    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password) or user.role != role:
        return jsonify({'success': False, 'message': 'Invalid email, password, or role.'}), 401
        
    login_user(user)
    
    name = email.split('@')[0]
    user_id_payload = user.id
    if role == 'student' and user.student_profile:
        name = user.student_profile.name
        user_id_payload = f"std-{user.student_profile.id}"
    elif role == 'employer':
        # Find first job by company matching domain or email
        job = Job.query.filter(Job.company.ilike(f"%{name}%")).first()
        if job:
            name = job.company
            
    return jsonify({
        'success': True,
        'message': 'Login successful.',
        'user': {
            'id': user_id_payload,
            'email': user.email,
            'role': user.role,
            'name': name
        }
    })

# Session Status Check
@app.route('/api/auth/session', methods=['GET'])
def api_session():
    if current_user.is_authenticated:
        name = current_user.email.split('@')[0]
        userId = current_user.id
        
        if current_user.role == 'student':
            profile = StudentProfile.query.filter_by(user_id=current_user.id).first()
            if profile:
                name = profile.name
                userId = f"std-{profile.id}" # Prefix with std- for client compatibility
        else:
            # Employer - Find their company
            domain = current_user.email.split('@')[0]
            job = Job.query.filter(Job.company.ilike(f"%{domain}%")).first()
            if job:
                name = job.company

        return jsonify({
            'loggedIn': True,
            'user': {
                'id': userId,
                'email': current_user.email,
                'role': current_user.role,
                'name': name
            }
        })
    return jsonify({'loggedIn': False})

# Logout Endpoint
@app.route('/api/auth/logout', methods=['GET', 'POST'])
def api_logout():
    logout_user()
    return jsonify({'success': True, 'message': 'Logged out.'})

# Retrieve all jobs
@app.route('/api/jobs', methods=['GET'])
def get_jobs():
    jobs = Job.query.all()
    jobs_list = []
    for job in jobs:
        jobs_list.append({
            'id': f"job-{job.id}",
            'company': job.company,
            'logoColor': job.logo_color,
            'title': job.title,
            'experienceRequired': job.experience_required,
            'skillsRequired': [s.strip() for s in job.skills_required.split(',') if s.strip()],
            'locationType': job.location_type,
            'location': job.location,
            'salaryMax': job.salary_max,
            'description': job.description
        })
    return jsonify(jobs_list)

# Post a new job
@app.route('/api/jobs', methods=['POST'])
@login_required
def post_job():
    if current_user.role != 'employer':
        return jsonify({'success': False, 'message': 'Unauthorized.'}), 403
        
    data = request.get_json() or {}
    
    # Try to find company name based on email domain or form input
    email_name = current_user.email.split('@')[0]
    company_name = data.get('company', '').strip() or email_name.capitalize()
    
    colors = ["#4F46E5", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B"]
    logo_color = colors[current_user.id % len(colors)]
    
    new_job = Job(
        company=company_name,
        logo_color=logo_color,
        title=data.get('title', '').strip(),
        experience_required=int(data.get('experienceRequired', 0)),
        skills_required=",".join(data.get('skillsRequired', [])),
        location_type=data.get('locationType', 'remote'),
        location=data.get('location', '').strip(),
        salary_max=int(data.get('salaryMax', 0)),
        description=data.get('description', '').strip()
    )
    db.session.add(new_job)
    db.session.commit()
    
    return jsonify({'success': True, 'jobId': f"job-{new_job.id}"})

# Retrieve / Register students
@app.route('/api/students', methods=['GET', 'POST'])
def manage_students():
    if request.method == 'POST':
        data = request.get_json() or {}
        name = data.get('name', 'New Student').strip()
        email = data.get('email', '').strip().lower() or f"{name.lower().replace(' ', '.')}@matchmail.net"
        
        # Check user database consistency
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(email=email, role='student')
            user.set_password('password123')
            db.session.add(user)
            db.session.flush()
            
        initials = "".join([n[0] for n in name.split() if n]).upper()[:2] or "ST"
        
        profile = StudentProfile(
            user_id=user.id,
            name=name,
            title=data.get('title', 'Developer').strip(),
            avatar=initials,
            experience=int(data.get('experience', 0)),
            skills=",".join(data.get('skills', [])),
            location_type=data.get('locationType', 'remote'),
            preferred_location=data.get('preferredLocation', '').strip(),
            min_salary=int(data.get('minSalary', 0)),
            bio=data.get('bio', '').strip()
        )
        db.session.add(profile)
        db.session.commit()
        return jsonify({'success': True, 'studentId': f"std-{profile.id}"})

    # GET method
    profiles = StudentProfile.query.all()
    students_list = []
    for p in profiles:
        u = User.query.get(p.user_id)
        students_list.append({
            'id': f"std-{p.id}",
            'name': p.name,
            'title': p.title,
            'email': u.email if u else f"std-{p.id}@matchmail.net",
            'avatar': p.avatar,
            'experience': p.experience,
            'skills': [s.strip() for s in p.skills.split(',') if s.strip()],
            'preferences': {
                'locationType': p.location_type,
                'preferredLocation': p.preferred_location,
                'minSalary': p.min_salary
            },
            'bio': p.bio
        })
    return jsonify(students_list)

# Retrieve / Update student profile
@app.route('/api/profile', methods=['GET', 'POST'])
@login_required
def manage_profile():
    profile = StudentProfile.query.filter_by(user_id=current_user.id).first()
    if not profile:
        return jsonify({'success': False, 'message': 'Profile not found.'}), 404
        
    if request.method == 'POST':
        data = request.get_json() or {}
        profile.name = data.get('name', profile.name).strip()
        profile.title = data.get('title', profile.title).strip()
        profile.experience = int(data.get('experience', profile.experience))
        profile.min_salary = int(data.get('minSalary', profile.min_salary))
        profile.location_type = data.get('locationType', profile.location_type)
        profile.preferred_location = data.get('preferredLocation', profile.preferred_location).strip()
        profile.bio = data.get('bio', profile.bio).strip()
        profile.skills = ",".join(data.get('skills', []))
        
        initials = "".join([n[0] for n in profile.name.split() if n]).upper()[:2] or "ST"
        profile.avatar = initials
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Profile updated successfully.'})
        
    # GET method
    return jsonify({
        'id': f"std-{profile.id}",
        'name': profile.name,
        'title': profile.title,
        'avatar': profile.avatar,
        'experience': profile.experience,
        'skills': [s.strip() for s in profile.skills.split(',') if s.strip()],
        'preferences': {
            'locationType': profile.location_type,
            'preferredLocation': profile.preferred_location,
            'minSalary': profile.min_salary
        },
        'bio': profile.bio
    })

# --- Database Seeding ---

def seed_database():
    with app.app_context():
        db.create_all()
        
        # Check if users already exist
        if User.query.first():
            # Ensure README.md accounts exist even if DB was already seeded
            readme_users = [
                ("seeker@jobportal.com", "seeker123", "student", "Demo Seeker", "Junior Full Stack Developer"),
                ("employer@jobportal.com", "employer123", "employer", None, None),
                ("admin@jobportal.com", "admin123", "employer", None, None)
            ]
            seeded_any = False
            for email, pwd, role, name, title in readme_users:
                if not User.query.filter_by(email=email).first():
                    u = User(email=email, role=role)
                    u.set_password(pwd)
                    db.session.add(u)
                    db.session.flush()
                    if role == 'student' and name:
                        profile = StudentProfile(
                            user_id=u.id,
                            name=name,
                            title=title,
                            avatar="DS",
                            experience=2,
                            skills="React,JavaScript,HTML5,CSS3,Git",
                            location_type="remote",
                            preferred_location="Remote Hub",
                            min_salary=80000,
                            bio="Registered demo student account from README.md"
                        )
                        db.session.add(profile)
                    seeded_any = True
            if seeded_any:
                db.session.commit()
                print("Seeded missing README accounts in existing database.")
            return
            
        print("Seeding database with default mock data...")
        
        # 1. Seed Jobs
        jobs_data = [
            ("TechNexus Corp", "#4F46E5", "Senior React Developer", 5, "React,TypeScript,CSS3,HTML5,Next.js,Redux,Webpack,Tailwind CSS", "remote", "Global / Remote", 145000, "Join our core UI engineering team to build our next-generation enterprise SaaS. You will lead UI architecture, optimize performance, and help mentor junior team members. Strong proficiency in React, TypeScript, and modern styling utilities is required."),
            ("CognitiveAI Labs", "#10B981", "Machine Learning Engineer", 3, "Python,SQL,TensorFlow,PyTorch,Pandas,Scikit-Learn,AWS,Docker", "hybrid", "San Francisco, CA", 160000, "We are seeking an ML Engineer to build, train, and scale predictive intelligence models. You will work with our core analytics API and contribute to our deep learning pipelines. Python, PyTorch/TensorFlow, and Docker experience are key."),
            ("SaaSify Solutions", "#3B82F6", "Technical Product Manager", 4, "Product Roadmap,Agile,SQL,Jira,User Research,Metrics & Analytics", "onsite", "Chicago, IL", 125000, "Drive the roadmap of our analytics platform. In this role, you will define user stories, coordinate sprint plans, run SQL analyses, and interact with developers and enterprise clients daily."),
            ("WebCraft Studio", "#8B5CF6", "Frontend Engineer (React/Vue)", 3, "React,JavaScript,HTML5,CSS3,REST APIs,Git,Figma", "remote", "Remote (USA)", 90000, "Looking for an energetic frontend developer to help build high-fidelity marketing sites and web apps for our startup clients. Collaboration with UI/UX designers and pixel-perfect design translation are central to the job."),
            ("DesignScale Inc", "#EC4899", "Senior UX Designer", 6, "Figma,Design Systems,Prototyping,Wireframing,User Research,Interaction Design", "hybrid", "Los Angeles, CA", 140000, "DesignScale is scaling its design system. We need a Senior Designer to lead this effort, conduct thorough user research, and structure workflows that streamline product layouts from idea to deployment.")
        ]
        
        for company, logo, title, exp, skills, loc_type, loc, salary, desc in jobs_data:
            job = Job(
                company=company, logo_color=logo, title=title, experience_required=exp,
                skills_required=skills, location_type=loc_type, location=loc, salary_max=salary,
                description=desc
            )
            db.session.add(job)
            
        # 2. Seed Users & Student Profiles
        students_data = [
            ("Sarah Jenkins", "Senior Frontend Engineer", "sarah.jenkins@devmail.io", "SJ", 6, "React,JavaScript,TypeScript,CSS3,HTML5,Next.js,Redux,Webpack,Tailwind CSS,Jest", "remote", "New York, NY", 120000, "Passionate Frontend Engineer with 6+ years of experience building high-performance web applications. Specialized in React ecosystems, accessibility (a11y), and state management. Looking for a forward-thinking remote team."),
            ("Michael Chen", "Data Scientist & ML Engineer", "mchen@datascience.net", "MC", 4, "Python,SQL,TensorFlow,PyTorch,Scikit-Learn,Pandas,NumPy,Data Visualization,AWS,Git", "hybrid", "San Francisco, CA", 140000, "Data Scientist with a strong mathematical background. Experienced in deploying machine learning models to production, engineering analytics pipelines, and uncovering insights from massive datasets."),
            ("Elena Rostova", "Product Manager", "elena.rostova@prodops.org", "ER", 5, "Product Roadmap,Agile,Scrum,SQL,Jira,User Research,A/B Testing,Figma,Data Analytics", "onsite", "Chicago, IL", 110000, "User-centric Product Manager with a history of scaling SaaS platforms. Expert at translating user needs into technical specifications and leading cross-functional engineering teams to successful product launches."),
            ("David Kim", "Junior Full Stack Developer", "dkim.codes@gmail.com", "DK", 2, "JavaScript,Node.js,Express,MongoDB,React,HTML5,CSS3,Git,REST APIs,PostgreSQL", "remote", "Austin, TX", 75000, "Highly motivated bootcamp graduate and self-taught full-stack developer. Quick learner eager to contribute to robust backends and clean frontends under senior mentorship."),
            ("Sophia Martinez", "Lead UI/UX Designer", "sophia.design@creative.co", "SM", 8, "Figma,Adobe XD,User Research,Wireframing,Prototyping,Design Systems,HTML5,CSS3,Interaction Design", "hybrid", "Los Angeles, CA", 135000, "Design leader dedicated to crafting intuitive, pixel-perfect user journeys. Experienced in establishing design languages, mentoring designers, and collaborating closely with engineering teams.")
        ]
        
        for name, title, email, avatar, exp, skills, loc_type, loc, salary, bio in students_data:
            user = User(email=email, role='student')
            user.set_password('password123') # Default password for seeding
            db.session.add(user)
            db.session.flush()
            
            profile = StudentProfile(
                user_id=user.id, name=name, title=title, avatar=avatar, experience=exp,
                skills=skills, location_type=loc_type, preferred_location=loc, min_salary=salary,
                bio=bio
            )
            db.session.add(profile)
            
        # Seed Employer accounts for testing
        companies = ["TechNexus Corp", "CognitiveAI Labs", "SaaSify Solutions", "WebCraft Studio", "DesignScale Inc"]
        for c in companies:
            domain = c.lower().split()[0].replace('corp', '').replace('labs', '').replace('solutions', '').replace('studio', '').replace('inc', '')
            email = f"recruiter@{domain}.com"
            # Avoid duplicate if already exists
            if not User.query.filter_by(email=email).first():
                emp_user = User(email=email, role='employer')
                emp_user.set_password('password123')
                db.session.add(emp_user)

        # Seed README.md accounts for testing and documentation compliance
        readme_users = [
            ("seeker@jobportal.com", "seeker123", "student", "Demo Seeker", "Junior Full Stack Developer"),
            ("employer@jobportal.com", "employer123", "employer", None, None),
            ("admin@jobportal.com", "admin123", "employer", None, None)
        ]
        for email, pwd, role, name, title in readme_users:
            if not User.query.filter_by(email=email).first():
                u = User(email=email, role=role)
                u.set_password(pwd)
                db.session.add(u)
                db.session.flush()
                if role == 'student' and name:
                    profile = StudentProfile(
                        user_id=u.id,
                        name=name,
                        title=title,
                        avatar="DS",
                        experience=2,
                        skills="React,JavaScript,HTML5,CSS3,Git",
                        location_type="remote",
                        preferred_location="Remote Hub",
                        min_salary=80000,
                        bio="Registered demo student account from README.md"
                    )
                    db.session.add(profile)

        db.session.commit()
        print("Database seeded successfully.")

# --- Start Application ---

if __name__ == '__main__':
    seed_database()
    app.run(debug=True, port=5000)
