/**
 * Student-Job Matching Engine
 * Computes scores based on skills, experience, salary, and location.
 * Loaded as a global script in the browser.
 */

/**
 * Calculates a match score between a student and a job.
 * @param {Object} student - The student profile object.
 * @param {Object} job - The job posting object.
 * @returns {Object} Detailed match analysis and overall score (0-100).
 */
function calculateMatch(student, job) {
  // --- 1. Skills Scoring (Max 50 points) ---
  const jobSkills = (job.skillsRequired || []).map(s => s.toLowerCase());
  const stdSkills = (student.skills || []).map(s => s.toLowerCase());
  
  let skillScore = 0;
  let matchedSkills = [];
  let missingSkills = [];
  
  if (jobSkills.length === 0) {
    skillScore = 50;
  } else {
    job.skillsRequired.forEach(skill => {
      if (stdSkills.includes(skill.toLowerCase())) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    });
    
    const matchRatio = matchedSkills.length / jobSkills.length;
    skillScore = matchRatio * 50;
  }

  // --- 2. Experience Scoring (Max 20 points) ---
  let experienceScore = 0;
  const expRequired = job.experienceRequired || 0;
  const expActual = student.experience || 0;
  let experienceExplanation = "";
  
  if (expRequired === 0) {
    experienceScore = 20;
    experienceExplanation = "No experience required for this role.";
  } else if (expActual >= expRequired) {
    experienceScore = 20;
    const difference = expActual - expRequired;
    experienceExplanation = difference > 0 
      ? `Meets requirements (Exceeds by ${difference} year${difference === 1 ? '' : 's'})`
      : "Meets experience requirements exactly.";
  } else {
    experienceScore = (expActual / expRequired) * 20;
    const gap = expRequired - expActual;
    experienceExplanation = `Lacks experience (Gap of ${gap} year${gap === 1 ? '' : 's'})`;
  }

  // --- 3. Salary Fit Scoring (Max 15 points) ---
  let salaryScore = 0;
  const targetMin = student.preferences?.minSalary || 0;
  const offeredMax = job.salaryMax || 0;
  let salaryExplanation = "";
  
  if (targetMin === 0) {
    salaryScore = 15;
    salaryExplanation = "No salary preferences specified.";
  } else if (offeredMax >= targetMin) {
    salaryScore = 15;
    const difference = offeredMax - targetMin;
    salaryExplanation = difference > 0
      ? `Offered budget ($${offeredMax.toLocaleString()}) exceeds your minimum by $${difference.toLocaleString()}/yr.`
      : `Offered budget ($${offeredMax.toLocaleString()}) meets your minimum expectation.`;
  } else {
    const ratio = offeredMax / targetMin;
    if (ratio >= 0.8) {
      const percentOfMin = (ratio - 0.8) / 0.2; // 0 to 1
      salaryScore = percentOfMin * 15;
    } else {
      salaryScore = 0;
    }
    const deficit = targetMin - offeredMax;
    salaryExplanation = `Offered budget ($${offeredMax.toLocaleString()}) is $${deficit.toLocaleString()}/yr below your minimum.`;
  }

  // --- 4. Location & Work Style Alignment (Max 15 points) ---
  let locationScore = 0;
  const stdLocType = student.preferences?.locationType || "remote";
  const jobLocType = job.locationType || "remote";
  let locationExplanation = "";
  
  if (stdLocType === jobLocType) {
    locationScore = 15;
    locationExplanation = `Work styles align perfectly (${stdLocType.toUpperCase()}).`;
  } else {
    if (stdLocType === "hybrid" && jobLocType === "remote") {
      locationScore = 10;
      locationExplanation = "Remote jobs are typically highly compatible for hybrid students.";
    } else if (stdLocType === "onsite" && jobLocType === "hybrid") {
      locationScore = 10;
      locationExplanation = "Hybrid job fits student open to full onsite work.";
    } else if (stdLocType === "onsite" && jobLocType === "remote") {
      locationScore = 12;
      locationExplanation = "Remote job is highly convenient for onsite-focused students.";
    } else if (stdLocType === "hybrid" && jobLocType === "onsite") {
      locationScore = 5;
      locationExplanation = "Student prefers hybrid; job requires full-time onsite presence.";
    } else if (stdLocType === "remote" && jobLocType === "hybrid") {
      locationScore = 5;
      locationExplanation = "Student prefers remote; job requires partial onsite presence.";
    } else {
      locationScore = 0;
      locationExplanation = "Complete work style conflict: Remote preference vs On-site requirement.";
    }
  }

  // Total Score (0-100)
  const totalScore = Math.min(100, Math.round(skillScore + experienceScore + salaryScore + locationScore));
  
  // Qualitative Fit Label
  let label = "Low Match";
  let colorClass = "match-low";
  if (totalScore >= 85) {
    label = "Excellent Match";
    colorClass = "match-excellent";
  } else if (totalScore >= 70) {
    label = "Good Match";
    colorClass = "match-good";
  } else if (totalScore >= 50) {
    label = "Fair Match";
    colorClass = "match-fair";
  }

  return {
    score: totalScore,
    label,
    colorClass,
    breakdown: {
      skills: {
        score: Math.round(skillScore),
        max: 50,
        matched: matchedSkills,
        missing: missingSkills,
        percentage: Math.round((matchedSkills.length / (jobSkills.length || 1)) * 100)
      },
      experience: {
        score: Math.round(experienceScore),
        max: 20,
        required: expRequired,
        actual: expActual,
        explanation: experienceExplanation
      },
      salary: {
        score: Math.round(salaryScore),
        max: 15,
        target: targetMin,
        offered: offeredMax,
        explanation: salaryExplanation
      },
      location: {
        score: Math.round(locationScore),
        max: 15,
        target: stdLocType,
        offered: jobLocType,
        explanation: locationExplanation
      }
    }
  };
}

/**
 * Ranks all jobs for a single student.
 * @param {Object} student 
 * @param {Array} jobs 
 * @returns {Array} List of jobs combined with their match score and breakdown, sorted descending.
 */
function calculateAllMatchesForStudent(student, jobs) {
  return jobs
    .map(job => {
      const matchResult = calculateMatch(student, job);
      return {
        job,
        ...matchResult
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Ranks all students for a single job.
 * @param {Object} job 
 * @param {Array} students 
 * @returns {Array} List of students combined with their match score and breakdown, sorted descending.
 */
function calculateAllMatchesForJob(job, students) {
  return students
    .map(student => {
      const matchResult = calculateMatch(student, job);
      return {
        student,
        ...matchResult
      };
    })
    .sort((a, b) => b.score - a.score);
}
