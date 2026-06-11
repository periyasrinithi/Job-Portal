from pathlib import Path
from uuid import uuid4

from flask import Flask, flash, redirect, render_template, request, send_from_directory, url_for
from flask_login import LoginManager, UserMixin, current_user, login_required, login_user, logout_user
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename


BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
ALLOWED_RESUME_EXTENSIONS = {"pdf", "doc", "docx"}

app = Flask(__name__)
app.config["SECRET_KEY"] = "change-this-secret-key"
app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{BASE_DIR / 'jobportal.db'}"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["UPLOAD_FOLDER"] = str(UPLOAD_DIR)

db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = "login"
login_manager.login_message_category = "warning"


class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="seeker")
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    jobs = db.relationship("Job", backref="employer", lazy=True, cascade="all, delete-orphan")
    applications = db.relationship("Application", backref="applicant", lazy=True, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    @property
    def role_label(self):
        return {"seeker": "Job Seeker", "employer": "Employer", "admin": "Admin"}.get(self.role, self.role)


class Job(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(160), nullable=False)
    company = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False)
    salary = db.Column(db.String(80), nullable=False)
    location = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(120), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    employer_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    applications = db.relationship("Application", backref="job", lazy=True, cascade="all, delete-orphan")


class Application(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    job_id = db.Column(db.Integer, db.ForeignKey("job.id"), nullable=False)
    resume = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="Submitted")
    cover_note = db.Column(db.Text)
    applied_at = db.Column(db.DateTime, server_default=db.func.now())

    __table_args__ = (db.UniqueConstraint("user_id", "job_id", name="unique_job_application"),)


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


def allowed_resume(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_RESUME_EXTENSIONS


def role_required(*roles):
    def decorator(view_func):
        @login_required
        def wrapper(*args, **kwargs):
            if current_user.role not in roles:
                flash("You do not have permission to access that page.", "danger")
                return redirect(url_for("dashboard"))
            return view_func(*args, **kwargs)

        wrapper.__name__ = view_func.__name__
        return wrapper

    return decorator


@app.route("/")
def index():
    latest_jobs = Job.query.filter_by(is_active=True).order_by(Job.created_at.desc()).limit(6).all()
    return render_template("index.html", latest_jobs=latest_jobs)


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        username = request.form["username"].strip()
        email = request.form["email"].strip().lower()
        password = request.form["password"]
        role = request.form["role"]

        if role not in {"seeker", "employer"}:
            flash("Please select a valid role.", "danger")
            return redirect(url_for("register"))

        if User.query.filter_by(email=email).first():
            flash("An account with this email already exists.", "danger")
            return redirect(url_for("register"))

        user = User(username=username, email=email, role=role)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        flash("Registration successful. Please log in.", "success")
        return redirect(url_for("login"))

    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form["email"].strip().lower()
        password = request.form["password"]
        user = User.query.filter_by(email=email).first()

        if user and user.check_password(password):
            login_user(user)
            flash(f"Welcome back, {user.username}.", "success")
            return redirect(url_for("dashboard"))

        flash("Invalid email or password.", "danger")

    return render_template("login.html")


@app.route("/logout")
@login_required
def logout():
    logout_user()
    flash("You have been logged out.", "info")
    return redirect(url_for("index"))


@app.route("/jobs")
def jobs():
    keyword = request.args.get("q", "").strip()
    location = request.args.get("location", "").strip()
    category = request.args.get("category", "").strip()

    query = Job.query.filter_by(is_active=True)
    if keyword:
        query = query.filter(
            db.or_(
                Job.title.ilike(f"%{keyword}%"),
                Job.company.ilike(f"%{keyword}%"),
                Job.description.ilike(f"%{keyword}%"),
            )
        )
    if location:
        query = query.filter(Job.location.ilike(f"%{location}%"))
    if category:
        query = query.filter(Job.category.ilike(f"%{category}%"))

    job_list = query.order_by(Job.created_at.desc()).all()
    categories = [row[0] for row in db.session.query(Job.category).distinct().order_by(Job.category).all()]
    return render_template("jobs.html", jobs=job_list, categories=categories)


@app.route("/jobs/<int:job_id>")
def job_detail(job_id):
    job = db.get_or_404(Job, job_id)
    existing_application = None
    if current_user.is_authenticated and current_user.role == "seeker":
        existing_application = Application.query.filter_by(user_id=current_user.id, job_id=job.id).first()
    return render_template("job_detail.html", job=job, existing_application=existing_application)


@app.route("/jobs/post", methods=["GET", "POST"])
@role_required("employer", "admin")
def post_job():
    if request.method == "POST":
        job = Job(
            title=request.form["title"].strip(),
            company=request.form["company"].strip(),
            description=request.form["description"].strip(),
            salary=request.form["salary"].strip(),
            location=request.form["location"].strip(),
            category=request.form["category"].strip(),
            employer_id=current_user.id,
        )
        db.session.add(job)
        db.session.commit()
        flash("Job posted successfully.", "success")
        return redirect(url_for("employer_dashboard"))

    return render_template("post_job.html", job=None)


@app.route("/jobs/<int:job_id>/edit", methods=["GET", "POST"])
@role_required("employer", "admin")
def edit_job(job_id):
    job = db.get_or_404(Job, job_id)
    if current_user.role != "admin" and job.employer_id != current_user.id:
        flash("You can only edit your own job posts.", "danger")
        return redirect(url_for("employer_dashboard"))

    if request.method == "POST":
        job.title = request.form["title"].strip()
        job.company = request.form["company"].strip()
        job.description = request.form["description"].strip()
        job.salary = request.form["salary"].strip()
        job.location = request.form["location"].strip()
        job.category = request.form["category"].strip()
        job.is_active = "is_active" in request.form
        db.session.commit()
        flash("Job updated successfully.", "success")
        return redirect(url_for("employer_dashboard" if current_user.role == "employer" else "admin_dashboard"))

    return render_template("post_job.html", job=job)


@app.route("/jobs/<int:job_id>/delete", methods=["POST"])
@role_required("employer", "admin")
def delete_job(job_id):
    job = db.get_or_404(Job, job_id)
    if current_user.role != "admin" and job.employer_id != current_user.id:
        flash("You can only delete your own job posts.", "danger")
        return redirect(url_for("employer_dashboard"))

    db.session.delete(job)
    db.session.commit()
    flash("Job deleted.", "info")
    return redirect(url_for("admin_dashboard" if current_user.role == "admin" else "employer_dashboard"))


@app.route("/jobs/<int:job_id>/apply", methods=["GET", "POST"])
@role_required("seeker")
def apply(job_id):
    job = db.get_or_404(Job, job_id)
    existing = Application.query.filter_by(user_id=current_user.id, job_id=job.id).first()
    if existing:
        flash("You have already applied for this job.", "info")
        return redirect(url_for("job_detail", job_id=job.id))

    if request.method == "POST":
        resume = request.files.get("resume")
        if not resume or resume.filename == "":
            flash("Please upload your resume.", "danger")
            return redirect(request.url)
        if not allowed_resume(resume.filename):
            flash("Resume must be a PDF, DOC, or DOCX file.", "danger")
            return redirect(request.url)

        filename = secure_filename(resume.filename)
        stored_name = f"{uuid4().hex}_{filename}"
        UPLOAD_DIR.mkdir(exist_ok=True)
        resume.save(UPLOAD_DIR / stored_name)

        application = Application(
            user_id=current_user.id,
            job_id=job.id,
            resume=stored_name,
            cover_note=request.form.get("cover_note", "").strip(),
        )
        db.session.add(application)
        db.session.commit()
        flash("Application submitted successfully.", "success")
        return redirect(url_for("seeker_dashboard"))

    return render_template("apply.html", job=job)


@app.route("/dashboard")
@login_required
def dashboard():
    if current_user.role == "admin":
        return redirect(url_for("admin_dashboard"))
    if current_user.role == "employer":
        return redirect(url_for("employer_dashboard"))
    return redirect(url_for("seeker_dashboard"))


@app.route("/dashboard/seeker")
@role_required("seeker")
def seeker_dashboard():
    applications = (
        Application.query.filter_by(user_id=current_user.id)
        .join(Job)
        .order_by(Application.applied_at.desc())
        .all()
    )
    return render_template("dashboard_seeker.html", applications=applications)


@app.route("/dashboard/employer")
@role_required("employer", "admin")
def employer_dashboard():
    jobs_query = Job.query
    if current_user.role == "employer":
        jobs_query = jobs_query.filter_by(employer_id=current_user.id)
    posted_jobs = jobs_query.order_by(Job.created_at.desc()).all()
    return render_template("dashboard_employer.html", posted_jobs=posted_jobs)


@app.route("/applications/<int:application_id>/status", methods=["POST"])
@role_required("employer", "admin")
def update_application_status(application_id):
    application = db.get_or_404(Application, application_id)
    if current_user.role != "admin" and application.job.employer_id != current_user.id:
        flash("You can only manage applications for your jobs.", "danger")
        return redirect(url_for("employer_dashboard"))

    application.status = request.form["status"]
    db.session.commit()
    flash("Application status updated.", "success")
    return redirect(url_for("employer_dashboard"))


@app.route("/admin")
@role_required("admin")
def admin_dashboard():
    users = User.query.order_by(User.created_at.desc()).all()
    all_jobs = Job.query.order_by(Job.created_at.desc()).all()
    applications = Application.query.order_by(Application.applied_at.desc()).all()
    return render_template("admin.html", users=users, jobs=all_jobs, applications=applications)


@app.route("/admin/users/<int:user_id>/delete", methods=["POST"])
@role_required("admin")
def delete_user(user_id):
    user = db.get_or_404(User, user_id)
    if user.id == current_user.id:
        flash("You cannot delete your own admin account.", "danger")
        return redirect(url_for("admin_dashboard"))
    db.session.delete(user)
    db.session.commit()
    flash("User removed.", "info")
    return redirect(url_for("admin_dashboard"))


@app.route("/uploads/<path:filename>")
@login_required
def uploaded_file(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)


def seed_data():
    if User.query.filter_by(email="admin@jobportal.com").first():
        return

    admin = User(username="Admin", email="admin@jobportal.com", role="admin")
    admin.set_password("admin123")
    employer = User(username="Acme HR", email="employer@jobportal.com", role="employer")
    employer.set_password("employer123")
    seeker = User(username="Demo Seeker", email="seeker@jobportal.com", role="seeker")
    seeker.set_password("seeker123")
    db.session.add_all([admin, employer, seeker])
    db.session.flush()

    db.session.add_all(
        [
            Job(
                title="Junior Python Developer",
                company="Acme Technologies",
                description="Build Flask features, write clean SQLAlchemy models, and support product releases.",
                salary="₹4 LPA - ₹6 LPA",
                location="Bengaluru",
                category="Software Development",
                employer_id=employer.id,
            ),
            Job(
                title="Frontend Intern",
                company="BrightApps Studio",
                description="Create responsive Bootstrap pages and improve user-facing workflows.",
                salary="₹15,000/month",
                location="Remote",
                category="Web Design",
                employer_id=employer.id,
            ),
            Job(
                title="Data Analyst Trainee",
                company="Northstar Analytics",
                description="Prepare dashboards, clean datasets, and summarize business performance.",
                salary="₹3 LPA - ₹4 LPA",
                location="Hyderabad",
                category="Data Analytics",
                employer_id=employer.id,
            ),
        ]
    )
    db.session.commit()


def init_db():
    UPLOAD_DIR.mkdir(exist_ok=True)
    with app.app_context():
        db.create_all()
        seed_data()


if __name__ == "__main__":
    init_db()
    app.run(debug=True)
