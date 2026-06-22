/**
 * Matching Engine Verification Script
 * Validates the scoring algorithm correctness under different match conditions.
 * Compatible with classic global browser script structures.
 */
const fs = require('fs');
const path = require('path');

function runTests() {
  console.log("==================================================");
  console.log("   Student-Job Matching Engine Validator          ");
  console.log("==================================================\n");

  let calculateMatch;
  try {
    const filePath = path.join(__dirname, 'matchingEngine.js');
    const engineCode = fs.readFileSync(filePath, 'utf8');
    
    // Dynamically execute code to expose calculateMatch function
    const context = {};
    const executeInContext = new Function('exports', engineCode + '\nexports.calculateMatch = calculateMatch;');
    executeInContext(context);
    calculateMatch = context.calculateMatch;
  } catch (err) {
    console.error("Failed to load or execute matchingEngine.js. Make sure the file exists and is in the correct directory.", err);
    process.exit(1);
  }

  let totalTests = 0;
  let passedTests = 0;

  function assert(condition, message) {
    totalTests++;
    if (condition) {
      passedTests++;
      console.log(`[PASS] ${message}`);
    } else {
      console.error(`[FAIL] ${message}`);
    }
  }

  // --- Mock Test Cases ---

  // 1. Perfect Match Case
  const stdPerfect = {
    name: "Perfect Student",
    experience: 5,
    skills: ["React", "TypeScript", "Node.js"],
    preferences: {
      locationType: "remote",
      preferredLocation: "San Francisco, CA",
      minSalary: 100000
    }
  };

  const jobPerfect = {
    company: "Perfect Corp",
    experienceRequired: 5,
    skillsRequired: ["React", "TypeScript", "Node.js"],
    locationType: "remote",
    location: "Remote",
    salaryMax: 120000
  };

  const perfectMatch = calculateMatch(stdPerfect, jobPerfect);
  console.log("Perfect Match Score Output:", perfectMatch.score);
  assert(perfectMatch.score === 100, "Perfect match should result in a 100% score.");
  assert(perfectMatch.label === "Excellent Match", "100% score should map to 'Excellent Match'.");
  assert(perfectMatch.breakdown.skills.missing.length === 0, "No missing skills should be identified.");

  // 2. Lacking Experience Case
  const stdJunior = {
    name: "Junior Student",
    experience: 1,
    skills: ["React", "TypeScript", "Node.js"],
    preferences: {
      locationType: "remote",
      preferredLocation: "San Francisco, CA",
      minSalary: 100000
    }
  };

  const jobSenior = {
    company: "Senior Corp",
    experienceRequired: 5, // Requires 5 yrs, student has 1 yr
    skillsRequired: ["React", "TypeScript", "Node.js"],
    locationType: "remote",
    location: "Remote",
    salaryMax: 120000
  };

  const expMismatchMatch = calculateMatch(stdJunior, jobSenior);
  console.log("Experience Mismatch Score Output:", expMismatchMatch.score);
  // Experience score should be (1/5) * 20 = 4 points instead of 20 (loss of 16 points)
  // Overall score: 50 (skills) + 4 (exp) + 15 (salary) + 15 (location) = 84%
  assert(expMismatchMatch.score === 84, "Should receive partial score for experience (expecting 84%).");
  assert(expMismatchMatch.breakdown.experience.score === 4, "Experience score should be 4/20.");

  // 3. Location Conflict Case
  const stdRemoteOnly = {
    name: "Remote Student",
    experience: 5,
    skills: ["React", "TypeScript", "Node.js"],
    preferences: {
      locationType: "remote",
      preferredLocation: "Austin, TX",
      minSalary: 100000
    }
  };

  const jobOnsiteOnly = {
    company: "Office Corp",
    experienceRequired: 5,
    skillsRequired: ["React", "TypeScript", "Node.js"],
    locationType: "onsite", // conflict
    location: "San Jose, CA",
    salaryMax: 120000
  };

  const locMismatchMatch = calculateMatch(stdRemoteOnly, jobOnsiteOnly);
  console.log("Location Conflict Score Output:", locMismatchMatch.score);
  // Location score should be 0 (loss of 15 points)
  // Overall score should be 85%
  assert(locMismatchMatch.score === 85, "Should score 85% due to remote vs on-site mismatch.");
  assert(locMismatchMatch.breakdown.location.score === 0, "Location score should be 0/15.");

  // 4. Budget Mismatch Case
  const stdExpensive = {
    name: "High Salary Student",
    experience: 5,
    skills: ["React", "TypeScript", "Node.js"],
    preferences: {
      locationType: "remote",
      preferredLocation: "Austin, TX",
      minSalary: 150000 // expects 150k
    }
  };

  const jobCheap = {
    company: "Bootstrap Corp",
    experienceRequired: 5,
    skillsRequired: ["React", "TypeScript", "Node.js"],
    locationType: "remote",
    location: "Remote",
    salaryMax: 100000 // offers 100k
  };

  const salaryMismatchMatch = calculateMatch(stdExpensive, jobCheap);
  console.log("Salary Budget Conflict Score Output:", salaryMismatchMatch.score);
  // Deficit is 33%, ratio = 100/150 = 66.7% (below 80% threshold). Salary score = 0.
  // Overall score: 50 + 20 + 0 + 15 = 85%.
  assert(salaryMismatchMatch.score === 85, "Salary score should be 0 since offered budget is significantly below expectations.");
  assert(salaryMismatchMatch.breakdown.salary.score === 0, "Salary score should be 0/15.");

  // 5. Skill Gap Case
  const stdFewSkills = {
    name: "Few Skills Student",
    experience: 5,
    skills: ["React"], // missing TypeScript, Node.js
    preferences: {
      locationType: "remote",
      preferredLocation: "Austin, TX",
      minSalary: 100000
    }
  };

  const skillMismatchMatch = calculateMatch(stdFewSkills, jobPerfect);
  console.log("Skill Gap Score Output:", skillMismatchMatch.score);
  // Skills matches: 1/3. Skill score is (1/3) * 50 = 16.67 points (rounded to 17 overall)
  // Overall score: 17 + 20 + 15 + 15 = 67% (Fair Match)
  assert(skillMismatchMatch.score === 67, "Should score 67% due to missing 2 out of 3 core skills.");
  assert(skillMismatchMatch.breakdown.skills.matched.length === 1, "Should identify 1 matched skill.");
  assert(skillMismatchMatch.breakdown.skills.missing.length === 2, "Should identify 2 missing skills.");

  // --- Print Summary ---
  console.log("\n==================================================");
  console.log(` Test Suite Results: ${passedTests} / ${totalTests} Passed `);
  console.log("==================================================");

  if (passedTests === totalTests) {
    console.log("All matching engine assertions validated successfully! \u2714\n");
  } else {
    console.error("Some engine scoring assertions failed. Please inspect logic. \u2718\n");
    process.exit(1);
  }
}

runTests();
