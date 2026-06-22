/**
 * Mock Database for Student-Job Matching Platform
 * Loaded as a global script in the browser.
 */

const defaultStudents = [
  {
    id: "std-1",
    name: "Sarah Jenkins",
    title: "Senior Frontend Engineer",
    email: "sarah.jenkins@devmail.io",
    avatar: "SJ",
    experience: 6,
    skills: ["React", "JavaScript", "TypeScript", "CSS3", "HTML5", "Next.js", "Redux", "Webpack", "Tailwind CSS", "Jest"],
    preferences: {
      locationType: "remote",
      preferredLocation: "New York, NY",
      minSalary: 120000
    },
    bio: "Passionate Frontend Engineer with 6+ years of experience building high-performance web applications. Specialized in React ecosystems, accessibility (a11y), and state management. Looking for a forward-thinking remote team."
  },
  {
    id: "std-2",
    name: "Michael Chen",
    title: "Data Scientist & ML Engineer",
    email: "mchen@datascience.net",
    avatar: "MC",
    experience: 4,
    skills: ["Python", "SQL", "TensorFlow", "PyTorch", "Scikit-Learn", "Pandas", "NumPy", "Data Visualization", "AWS", "Git"],
    preferences: {
      locationType: "hybrid",
      preferredLocation: "San Francisco, CA",
      minSalary: 140000
    },
    bio: "Data Scientist with a strong mathematical background. Experienced in deploying machine learning models to production, engineering analytics pipelines, and uncovering insights from massive datasets."
  },
  {
    id: "std-3",
    name: "Elena Rostova",
    title: "Product Manager",
    email: "elena.rostova@prodops.org",
    avatar: "ER",
    experience: 5,
    skills: ["Product Roadmap", "Agile", "Scrum", "SQL", "Jira", "User Research", "A/B Testing", "Figma", "Data Analytics"],
    preferences: {
      locationType: "onsite",
      preferredLocation: "Chicago, IL",
      minSalary: 110000
    },
    bio: "User-centric Product Manager with a history of scaling SaaS platforms. Expert at translating user needs into technical specifications and leading cross-functional engineering teams to successful product launches."
  },
  {
    id: "std-4",
    name: "David Kim",
    title: "Junior Full Stack Developer",
    email: "dkim.codes@gmail.com",
    avatar: "DK",
    experience: 2,
    skills: ["JavaScript", "Node.js", "Express", "MongoDB", "React", "HTML5", "CSS3", "Git", "REST APIs", "PostgreSQL"],
    preferences: {
      locationType: "remote",
      preferredLocation: "Austin, TX",
      minSalary: 75000
    },
    bio: "Highly motivated bootcamp graduate and self-taught full-stack developer. Quick learner eager to contribute to robust backends and clean frontends under senior mentorship."
  },
  {
    id: "std-5",
    name: "Sophia Martinez",
    title: "Lead UI/UX Designer",
    email: "sophia.design@creative.co",
    avatar: "SM",
    experience: 8,
    skills: ["Figma", "Adobe XD", "User Research", "Wireframing", "Prototyping", "Design Systems", "HTML5", "CSS3", "Interaction Design"],
    preferences: {
      locationType: "hybrid",
      preferredLocation: "Los Angeles, CA",
      minSalary: 135000
    },
    bio: "Design leader dedicated to crafting intuitive, pixel-perfect user journeys. Experienced in establishing design languages, mentoring designers, and collaborating closely with engineering teams."
  }
];

const defaultJobs = [
  {
    id: "job-1",
    company: "TechNexus Corp",
    logoColor: "#4F46E5", // Indigo
    title: "Senior React Developer",
    experienceRequired: 5,
    skillsRequired: ["React", "TypeScript", "CSS3", "HTML5", "Next.js", "Redux", "Webpack", "Tailwind CSS"],
    locationType: "remote",
    location: "Global / Remote",
    salaryMax: 145000,
    description: "Join our core UI engineering team to build our next-generation enterprise SaaS. You will lead UI architecture, optimize performance, and help mentor junior team members. Strong proficiency in React, TypeScript, and modern styling utilities is required."
  },
  {
    id: "job-2",
    company: "CognitiveAI Labs",
    logoColor: "#10B981", // Mint Green
    title: "Machine Learning Engineer",
    experienceRequired: 3,
    skillsRequired: ["Python", "SQL", "TensorFlow", "PyTorch", "Pandas", "Scikit-Learn", "AWS", "Docker"],
    locationType: "hybrid",
    location: "San Francisco, CA",
    salaryMax: 160000,
    description: "We are seeking an ML Engineer to build, train, and scale predictive intelligence models. You will work with our core analytics API and contribute to our deep learning pipelines. Python, PyTorch/TensorFlow, and Docker experience are key."
  },
  {
    id: "job-3",
    company: "SaaSify Solutions",
    logoColor: "#3B82F6", // Blue
    title: "Technical Product Manager",
    experienceRequired: 4,
    skillsRequired: ["Product Roadmap", "Agile", "SQL", "Jira", "User Research", "Metrics & Analytics"],
    locationType: "onsite",
    location: "Chicago, IL",
    salaryMax: 125000,
    description: "Drive the roadmap of our analytics platform. In this role, you will define user stories, coordinate sprint plans, run SQL analyses, and interact with developers and enterprise clients daily."
  },
  {
    id: "job-4",
    company: "WebCraft Studio",
    logoColor: "#8B5CF6", // Purple
    title: "Frontend Engineer (React/Vue)",
    experienceRequired: 3,
    skillsRequired: ["React", "JavaScript", "HTML5", "CSS3", "REST APIs", "Git", "Figma"],
    locationType: "remote",
    location: "Remote (USA)",
    salaryMax: 90000,
    description: "Looking for an energetic frontend developer to help build high-fidelity marketing sites and web apps for our startup clients. Collaboration with UI/UX designers and pixel-perfect design translation are central to the job."
  },
  {
    id: "job-5",
    company: "DesignScale Inc",
    logoColor: "#EC4899", // Pink
    title: "Senior UX Designer",
    experienceRequired: 6,
    skillsRequired: ["Figma", "Design Systems", "Prototyping", "Wireframing", "User Research", "Interaction Design"],
    locationType: "hybrid",
    location: "Los Angeles, CA",
    salaryMax: 140000,
    description: "DesignScale is scaling its design system. We need a Senior Designer to lead this effort, conduct thorough user research, and structure workflows that streamline product layouts from idea to deployment."
  }
];
