/**
 * Main Application Controller
 * Loaded as a global script in the browser.
 * Integrates with Flask REST APIs instead of localStorage.
 */

// --- Master Skills List ---
const MASTER_SKILLS = [
  "React", "JavaScript", "TypeScript", "HTML5", "CSS3", "Next.js", "Redux", "Webpack", "Tailwind CSS", "Jest",
  "Python", "SQL", "TensorFlow", "PyTorch", "Scikit-Learn", "Pandas", "NumPy", "Data Visualization", "AWS", "Git",
  "Node.js", "Express", "MongoDB", "REST APIs", "PostgreSQL", "Docker", "Figma", "Adobe XD", "User Research", 
  "Wireframing", "Prototyping", "Design Systems", "Interaction Design", "Product Roadmap", "Agile", "Scrum", "Jira"
];

// --- Application State ---
let state = {
  students: [],
  jobs: [],
  activeStudentId: "",
  activeJobId: "",
  currentWorkspace: "candidate", // 'candidate' (Student view) or 'employer'
  isLoggedIn: false,
  currentUser: null,             // Active student profile OR active employer details
  filters: {
    candidate: { search: "", match: "all", location: "all" }
  }
};

// --- DOM References ---
// Containers
const loginContainer = document.getElementById('login-container');
const dashboardContainer = document.getElementById('dashboard-container');

// Auth DOM
const tabLoginBtn = document.getElementById('tab-login-btn');
const tabRegisterBtn = document.getElementById('tab-register-btn');
const roleCandBtn = document.getElementById('role-cand-btn');
const roleEmpBtn = document.getElementById('role-emp-btn');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const demoCandidatesChips = document.getElementById('demo-candidates-chips');
const demoEmployersChips = document.getElementById('demo-employers-chips');
const btnLogout = document.getElementById('btn-logout');

// Form dynamic labels & sections
const lblRegName = document.getElementById('lbl-reg-name');
const lblRegTitle = document.getElementById('lbl-reg-title');
const lblRegExp = document.getElementById('lbl-reg-exp');
const lblRegVal = document.getElementById('lbl-reg-val');
const regNameInput = document.getElementById('reg-name');
const regTitleInput = document.getElementById('reg-title');
const regExpInput = document.getElementById('reg-exp');
const regValInput = document.getElementById('reg-val');
const regBioGroup = document.getElementById('reg-bio-group');
const regSkillsGroup = document.getElementById('reg-skills-group');
const regSkillsGrid = document.getElementById('reg-skills-grid');

// Dashboard DOM
const workspaceTitle = document.getElementById('workspace-title');
const workspaceSubtitle = document.getElementById('workspace-subtitle');
const workspaceBadgeView = document.getElementById('workspace-badge-view');

// Sidebar
const sidebarUserName = document.getElementById('sidebar-user-name');
const sidebarUserRole = document.getElementById('sidebar-user-role');
const sidebarUserAvatar = document.getElementById('sidebar-user-avatar');
const navDashboard = document.getElementById('nav-dashboard');
const navMatches = document.getElementById('nav-matches');
const navManage = document.getElementById('nav-manage');
const navManageText = document.getElementById('nav-manage-text');

// Student View Widgets
const candSearch = document.getElementById('cand-search');
const candFilterMatch = document.getElementById('cand-filter-match');
const candFilterLocation = document.getElementById('cand-filter-location');
const jobsMatchList = document.getElementById('jobs-match-list');
const widgetCandAvatar = document.getElementById('widget-cand-avatar');
const widgetCandName = document.getElementById('widget-cand-name');
const widgetCandTitle = document.getElementById('widget-cand-title');
const widgetCandExp = document.getElementById('widget-cand-exp');
const widgetCandSalary = document.getElementById('widget-cand-salary');
const widgetCandLocation = document.getElementById('widget-cand-location');
const widgetCandSkills = document.getElementById('widget-cand-skills');
const candTotalJobs = document.getElementById('cand-total-jobs');
const candHighMatches = document.getElementById('cand-high-matches');
const candAvgMatch = document.getElementById('cand-avg-match');

// Employer View Widgets
const employerJobSelector = document.getElementById('employer-job-selector');
const candidatesMatchList = document.getElementById('candidates-match-list');
const employerJobWidgetContent = document.getElementById('employer-job-widget-content');
const empTotalJobs = document.getElementById('emp-total-jobs');
const empTotalCandidates = document.getElementById('emp-total-candidates');
const empTopMatches = document.getElementById('emp-top-matches');

// Modals
const matchModal = document.getElementById('match-modal');
const profileModal = document.getElementById('profile-modal');
const jobModal = document.getElementById('job-modal');
const addStudentModal = document.getElementById('add-student-modal');
const btnCloseMatchModal = document.getElementById('btn-close-match-modal');
const btnCloseProfileModal = document.getElementById('btn-close-profile-modal');
const btnCloseJobModal = document.getElementById('btn-close-job-modal');
const btnCloseAddStudentModal = document.getElementById('btn-close-add-student-modal');

// Toast
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

let serverOnline = false;

// --- Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();
  await detectServerStatus();
  await loadData();
  await checkSession();
});

// Detect whether the backend Flask server is running
async function detectServerStatus() {
  try {
    const res = await fetch('/api/auth/session');
    // If the fetch succeeds (even with 200 loggedIn: false), the backend is online
    serverOnline = true;
  } catch (err) {
    serverOnline = false;
    console.warn("Flask backend is offline. Running in standalone client mode with localStorage fallback.", err);
  }
}

// Load databases from Flask API (or fallback locally if offline)
async function loadData() {
  if (serverOnline) {
    try {
      const resStudents = await fetch('/api/students');
      state.students = await resStudents.json();

      const resJobs = await fetch('/api/jobs');
      state.jobs = await resJobs.json();
      
      renderDemoChips();
    } catch (err) {
      console.error("API fetching error on startup. Falling back to client state.", err);
      serverOnline = false;
      loadLocalData();
    }
  } else {
    loadLocalData();
  }
}

function loadLocalData() {
  const storedStudents = localStorage.getItem('matchvantage_students');
  const storedJobs = localStorage.getItem('matchvantage_jobs');

  if (storedStudents) {
    state.students = JSON.parse(storedStudents);
  } else {
    state.students = typeof defaultStudents !== 'undefined' ? [...defaultStudents] : [];
    localStorage.setItem('matchvantage_students', JSON.stringify(state.students));
  }

  if (storedJobs) {
    state.jobs = JSON.parse(storedJobs);
  } else {
    state.jobs = typeof defaultJobs !== 'undefined' ? [...defaultJobs] : [];
    localStorage.setItem('matchvantage_jobs', JSON.stringify(state.jobs));
  }
  renderDemoChips();
}

function saveStateToStorage() {
  localStorage.setItem('matchvantage_students', JSON.stringify(state.students));
  localStorage.setItem('matchvantage_jobs', JSON.stringify(state.jobs));
}

// Session Router Checks (Uses Flask-Login cookies or localStorage fallback)
async function checkSession() {
  if (serverOnline) {
    try {
      const res = await fetch('/api/auth/session');
      const session = await res.json();
      
      if (session.loggedIn) {
        state.isLoggedIn = true;
        // In backend, role can be 'student' or 'employer'
        state.currentWorkspace = session.user.role === 'student' ? 'candidate' : 'employer';
        
        if (session.user.role === 'student') {
          state.activeStudentId = session.user.id;
          state.currentUser = state.students.find(s => s.id === session.user.id);
          if (!state.currentUser) {
            // If profile missing, log out
            await logout();
            return;
          }
        } else {
          // Employer
          state.currentUser = { company: session.user.name, logoColor: "#6366f1" };
          const companyJobs = state.jobs.filter(j => j.company.toLowerCase() === session.user.name.toLowerCase());
          state.activeJobId = companyJobs[0]?.id || state.jobs[0]?.id || "";
        }
        
        showDashboard();
      } else {
        showLoginPortal();
      }
    } catch (err) {
      serverOnline = false;
      checkLocalSession();
    }
  } else {
    checkLocalSession();
  }
}

function checkLocalSession() {
  const storedSession = localStorage.getItem('matchvantage_session');
  if (storedSession) {
    const session = JSON.parse(storedSession);
    state.isLoggedIn = true;
    state.currentWorkspace = session.role;
    
    if (session.role === 'candidate') {
      state.activeStudentId = session.userId;
      state.currentUser = state.students.find(s => s.id === session.userId);
      if (!state.currentUser) {
        logoutLocal();
        return;
      }
    } else {
      state.currentUser = { company: session.company, logoColor: "#6366f1" };
      const companyJobs = state.jobs.filter(j => j.company.toLowerCase() === session.company.toLowerCase());
      state.activeJobId = companyJobs[0]?.id || state.jobs[0]?.id || "";
    }
    
    showDashboard();
  } else {
    showLoginPortal();
  }
}

function showDashboard() {
  loginContainer.style.display = "none";
  dashboardContainer.style.display = "flex";
  
  if (state.currentWorkspace === 'candidate') {
    workspaceTitle.textContent = "Student Workspace";
    workspaceSubtitle.textContent = "Find jobs matched to your professional skill profile";
    workspaceBadgeView.innerHTML = `<i class="lucide-user"></i> Student Mode`;
    navManageText.textContent = "Manage Profile";
    document.getElementById('candidate-section').classList.add('active');
    document.getElementById('employer-section').classList.remove('active');
  } else {
    workspaceTitle.textContent = "Employer Workspace";
    workspaceSubtitle.textContent = "Find and analyze students matched to your requisitions";
    workspaceBadgeView.innerHTML = `<i class="lucide-briefcase"></i> Employer Mode`;
    navManageText.textContent = "Create Job Posting";
    document.getElementById('candidate-section').classList.remove('active');
    document.getElementById('employer-section').classList.add('active');
  }
  
  renderApp();
}

function showLoginPortal() {
  loginContainer.style.display = "flex";
  dashboardContainer.style.display = "none";
}

// Toast display
function showToast(message) {
  toastMessage.textContent = message;
  toast.classList.add('active');
  setTimeout(() => {
    toast.classList.remove('active');
  }, 3000);
}

// --- Render Demo Login Controls ---
function renderDemoChips() {
  demoCandidatesChips.innerHTML = "";
  demoEmployersChips.innerHTML = "";

  // 1. Student chips (displays Sarah, Michael, Elena, David)
  state.students.slice(0, 4).forEach(emp => {
    const chip = document.createElement('div');
    chip.className = 'demo-chip';
    chip.textContent = emp.name;
    chip.addEventListener('click', () => {
      loginAsDemoStudent(emp.email);
    });
    demoCandidatesChips.appendChild(chip);
  });

  // 2. Employer chips
  const companies = ["TechNexus Corp", "CognitiveAI Labs", "SaaSify Solutions", "WebCraft Studio", "DesignScale Inc"];
  companies.forEach(company => {
    const chip = document.createElement('div');
    chip.className = 'demo-chip';
    chip.textContent = company;
    chip.addEventListener('click', () => {
      loginAsDemoEmployer(company);
    });
    demoEmployersChips.appendChild(chip);
  });
}

// Signs in dynamically using demo credentials (supports offline fallback)
async function loginAsDemoStudent(email) {
  if (!serverOnline) {
    loginAsLocalDemoStudent(email);
    return;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: 'password123', role: 'student' })
    });
    const result = await res.json();
    if (result.success) {
      showToast(`Logged in as ${result.user.name}`);
      await loadData();
      await checkSession();
    } else {
      showToast(result.message || "Demo login failed.");
    }
  } catch (err) {
    showToast("Server connection error.");
  }
}

function loginAsLocalDemoStudent(email) {
  const std = state.students.find(s => s.email.toLowerCase() === email.toLowerCase());
  if (std) {
    state.isLoggedIn = true;
    state.currentWorkspace = "candidate";
    state.activeStudentId = std.id;
    state.currentUser = std;
    
    const session = { role: "candidate", userId: std.id, name: std.name };
    localStorage.setItem('matchvantage_session', JSON.stringify(session));
    showToast(`Logged in as ${std.name} (Offline Mode)`);
    showDashboard();
  } else {
    showToast("Student profile not found.");
  }
}

async function loginAsDemoEmployer(companyName) {
  if (!serverOnline) {
    loginAsLocalDemoEmployer(companyName);
    return;
  }

  try {
    // Derive domain to match email address
    const domain = companyName.toLowerCase().split(' ')[0].replace('corp', '').replace('labs', '').replace('solutions', '').replace('studio', '').replace('inc', '');
    const email = `recruiter@${domain}.com`;
    
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: 'password123', role: 'employer' })
    });
    const result = await res.json();
    if (result.success) {
      showToast(`Logged in for ${companyName}`);
      await loadData();
      await checkSession();
    } else {
      showToast(`Recruiter account for ${companyName} not seeded. Please log in or register.`);
    }
  } catch (err) {
    showToast("Server connection error.");
  }
}

function loginAsLocalDemoEmployer(companyName) {
  state.isLoggedIn = true;
  state.currentWorkspace = "employer";
  state.currentUser = { company: companyName, logoColor: "#6366f1" };
  
  const companyJobs = state.jobs.filter(j => j.company.toLowerCase() === companyName.toLowerCase());
  state.activeJobId = companyJobs[0]?.id || state.jobs[0]?.id || "";

  const session = { role: "employer", company: companyName };
  localStorage.setItem('matchvantage_session', JSON.stringify(session));

  showToast(`Logged in for ${companyName} (Offline Mode)`);
  showDashboard();
}

async function logout() {
  if (serverOnline) {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {}
  }
  logoutLocal();
}

function logoutLocal() {
  state.isLoggedIn = false;
  state.currentUser = null;
  state.activeStudentId = "";
  state.activeJobId = "";
  localStorage.removeItem('matchvantage_session');
  showToast("Logged out successfully.");
  showLoginPortal();
}

// --- Event Listeners ---
function setupEventListeners() {
  // Login / Register Tabs switching
  tabLoginBtn.addEventListener('click', () => {
    tabLoginBtn.classList.add('active');
    tabRegisterBtn.classList.remove('active');
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
  });

  tabRegisterBtn.addEventListener('click', () => {
    tabRegisterBtn.classList.add('active');
    tabLoginBtn.classList.remove('active');
    registerForm.classList.add('active');
    loginForm.classList.remove('active');
    renderRegisterSkillsGrid();
  });

  // Role Selection
  let selectedRole = "candidate";
  roleCandBtn.addEventListener('click', () => {
    selectedRole = "candidate";
    roleCandBtn.classList.add('active');
    roleEmpBtn.classList.remove('active');
    toggleRegisterRoleInputs("candidate");
  });

  roleEmpBtn.addEventListener('click', () => {
    selectedRole = "employer";
    roleEmpBtn.classList.add('active');
    roleCandBtn.classList.remove('active');
    toggleRegisterRoleInputs("employer");
  });

  // Auth Form Submits
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const role = selectedRole === 'candidate' ? 'student' : 'employer';
    
    if (!serverOnline) {
      if (selectedRole === "candidate") {
        const std = state.students.find(c => c.email.toLowerCase() === email.toLowerCase());
        if (std) {
          loginAsLocalDemoStudent(std.email);
        } else {
          // Register dynamic new student locally offline
          const name = email.split('@')[0].replace('.', ' ');
          const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
          const newStudent = {
            id: `std-${Date.now()}`,
            name: formattedName,
            title: "Student Developer",
            email: email,
            avatar: "ST",
            experience: 2,
            skills: ["React", "JavaScript", "HTML5", "CSS3"],
            preferences: { locationType: "remote", preferredLocation: "Remote Hub", minSalary: 80000 },
            bio: "Registered user profile. Tailor details in My Match Profile."
          };
          state.students.push(newStudent);
          saveStateToStorage();
          renderDemoChips();
          loginAsLocalDemoStudent(newStudent.email);
        }
      } else {
        const emailDomain = email.split('@')[1] || "company.com";
        const domainName = emailDomain.split('.')[0];
        const matchingJob = state.jobs.find(j => j.company.toLowerCase().includes(domainName.toLowerCase()));
        const companyName = matchingJob ? matchingJob.company : domainName.charAt(0).toUpperCase() + domainName.slice(1);
        
        loginAsLocalDemoEmployer(companyName);
      }
      loginForm.reset();
      return;
    }
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const result = await res.json();
      
      if (result.success) {
        showToast("Login successful!");
        loginForm.reset();
        await loadData();
        await checkSession();
      } else {
        showToast(result.message || "Invalid credentials.");
      }
    } catch (err) {
      showToast("Server communication error.");
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await handleAccountRegistration(selectedRole);
  });

  // Sidebar Menu Clicks
  navDashboard.addEventListener('click', () => {
    setActiveNav(navDashboard);
    renderApp();
  });

  navMatches.addEventListener('click', () => {
    setActiveNav(navMatches);
    if (state.currentWorkspace === "candidate") {
      candFilterMatch.value = "good";
      state.filters.candidate.match = "good";
      renderCandidateMatches();
      showToast("Filtering for Matches over 70%");
    } else {
      showToast("Student matches sorted.");
    }
  });

  navManage.addEventListener('click', () => {
    if (state.currentWorkspace === "candidate") {
      openProfileModal();
    } else {
      openJobModal();
    }
  });

  btnLogout.addEventListener('click', logout);

  // Filters
  candSearch.addEventListener('input', (e) => {
    state.filters.candidate.search = e.target.value.toLowerCase();
    renderCandidateMatches();
  });

  candFilterMatch.addEventListener('change', (e) => {
    state.filters.candidate.match = e.target.value;
    renderCandidateMatches();
  });

  candFilterLocation.addEventListener('change', (e) => {
    state.filters.candidate.location = e.target.value;
    renderCandidateMatches();
  });

  // Employer Job Selection
  employerJobSelector.addEventListener('change', (e) => {
    state.activeJobId = e.target.value;
    renderEmployerMatches();
    renderEmployerJobWidget();
  });

  // Modal Closures
  btnCloseMatchModal.addEventListener('click', () => matchModal.classList.remove('active'));
  btnCloseProfileModal.addEventListener('click', () => profileModal.classList.remove('active'));
  btnCloseJobModal.addEventListener('click', () => jobModal.classList.remove('active'));
  btnCloseAddStudentModal.addEventListener('click', () => addStudentModal.classList.remove('active'));
  
  document.getElementById('btn-cancel-profile').addEventListener('click', () => profileModal.classList.remove('active'));
  document.getElementById('btn-cancel-job').addEventListener('click', () => jobModal.classList.remove('active'));
  document.getElementById('btn-cancel-add-student').addEventListener('click', () => addStudentModal.classList.remove('active'));

  window.addEventListener('click', (e) => {
    if (e.target === matchModal) matchModal.classList.remove('active');
    if (e.target === profileModal) profileModal.classList.remove('active');
    if (e.target === jobModal) jobModal.classList.remove('active');
    if (e.target === addStudentModal) addStudentModal.classList.remove('active');
  });

  // Triggers
  document.getElementById('btn-edit-profile-trigger').addEventListener('click', openProfileModal);
  document.getElementById('btn-post-job-trigger').addEventListener('click', openJobModal);
  document.getElementById('btn-add-student-trigger').addEventListener('click', openAddStudentModal);

  // Form submits
  document.getElementById('edit-profile-form').addEventListener('submit', handleProfileUpdate);
  document.getElementById('post-job-form').addEventListener('submit', handleJobPosting);
  document.getElementById('add-student-form').addEventListener('submit', handleAddStudentSubmit);
}

function setActiveNav(element) {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  element.classList.add('active');
}

// Toggle inputs
function toggleRegisterRoleInputs(role) {
  if (role === "candidate") {
    lblRegName.textContent = "Full Name";
    regNameInput.placeholder = "Sarah Jenkins";
    lblRegTitle.textContent = "Desired Job Title";
    regTitleInput.placeholder = "Senior React Developer";
    lblRegExp.textContent = "Years of Experience";
    regExpInput.placeholder = "5";
    lblRegVal.textContent = "Minimum Salary Target ($/yr)";
    regValInput.placeholder = "110000";
    
    regBioGroup.style.display = "block";
    regSkillsGroup.style.display = "block";
    regExpInput.required = true;
    regValInput.required = true;
  } else {
    lblRegName.textContent = "Company Name";
    regNameInput.placeholder = "TechNexus Corp";
    lblRegTitle.textContent = "Company Domain / Sector";
    regTitleInput.placeholder = "AI & SaaS Solutions";
    lblRegExp.textContent = "Hiring Urgency (1-5)";
    regExpInput.placeholder = "5";
    lblRegVal.textContent = "Typical Max Salary Budget ($/yr)";
    regValInput.placeholder = "140000";
    
    regBioGroup.style.display = "none";
    regSkillsGroup.style.display = "none";
    regExpInput.required = false;
    regValInput.required = false;
  }
}

// Populate registration skills checkboxes
function renderRegisterSkillsGrid() {
  regSkillsGrid.innerHTML = "";
  MASTER_SKILLS.forEach(skill => {
    const label = document.createElement('label');
    label.className = 'checkbox-label';
    label.innerHTML = `
      <input type="checkbox" name="reg-skills" value="${skill}">
      <span>${skill}</span>
    `;
    regSkillsGrid.appendChild(label);
  });
}

// Register accounts in Flask
async function handleAccountRegistration(role) {
  const name = regNameInput.value.trim();
  const title = regTitleInput.value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const location = document.getElementById('reg-loc').value.trim();
  const locationType = document.getElementById('reg-loc-type').value;

  const payload = {
    email,
    password,
    role: role === 'candidate' ? 'student' : 'employer',
    name,
    title,
    locationType,
    preferredLocation: location
  };

  if (role === "candidate") {
    payload.experience = parseInt(regExpInput.value) || 0;
    payload.minSalary = parseInt(regValInput.value) || 70000;
    payload.bio = document.getElementById('reg-bio').value.trim() || "Student developer interested in growth opportunities.";
    
    const selectedSkills = [];
    document.querySelectorAll('input[name="reg-skills"]:checked').forEach(cb => {
      selectedSkills.push(cb.value);
    });
    payload.skills = selectedSkills;
  } else {
    payload.experience = parseInt(regExpInput.value) || 3;
    payload.minSalary = parseInt(regValInput.value) || 120000;
  }

  if (!serverOnline) {
    if (role === "candidate") {
      const newStudent = {
        id: `std-${Date.now()}`,
        name,
        title,
        email,
        avatar: name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || "ST",
        experience: payload.experience,
        skills: payload.skills.length > 0 ? payload.skills : ["JavaScript"],
        preferences: { locationType, preferredLocation: location, minSalary: payload.minSalary },
        bio: payload.bio
      };
      state.students.push(newStudent);
      saveStateToStorage();
      renderDemoChips();
      showToast("Registered account locally!");
      registerForm.reset();
      loginAsLocalDemoStudent(newStudent.email);
    } else {
      const newJob = {
        id: `job-${Date.now()}`,
        company: name,
        logoColor: "#6366f1",
        title: `${title} Coordinator`,
        experienceRequired: payload.experience,
        skillsRequired: ["JavaScript", "Git"],
        locationType,
        location,
        salaryMax: payload.minSalary,
        description: `Welcome to ${name}! This is your default listing. You can post new vacancies to matching students directly.`
      };
      state.jobs.push(newJob);
      saveStateToStorage();
      renderDemoChips();
      showToast("Registered account locally!");
      registerForm.reset();
      loginAsLocalDemoEmployer(newJob.company);
    }
    return;
  }

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    
    if (result.success) {
      showToast("Account successfully registered!");
      registerForm.reset();
      await loadData();
      await checkSession();
    } else {
      showToast(result.message || "Registration failed.");
    }
  } catch (err) {
    showToast("Server connection error.");
  }
}

// --- Add Student Modal (For Employers) ---
function openAddStudentModal() {
  document.getElementById('add-student-form').reset();
  
  const grid = document.getElementById('std-add-skills-grid');
  grid.innerHTML = "";
  
  MASTER_SKILLS.forEach(skill => {
    const label = document.createElement('label');
    label.className = 'checkbox-label';
    label.innerHTML = `
      <input type="checkbox" name="std-add-skills" value="${skill}">
      <span>${skill}</span>
    `;
    grid.appendChild(label);
  });

  addStudentModal.classList.add('active');
}

async function handleAddStudentSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('std-add-name').value.trim();
  const title = document.getElementById('std-add-title').value.trim();
  const exp = parseInt(document.getElementById('std-add-exp').value) || 0;
  const salary = parseInt(document.getElementById('std-add-salary').value) || 0;
  const locationType = document.getElementById('std-add-loc-type').value;
  const location = document.getElementById('std-add-loc').value.trim();
  const bio = document.getElementById('std-add-bio').value.trim();

  const selectedSkills = [];
  document.querySelectorAll('input[name="std-add-skills"]:checked').forEach(cb => {
    selectedSkills.push(cb.value);
  });

  if (!serverOnline) {
    const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || "ST";
    const newStudent = {
      id: `std-${Date.now()}`,
      name,
      title,
      email: `${name.toLowerCase().replace(' ', '.')}@matchmail.net`,
      avatar: initials,
      experience: exp,
      skills: selectedSkills.length > 0 ? selectedSkills : ["JavaScript"],
      preferences: { locationType, preferredLocation: location, minSalary: salary },
      bio
    };
    state.students.push(newStudent);
    saveStateToStorage();
    addStudentModal.classList.remove('active');
    renderDemoChips();
    renderApp();
    showToast(`Successfully registered new student profile: ${name}!`);
    return;
  }

  const payload = {
    name,
    title,
    experience: exp,
    minSalary: salary,
    locationType,
    preferredLocation: location,
    bio,
    skills: selectedSkills
  };

  try {
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    
    if (result.success) {
      addStudentModal.classList.remove('active');
      showToast(`Student ${name} registered successfully!`);
      await loadData();
      renderApp();
    } else {
      showToast(result.message || "Failed to add student.");
    }
  } catch (err) {
    showToast("Server connection error.");
  }
}

// --- Dynamic Workspace Renderer ---
function renderApp() {
  if (state.currentWorkspace === "candidate") {
    const activeStudent = state.students.find(s => s.id === state.activeStudentId);
    if (!activeStudent) return;

    // Sidebar sync
    sidebarUserName.textContent = activeStudent.name;
    sidebarUserRole.textContent = activeStudent.title;
    sidebarUserAvatar.textContent = activeStudent.avatar;

    // Render profile widget
    widgetCandAvatar.textContent = activeStudent.avatar;
    widgetCandName.textContent = activeStudent.name;
    widgetCandTitle.textContent = activeStudent.title;
    widgetCandExp.textContent = `${activeStudent.experience} Year${activeStudent.experience === 1 ? '' : 's'}`;
    widgetCandSalary.textContent = `$${activeStudent.preferences.minSalary.toLocaleString()}/yr`;
    widgetCandLocation.textContent = activeStudent.preferences.locationType;
    
    widgetCandSkills.innerHTML = "";
    activeStudent.skills.forEach(skill => {
      const badge = document.createElement('span');
      badge.className = 'skill-tag';
      badge.textContent = skill;
      widgetCandSkills.appendChild(badge);
    });

    // Calculate matches
    const matches = calculateAllMatchesForStudent(activeStudent, state.jobs);
    candTotalJobs.textContent = state.jobs.length;
    candHighMatches.textContent = matches.filter(m => m.score >= 70).length;
    
    const avgScore = matches.reduce((acc, curr) => acc + curr.score, 0) / (matches.length || 1);
    candAvgMatch.textContent = `${Math.round(avgScore)}%`;

    renderCandidateMatches();
  } else {
    // Employer view
    sidebarUserName.textContent = "HR Recruiter";
    sidebarUserRole.textContent = state.currentUser?.company || "Employer Panel";
    sidebarUserAvatar.textContent = "HR";

    // Populate jobs selector list
    employerJobSelector.innerHTML = "";
    const companyJobs = state.jobs.filter(j => j.company.toLowerCase() === (state.currentUser?.company || "").toLowerCase());
    const displayJobs = companyJobs.length > 0 ? companyJobs : state.jobs;

    displayJobs.forEach(job => {
      const opt = document.createElement('option');
      opt.value = job.id;
      opt.textContent = `${job.title} (${job.company})`;
      if (job.id === state.activeJobId) {
        opt.selected = true;
      }
      employerJobSelector.appendChild(opt);
    });

    if (!state.activeJobId && displayJobs[0]) {
      state.activeJobId = displayJobs[0].id;
    }

    empTotalJobs.textContent = displayJobs.length;
    empTotalCandidates.textContent = state.students.length;

    const activeJob = state.jobs.find(j => j.id === state.activeJobId);
    if (activeJob) {
      const matchScores = calculateAllMatchesForJob(activeJob, state.students);
      empTopMatches.textContent = matchScores.filter(m => m.score >= 80).length;
    } else {
      empTopMatches.textContent = "0";
    }

    renderEmployerMatches();
    renderEmployerJobWidget();
  }
}

function renderCandidateMatches() {
  const activeStudent = state.students.find(s => s.id === state.activeStudentId);
  if (!activeStudent) return;

  const matches = calculateAllMatchesForStudent(activeStudent, state.jobs);
  
  const searchFilter = state.filters.candidate.search;
  const matchFilter = state.filters.candidate.match;
  const locFilter = state.filters.candidate.location;

  const filteredMatches = matches.filter(item => {
    const matchesSearch = item.job.company.toLowerCase().includes(searchFilter) || 
                          item.job.title.toLowerCase().includes(searchFilter);
    
    let matchesScoreRange = true;
    if (matchFilter === "excellent") matchesScoreRange = item.score >= 85;
    else if (matchFilter === "good") matchesScoreRange = item.score >= 70;
    else if (matchFilter === "fair") matchesScoreRange = item.score >= 50;

    let matchesLoc = true;
    if (locFilter !== "all") matchesLoc = item.job.locationType === locFilter;

    return matchesSearch && matchesScoreRange && matchesLoc;
  });

  jobsMatchList.innerHTML = "";
  
  if (filteredMatches.length === 0) {
    jobsMatchList.innerHTML = `
      <div class="empty-state">
        <i class="lucide-alert-circle"></i>
        <h3>No matching jobs found</h3>
        <p>Try refining your search terms or filters.</p>
      </div>
    `;
    return;
  }

  filteredMatches.forEach(item => {
    const card = document.createElement('div');
    card.className = 'match-card';
    
    let glowColor = "var(--match-low-color)";
    if (item.score >= 85) glowColor = "var(--match-excellent-color)";
    else if (item.score >= 70) glowColor = "var(--match-good-color)";
    else if (item.score >= 50) glowColor = "var(--match-fair-color)";

    card.innerHTML = `
      <div class="match-card-glow" style="background: ${glowColor};"></div>
      <div class="card-top">
        <div class="entity-info">
          <div class="entity-logo" style="background: ${item.job.logoColor || '#3b82f6'};">
            ${item.job.company.substring(0, 2).toUpperCase()}
          </div>
          <div class="entity-details">
            <h3>${item.job.title}</h3>
            <p>${item.job.company} &bull; <i class="lucide-map-pin" style="font-size: 0.8rem; display: inline;"></i> ${item.job.location}</p>
          </div>
        </div>
        
        <div class="match-badge-wrapper">
          <div class="match-badge ${item.colorClass}">
            <span class="match-percentage">${item.score}%</span>
            <span>Fit</span>
          </div>
          <span style="font-size: 0.7rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase;">${item.label}</span>
        </div>
      </div>
      
      <div class="card-mid">
        <p>${item.job.description.substring(0, 140)}...</p>
        <div class="meta-tags">
          <span class="meta-tag"><i class="lucide-calendar"></i> ${item.job.experienceRequired}+ Yrs Exp</span>
          <span class="meta-tag"><i class="lucide-banknote"></i> Up to $${item.job.salaryMax.toLocaleString()}/yr</span>
          <span class="meta-tag" style="text-transform: capitalize;"><i class="lucide-clock"></i> ${item.job.locationType}</span>
        </div>
      </div>
      
      <div class="card-bottom">
        <div class="skills-wrapper">
          ${item.job.skillsRequired.slice(0, 5).map(s => {
            const hasSkill = activeStudent.skills.map(c => c.toLowerCase()).includes(s.toLowerCase());
            return `<span class="skill-tag ${hasSkill ? 'matched' : 'missing'}">${s}</span>`;
          }).join('')}
          ${item.job.skillsRequired.length > 5 ? `<span class="skill-tag" style="background: transparent; color: var(--text-muted); border-color: transparent;">+${item.job.skillsRequired.length - 5} more</span>` : ''}
        </div>
        
        <div style="display: flex; gap: 0.5rem;">
          <button class="btn btn-sm btn-view-breakdown" data-job-id="${item.job.id}">View Analysis</button>
          <button class="btn btn-sm btn-primary btn-apply">Quick Apply</button>
        </div>
      </div>
    `;

    card.querySelector('.btn-view-breakdown').addEventListener('click', () => {
      openMatchModal(activeStudent, item.job);
    });

    card.querySelector('.btn-apply').addEventListener('click', () => {
      showToast(`Application successfully sent to ${item.job.company}!`);
    });

    jobsMatchList.appendChild(card);
  });
}

function renderEmployerMatches() {
  const activeJob = state.jobs.find(j => j.id === state.activeJobId);
  if (!activeJob) return;

  const matches = calculateAllMatchesForJob(activeJob, state.students);

  candidatesMatchList.innerHTML = "";

  matches.forEach(item => {
    const card = document.createElement('div');
    card.className = 'match-card';

    let glowColor = "var(--match-low-color)";
    if (item.score >= 85) glowColor = "var(--match-excellent-color)";
    else if (item.score >= 70) glowColor = "var(--match-good-color)";
    else if (item.score >= 50) glowColor = "var(--match-fair-color)";

    card.innerHTML = `
      <div class="match-card-glow" style="background: ${glowColor};"></div>
      <div class="card-top">
        <div class="entity-info">
          <div class="user-avatar" style="width: 50px; height: 50px; border-radius: var(--radius-md); font-size: 1.25rem;">
            ${item.student.avatar}
          </div>
          <div class="entity-details">
            <h3>${item.student.name}</h3>
            <p>${item.student.title} &bull; <i class="lucide-briefcase" style="font-size: 0.8rem; display: inline;"></i> ${item.student.experience} Yrs Exp</p>
          </div>
        </div>
        
        <div class="match-badge-wrapper">
          <div class="match-badge ${item.colorClass}">
            <span class="match-percentage">${item.score}%</span>
            <span>Fit</span>
          </div>
          <span style="font-size: 0.7rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase;">${item.label}</span>
        </div>
      </div>
      
      <div class="card-mid">
        <p>${item.student.bio}</p>
        <div class="meta-tags">
          <span class="meta-tag"><i class="lucide-banknote"></i> Target: $${item.student.preferences.minSalary.toLocaleString()}/yr</span>
          <span class="meta-tag" style="text-transform: capitalize;"><i class="lucide-clock"></i> Prefers ${item.student.preferences.locationType}</span>
          <span class="meta-tag"><i class="lucide-map-pin"></i> Hub: ${item.student.preferences.preferredLocation}</span>
        </div>
      </div>
      
      <div class="card-bottom">
        <div class="skills-wrapper">
          ${activeJob.skillsRequired.slice(0, 5).map(s => {
            const hasSkill = item.student.skills.map(c => c.toLowerCase()).includes(s.toLowerCase());
            return `<span class="skill-tag ${hasSkill ? 'matched' : 'missing'}">${s}</span>`;
          }).join('')}
          ${activeJob.skillsRequired.length > 5 ? `<span class="skill-tag" style="background: transparent; color: var(--text-muted); border-color: transparent;">+${activeJob.skillsRequired.length - 5} more required</span>` : ''}
        </div>
        
        <div style="display: flex; gap: 0.5rem;">
          <button class="btn btn-sm btn-view-candidate-breakdown" data-std-id="${item.student.id}">Match Breakdown</button>
          <button class="btn btn-sm btn-primary btn-recruit">Contact Student</button>
        </div>
      </div>
    `;

    card.querySelector('.btn-view-candidate-breakdown').addEventListener('click', () => {
      openMatchModal(item.student, activeJob);
    });

    card.querySelector('.btn-recruit').addEventListener('click', () => {
      showToast(`Outreach email generated and sent to ${item.student.name} (${item.student.email})!`);
    });

    candidatesMatchList.appendChild(card);
  });
}

function renderEmployerJobWidget() {
  const activeJob = state.jobs.find(j => j.id === state.activeJobId);
  const container = employerJobWidgetContent;
  
  if (!activeJob) {
    container.innerHTML = `<p style="color: var(--text-muted);">Select a job to view details.</p>`;
    return;
  }

  container.innerHTML = `
    <div class="profile-widget-avatar-block" style="border-bottom: 1px solid var(--border-light); padding-bottom: 1.5rem; margin-bottom: 1.5rem;">
      <div class="entity-logo" style="background: ${activeJob.logoColor || '#6366f1'}; width: 64px; height: 64px; font-size: 1.5rem; margin-bottom: 0.5rem; border-radius: var(--radius-md);">
        ${activeJob.company.substring(0, 2).toUpperCase()}
      </div>
      <h3 class="profile-widget-name">${activeJob.title}</h3>
      <p class="profile-widget-tagline">${activeJob.company}</p>
    </div>
    
    <div class="profile-widget-info-row" style="gap: 1rem;">
      <div class="info-item">
        <span class="info-item-lbl">Experience Target:</span>
        <span class="info-item-val">${activeJob.experienceRequired}+ Years</span>
      </div>
      <div class="info-item">
        <span class="info-item-lbl">Salary Cap:</span>
        <span class="info-item-val">$${activeJob.salaryMax.toLocaleString()}/yr</span>
      </div>
      <div class="info-item">
        <span class="info-item-lbl">Work Arrangement:</span>
        <span class="info-item-val" style="text-transform: capitalize;">${activeJob.locationType} (${activeJob.location})</span>
      </div>
      
      <div style="border-top: 1px solid var(--border-light); padding-top: 1rem; margin-top: 0.5rem;">
        <span class="info-item-lbl" style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Job Summary:</span>
        <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5;">${activeJob.description}</p>
      </div>

      <div style="border-top: 1px solid var(--border-light); padding-top: 1rem; margin-top: 0.5rem;">
        <span class="info-item-lbl" style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Required Skill Vector:</span>
        <div class="skills-scroll">
          <div class="skills-wrapper">
            ${activeJob.skillsRequired.map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

// --- Modals Management ---

// 1. MATCH BREAKDOWN MODAL
function openMatchModal(student, job) {
  const analysis = calculateMatch(student, job);
  
  // Header details
  document.getElementById('modal-match-title').textContent = job.title;
  document.getElementById('modal-match-subtitle').textContent = `${student.name} + ${job.company}`;
  
  // Overall fit circular score representation
  document.getElementById('modal-radial-pct').textContent = `${analysis.score}%`;
  
  const offset = 314.16 - (analysis.score / 100) * 314.16;
  const fillRing = document.getElementById('modal-radial-fill');
  
  let strokeColor = "var(--match-low-color)";
  if (analysis.score >= 85) strokeColor = "var(--match-excellent-color)";
  else if (analysis.score >= 70) strokeColor = "var(--match-good-color)";
  else if (analysis.score >= 50) strokeColor = "var(--match-fair-color)";
  
  fillRing.style.stroke = strokeColor;
  fillRing.style.strokeDashoffset = offset;
  
  document.getElementById('modal-summary-heading').textContent = analysis.label;
  document.getElementById('modal-summary-heading').style.color = strokeColor;
  
  let descriptionText = "";
  if (analysis.score >= 85) {
    descriptionText = `Outstanding compatibility! ${student.name} is a highly suitable student candidate for this role at ${job.company}. They possess the overwhelming majority of requested skills, exceed the requested experience, and preferences are fully met.`;
  } else if (analysis.score >= 70) {
    descriptionText = `Strong potential. The student has a solid overlap with the job specifications. There are minor skill gaps or work arrangement negotiations required, but overall suitability is highly promising.`;
  } else if (analysis.score >= 50) {
    descriptionText = `Moderate overlap. This role would require some compromise. Check the skills vector mismatch details below to see if training or mentoring can bridge the gaps.`;
  } else {
    descriptionText = `Low compatibility profile. Significant differences exist in skill requirements, experience levels, or work style locations.`;
  }
  document.getElementById('modal-summary-text').textContent = descriptionText;

  // Component 1: Skills Breakdown
  document.getElementById('modal-score-skills').textContent = `${analysis.breakdown.skills.score} / ${analysis.breakdown.skills.max}`;
  document.getElementById('modal-bar-skills').style.width = `${(analysis.breakdown.skills.score / analysis.breakdown.skills.max) * 100}%`;
  
  const matchedBox = document.getElementById('modal-skills-matched');
  matchedBox.innerHTML = "";
  if (analysis.breakdown.skills.matched.length === 0) {
    matchedBox.innerHTML = `<span style="font-size: 0.8rem; color: var(--text-muted); font-style: italic;">None matching</span>`;
  } else {
    analysis.breakdown.skills.matched.forEach(s => {
      const tag = document.createElement('span');
      tag.className = 'skill-tag matched';
      tag.textContent = s;
      matchedBox.appendChild(tag);
    });
  }

  const missingBox = document.getElementById('modal-skills-missing');
  missingBox.innerHTML = "";
  if (analysis.breakdown.skills.missing.length === 0) {
    missingBox.innerHTML = `<span style="font-size: 0.8rem; color: var(--text-muted); font-style: italic;">No skill gaps identified! Perfect skill fit.</span>`;
  } else {
    analysis.breakdown.skills.missing.forEach(s => {
      const tag = document.createElement('span');
      tag.className = 'skill-tag missing';
      tag.textContent = s;
      missingBox.appendChild(tag);
    });
  }

  // Component 2: Experience Breakdown
  document.getElementById('modal-score-exp').textContent = `${analysis.breakdown.experience.score} / ${analysis.breakdown.experience.max}`;
  document.getElementById('modal-bar-exp').style.width = `${(analysis.breakdown.experience.score / analysis.breakdown.experience.max) * 100}%`;
  document.getElementById('modal-explanation-exp').innerHTML = `
    Job requires: <strong>${analysis.breakdown.experience.required} Yrs</strong> &bull; 
    Student has: <strong>${analysis.breakdown.experience.actual} Yrs</strong><br>
    <span style="color: var(--text-secondary);">${analysis.breakdown.experience.explanation}</span>
  `;

  // Component 3: Salary Breakdown
  document.getElementById('modal-score-salary').textContent = `${analysis.breakdown.salary.score} / ${analysis.breakdown.salary.max}`;
  document.getElementById('modal-bar-salary').style.width = `${(analysis.breakdown.salary.score / analysis.breakdown.salary.max) * 100}%`;
  document.getElementById('modal-explanation-salary').innerHTML = `
    Student expects min: <strong>$${analysis.breakdown.salary.target.toLocaleString()}/yr</strong> &bull; 
    Job offers max: <strong>$${analysis.breakdown.salary.offered.toLocaleString()}/yr</strong><br>
    <span style="color: var(--text-secondary);">${analysis.breakdown.salary.explanation}</span>
  `;

  // Component 4: Location Breakdown
  document.getElementById('modal-score-location').textContent = `${analysis.breakdown.location.score} / ${analysis.breakdown.location.max}`;
  document.getElementById('modal-bar-location').style.width = `${(analysis.breakdown.location.score / analysis.breakdown.location.max) * 100}%`;
  document.getElementById('modal-explanation-location').innerHTML = `
    Student prefers: <strong>${analysis.breakdown.location.target.toUpperCase()}</strong> &bull; 
    Job is: <strong>${analysis.breakdown.location.offered.toUpperCase()} (${job.location})</strong><br>
    <span style="color: var(--text-secondary);">${analysis.breakdown.location.explanation}</span>
  `;

  matchModal.classList.add('active');
}

// 2. EDIT PROFILE MODAL
function openProfileModal() {
  const activeStudent = state.students.find(s => s.id === state.activeStudentId);
  if (!activeStudent) return;

  // Set values
  document.getElementById('prof-name').value = activeStudent.name;
  document.getElementById('prof-title').value = activeStudent.title;
  document.getElementById('prof-exp').value = activeStudent.experience;
  document.getElementById('prof-salary').value = activeStudent.preferences.minSalary;
  document.getElementById('prof-loc-type').value = activeStudent.preferences.locationType;
  document.getElementById('prof-loc').value = activeStudent.preferences.preferredLocation;
  document.getElementById('prof-bio').value = activeStudent.bio;

  // Build skills grid checkboxes
  const grid = document.getElementById('prof-skills-grid');
  grid.innerHTML = "";
  
  MASTER_SKILLS.forEach(skill => {
    const label = document.createElement('label');
    label.className = 'checkbox-label';
    
    const isChecked = activeStudent.skills.map(s => s.toLowerCase()).includes(skill.toLowerCase());
    
    label.innerHTML = `
      <input type="checkbox" name="prof-skills" value="${skill}" ${isChecked ? 'checked' : ''}>
      <span>${skill}</span>
    `;
    grid.appendChild(label);
  });

  profileModal.classList.add('active');
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  
  const activeStudent = state.students.find(s => s.id === state.activeStudentId);
  if (!activeStudent) return;

  const name = document.getElementById('prof-name').value.trim();
  const title = document.getElementById('prof-title').value.trim();
  const experience = parseInt(document.getElementById('prof-exp').value);
  const salary = parseInt(document.getElementById('prof-salary').value);
  const locationType = document.getElementById('prof-loc-type').value;
  const location = document.getElementById('prof-loc').value.trim();
  const bio = document.getElementById('prof-bio').value.trim();

  const selectedSkills = [];
  document.querySelectorAll('input[name="prof-skills"]:checked').forEach(cb => {
    selectedSkills.push(cb.value);
  });

  if (!serverOnline) {
    activeStudent.name = name;
    activeStudent.title = title;
    activeStudent.experience = experience;
    activeStudent.preferences.minSalary = salary;
    activeStudent.preferences.locationType = locationType;
    activeStudent.preferences.preferredLocation = location;
    activeStudent.bio = bio;
    activeStudent.skills = selectedSkills;
    activeStudent.avatar = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || "ST";

    saveStateToStorage();
    profileModal.classList.remove('active');
    renderApp();
    showToast("Student profile successfully updated!");
    return;
  }

  const payload = {
    name, title, experience, minSalary: salary,
    locationType, preferredLocation: location, bio,
    skills: selectedSkills
  };

  try {
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    
    if (result.success) {
      profileModal.classList.remove('active');
      showToast("Profile successfully updated in database!");
      await loadData();
      renderApp();
    } else {
      showToast(result.message || "Failed to update profile.");
    }
  } catch (err) {
    showToast("Server connection error.");
  }
}

// 3. POST NEW JOB MODAL
function openJobModal() {
  document.getElementById('post-job-form').reset();
  
  const grid = document.getElementById('job-skills-grid');
  grid.innerHTML = "";
  
  MASTER_SKILLS.forEach(skill => {
    const label = document.createElement('label');
    label.className = 'checkbox-label';
    label.innerHTML = `
      <input type="checkbox" name="job-skills" value="${skill}">
      <span>${skill}</span>
    `;
    grid.appendChild(label);
  });

  jobModal.classList.add('active');
}

async function handleJobPosting(e) {
  e.preventDefault();

  const title = document.getElementById('job-post-title').value.trim();
  const exp = parseInt(document.getElementById('job-post-exp').value) || 0;
  const salary = parseInt(document.getElementById('job-post-salary').value) || 0;
  const locationType = document.getElementById('job-post-loc-type').value;
  const location = document.getElementById('job-post-loc').value.trim();
  const description = document.getElementById('job-post-desc').value.trim();

  const selectedSkills = [];
  document.querySelectorAll('input[name="job-skills"]:checked').forEach(cb => {
    selectedSkills.push(cb.value);
  });

  if (!serverOnline) {
    const colors = ["#4F46E5", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B"];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const companyName = state.currentWorkspace === "employer" ? (state.currentUser?.company || "My Company") : "Independent recruiter";

    const newJob = {
      id: `job-${Date.now()}`,
      company: companyName,
      logoColor: randomColor,
      title,
      experienceRequired: exp,
      skillsRequired: selectedSkills,
      locationType,
      location,
      salaryMax: salary,
      description
    };

    state.jobs.unshift(newJob);
    state.activeJobId = newJob.id; 

    saveStateToStorage();
    jobModal.classList.remove('active');
    renderApp();
    showToast(`Successfully posted new position: ${newJob.title}!`);
    return;
  }

  const payload = {
    title,
    experienceRequired: exp,
    salaryMax: salary,
    locationType,
    location,
    description,
    skillsRequired: selectedSkills
  };

  try {
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    
    if (result.success) {
      jobModal.classList.remove('active');
      showToast("Job opening successfully posted!");
      state.activeJobId = result.jobId;
      await loadData();
      renderApp();
    } else {
      showToast(result.message || "Failed to post job.");
    }
  } catch (err) {
    showToast("Server connection error.");
  }
}
