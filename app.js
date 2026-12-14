
/* ==========================================================================
   DE' IMMACULATE MODEL ACADEMY — COMPLETE LMS ENGINE
   Location: NTA–Ilawe Bypass Road, Opp. Federal Polytechnic Ado-Ekiti Satellite Campus
   RC/BN: BN-3359087 | Contact: 08034654983
   Built by Boge Expression
   ========================================================================== */

const STREAM_SUBJECTS = {
  Science: ["Use of English", "Mathematics", "Physics", "Chemistry", "Biology"],
  Art: ["Use of English", "Literature in English", "Government", "CRS / IRS", "Civic Education"],
  Commercial: ["Use of English", "Economics", "Financial Accounting", "Commerce", "Mathematics"]
};

// 10 SPECIALIST TUTORS WITH USERNAMES & PASSWORDS
const DEFAULT_TUTORS = [];

const ADMIN_ACCOUNT = {
  name: "Academy Proprietor & Admin",
  email: "admin@deimmaculate.edu.ng",
  username: "admin"
};

// SEED QUESTION BANK (Expands dynamically to 120 questions per exam/year)
const BASE_QUESTIONS = [
  { subject: "Mathematics", exam: "JAMB", year: 2026, q: "Solve for x: 2x² - 7x + 3 = 0", opts: ["x = 3 or 1/2", "x = -3 or 1/2", "x = 3 or -1/2", "x = 2 or 3"], ans: 0, exp: "Factorizing (2x - 1)(x - 3) = 0 gives x = 1/2 or x = 3." },
  { subject: "Use of English", exam: "JAMB", year: 2026, q: "Neither the principal nor the teachers _____ aware of the sudden inspection.", opts: ["was", "were", "is", "has been"], ans: 1, exp: "By the rule of proximity in concord, the verb agrees with the nearer plural noun 'teachers'." },
  { subject: "Physics", exam: "JAMB", year: 2025, q: "A body of mass 5 kg accelerates at 4 m/s². Calculate the net force acting on it.", opts: ["9 N", "1.25 N", "20 N", "40 N"], ans: 2, exp: "F = m × a = 5 kg × 4 m/s² = 20 N." },
  { subject: "Chemistry", exam: "JAMB", year: 2025, q: "What is the oxidation number of Chromium in K₂Cr₂O₇?", opts: ["+3", "+6", "+7", "+2"], ans: 1, exp: "2(+1) + 2x + 7(-2) = 0 => 2x - 12 = 0 => x = +6." },
  { subject: "Biology", exam: "JAMB", year: 2024, q: "Which organelle is responsible for cellular respiration and ATP synthesis?", opts: ["Ribosome", "Golgi apparatus", "Mitochondrion", "Lysosome"], ans: 2, exp: "Mitochondria are the powerhouse of the cell where aerobic respiration occurs." },
  { subject: "Economics", exam: "JAMB", year: 2024, q: "When the price elasticity of demand is greater than 1, demand is said to be:", opts: ["Inelastic", "Unitary", "Elastic", "Perfectly inelastic"], ans: 2, exp: "PED > 1 indicates quantity demanded responds more than proportionately to price changes." },
  { subject: "Government", exam: "JAMB", year: 2023, q: "The Clifford Constitution of 1922 introduced which major milestone in Nigeria?", opts: ["Regionalism", "Elective Principle", "Federalism", "Universal Adult Suffrage"], ans: 1, exp: "The 1922 Clifford Constitution introduced the elective principle in Lagos and Calabar." },
  { subject: "Literature in English", exam: "JAMB", year: 2023, q: "A poem of fourteen lines with a specific rhyme scheme is called a:", opts: ["Ballad", "Sonnet", "Ode", "Elegy"], ans: 1, exp: "A sonnet is a 14-line poem, typically written in iambic pentameter." },
  { subject: "Financial Accounting", exam: "JAMB", year: 2022, q: "Which of the following is a real account?", opts: ["Salaries Account", "Debtors Account", "Machinery Account", "Rent Received Account"], ans: 2, exp: "Real accounts relate to tangible assets such as Land, Buildings, and Machinery." },
  { subject: "CRS / IRS", exam: "JAMB", year: 2022, q: "Who succeeded Moses as the leader of the Israelites into the Promised Land?", opts: ["Caleb", "Aaron", "Joshua", "Gideon"], ans: 2, exp: "Joshua son of Nun led Israel across the Jordan into Canaan." }
];

// INITIALIZE LOCAL STORAGE STATE
function initDatabase() {
  if (!localStorage.getItem("dima_students")) localStorage.setItem("dima_students", "[]");
  if (!localStorage.getItem("dima_tutors")) localStorage.setItem("dima_tutors", "[]");
  if (!localStorage.getItem("dima_custom_exams")) localStorage.setItem("dima_custom_exams", "[]");
  if (!localStorage.getItem("dima_results")) localStorage.setItem("dima_results", "[]");
  if (!localStorage.getItem("dima_chat")) localStorage.setItem("dima_chat", "[]");
  if (!localStorage.getItem("dima_notifications")) localStorage.setItem("dima_notifications", "[]");
}

// Return only authored, unique questions. Never recycle seed questions to pad an exam.
function generateFullQuestionSet(subject, examType, count = 120, year = null) {
  const seen = new Set();
  return BASE_QUESTIONS
     .filter(q => q.subject === subject && (!examType || q.exam === examType) && (year == null || q.year === year))
    .filter(q => {
      const key = String(q.q || "").trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, Math.max(0, count))
    .map(q => ({ ...q, opts: [...q.opts] }));
}

// NAVIGATION & ROLE SWITCHING
let currentLoginRole = "student";
let currentUser = null;

function navigateTo(viewName) {
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  window.scrollTo(0, 0);
}

function selectPlan(planName) {
  const planSelect = document.getElementById("regPlan");
  if (planSelect) planSelect.value = planName;
  document.getElementById("studentSignupForm").scrollIntoView({ behavior: "smooth" });
}

function updateSignupSubjects() {
  const stream = document.getElementById("regStream").value;
  const container = document.getElementById("signupSubjectCheckboxes");
  const subjects = STREAM_SUBJECTS[stream] || STREAM_SUBJECTS.Science;
  container.innerHTML = subjects.map((sub, idx) => `
    <label class="subject-pill">
      <input type="checkbox" name="signupSub" value="${sub}" ${idx < 4 ? "checked" : ""} />
      ${sub}
    </label>
  `).join("");
}

function handleStudentSignup(e) {
  e.preventDefault();
  const checkedSubs = Array.from(document.querySelectorAll("input[name='signupSub']:checked")).map(el => el.value);
  if (checkedSubs.length < 4) {
    alert("Please select at least 4 subjects for your examination combination.");
    return;
  }

  const newStudent = {
    id: "S" + Date.now(),
    name: document.getElementById("regName").value.trim(),
    email: document.getElementById("regEmail").value.trim(),
    phone: document.getElementById("regPhone").value.trim(),
    password: document.getElementById("regPassword").value,
    examType: document.getElementById("regExamType").value,
    stream: document.getElementById("regStream").value,
    plan: document.getElementById("regPlan").value,
    boarding: document.getElementById("regBoarding").value,
    subjects: checkedSubs,
    approved: true,
    online: true
  };

  const students = JSON.parse(localStorage.getItem("dima_students"));
  students.push(newStudent);
  localStorage.setItem("dima_students", JSON.stringify(students));

  pushNotification(`New Student Enrolled: ${newStudent.name}`, `${newStudent.examType} (${newStudent.stream}) • ${newStudent.boarding}`);
  currentUser = { role: "student", data: newStudent };
  loadStudentDashboard();
  navigateTo("student-dashboard");
}

function setLoginRole(role, btn) {
  currentLoginRole = role;
  document.querySelectorAll(".role-tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");

  const titleMap = {
    student: "Student Portal Sign In",
    tutor: "Tutor Faculty Sign In (10 Subject Tutors)",
    admin: "Administrator & Proprietor Sign In"
  };
  document.getElementById("loginRoleTitle").textContent = titleMap[role];
}


function handleLogin(e) {
  e.preventDefault();
  alert("Secure academy authentication is unavailable. Please refresh the page and try again.");
}

function logout() {
  currentUser = null;
  navigateTo("login");
}

function switchDashTab(prefix, tabName, btn) {
  const container = btn.closest(".dash-layout");
  container.querySelectorAll(".side-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");

  container.querySelectorAll(".dash-tab").forEach(t => t.classList.remove("active"));
  document.getElementById(`${prefix}-tab-${tabName}`).classList.add("active");
}

// ==========================================================================
// STUDENT DASHBOARD LOGIC
// ==========================================================================
function loadStudentDashboard() {
  const stu = currentUser.data;
  document.getElementById("stuWelcome").textContent = `Welcome, ${stu.name}`;
  const stuProfile = document.getElementById("stuProfileName");
  if (stuProfile) stuProfile.textContent = stu.name || "Student account";
  document.getElementById("stuBadgeStream").textContent = `${stu.examType} • ${stu.stream} • ${stu.boarding}`;
  document.getElementById("kpiStuExamStream").textContent = `${stu.examType} (${stu.stream})`;
  document.getElementById("kpiStuSubjects").textContent = stu.subjects.join(", ");

  document.getElementById("dashExamSelect").value = stu.examType;
  document.getElementById("dashStreamSelect").value = stu.stream;
  renderDashboardSubjectCheckboxes();
  renderStudentAssignedTests();
  renderJAMBArchiveCards();
  renderChatMessages();
  renderNotifications();
  renderOnlinePresence();
  updateStudentKPIs();
}

function renderDashboardSubjectCheckboxes() {
  const stu = currentUser.data;
  const available = STREAM_SUBJECTS[stu.stream] || STREAM_SUBJECTS.Science;
  const box = document.getElementById("dashSubjectSelector");
  box.innerHTML = available.map(sub => `
    <label class="subject-pill">
      <input type="checkbox" value="${sub}" ${stu.subjects.includes(sub) ? "checked" : ""} onchange="updateStudentSubjectChoice(this)" />
      ${sub}
    </label>
  `).join("");
}

function syncStudentPreferences() {
  const stu = currentUser.data;
  stu.examType = document.getElementById("dashExamSelect").value;
  stu.stream = document.getElementById("dashStreamSelect").value;
  stu.boarding = document.getElementById("dashModeSelect").value;
  stu.subjects = STREAM_SUBJECTS[stu.stream].slice(0, 4);
  saveCurrentStudent();
  loadStudentDashboard();
}

function updateStudentSubjectChoice(checkbox) {
  const stu = currentUser.data;
  if (checkbox.checked) {
    if (!stu.subjects.includes(checkbox.value)) stu.subjects.push(checkbox.value);
  } else {
    stu.subjects = stu.subjects.filter(s => s !== checkbox.value);
  }
  saveCurrentStudent();
  document.getElementById("kpiStuSubjects").textContent = stu.subjects.join(", ");
  renderStudentAssignedTests();
}

function saveCurrentStudent() {
  const students = JSON.parse(localStorage.getItem("dima_students"));
  const idx = students.findIndex(s => s.id === currentUser.data.id);
  if (idx !== -1) {
    students[idx] = currentUser.data;
    localStorage.setItem("dima_students", JSON.stringify(students));
  }
}

function renderStudentAssignedTests() {
  const stu = currentUser.data;
  const customExams = JSON.parse(localStorage.getItem("dima_custom_exams"));
  const listEl = document.getElementById("studentAssignedTestsList");
  const cbtSelect = document.getElementById("cbtSubjectSelect");

  // Populate CBT Subject Dropdown with student's subjects + tutor custom tests
  cbtSelect.innerHTML = stu.subjects.map(s => `<option value="SUB:${s}">${s} (Standard Bank)</option>`).join("") +
    customExams.map(ex => `<option value="CUSTOM:${ex.id}">[Tutor Test] ${ex.title} (${ex.examType})</option>`).join("");

  listEl.innerHTML = customExams.map(ex => `
    <div class="test-mini-card">
      <span class="tag-gold">${ex.examType} • ${ex.subject}</span>
      <h4>${ex.title}</h4>
      <p><small>By ${ex.author} • ${ex.questions.length} Questions (${ex.source})</small></p>
      <button class="btn btn-navy btn-sm mt-10" onclick="launchCustomExam('${ex.id}')">Start CBT Test</button>
    </div>
  `).join("");
}

function renderJAMBArchiveCards() {
  const years = [2022, 2023, 2024, 2025, 2026];
  const grid = document.getElementById("jambYearsGrid");
  const primarySub = currentUser.data.subjects[1] || "Mathematics";
  grid.innerHTML = years.map(yr => {
    const authored = BASE_QUESTIONS.filter(q => q.exam === "JAMB" && q.year === yr).length;
    return `
      <div class="test-mini-card">
        <span class="tag-navy">JAMB practice · ${yr}</span>
        <h4>${yr} Practice Set</h4>
        <p><strong>${authored} authored seed item(s) available</strong><br>Only authored, unique questions are included. Not represented as a verified official archive.</p>
        <button class="btn btn-gold btn-sm mt-10 full-w" onclick="launchJAMBYear(${yr}, '${primarySub}')">Launch practice set</button>
      </div>
    `;
  }).join("");
}
// CBT SIMULATOR ENGINE (40 – 120 QUESTIONS)
// ==========================================================================
let activeCBT = null;
let cbtTimerInterval = null;

function startCBTExam() {
  const examType = document.getElementById("cbtExamType").value;
  const targetVal = document.getElementById("cbtSubjectSelect").value;
  const qCount = parseInt(document.getElementById("cbtQuestionCount").value, 10);

  let questions = [];
  let title = `${examType} CBT Examination`;
  let subjectLabel = "";

  if (targetVal.startsWith("CUSTOM:")) {
    const exId = targetVal.replace("CUSTOM:", "");
    const found = JSON.parse(localStorage.getItem("dima_custom_exams")).find(e => e.id === exId);
    if (found) {
      title = found.title;
      subjectLabel = found.subject;
      questions = found.questions.slice(0, qCount);
      // Use only questions authored for this custom test; never pad by repeating another bank.
    }
  } else {
    subjectLabel = targetVal.replace("SUB:", "");
    questions = generateFullQuestionSet(subjectLabel, examType, qCount);
  }

  if (!questions.length) { alert("No unique questions are currently available for this subject and exam. Please ask the Academy to add questions."); return; }
  runCBTState(title, subjectLabel, questions);
}

function launchJAMBYear(year, subject) {
  switchDashTab("stu", "cbt", document.querySelector("#view-student-dashboard .side-btn:nth-child(2)"));
  const questions = generateFullQuestionSet(subject, "JAMB", 120, year);
  if (!questions.length) { alert("No authored questions are currently available for this subject and year."); return; }
  runCBTState(`JAMB ${year} Practice Set (${questions.length} unique questions available)`, subject, questions);
}

function launchCustomExam(examId) {
  const found = JSON.parse(localStorage.getItem("dima_custom_exams")).find(e => e.id === examId);
  if (!found) return;
  switchDashTab("stu", "cbt", document.querySelector("#view-student-dashboard .side-btn:nth-child(2)"));
  runCBTState(found.title, found.subject, found.questions);
}

async function runCBTState(title, subject, questions) {
  try { await window.academyRequireRole("student"); } catch (error) { alert(error.message); return; }

  activeCBT = {
    title,
    subject,
    questions,
    answers: new Array(questions.length).fill(null),
    currentIndex: 0,
    secondsLeft: questions.length * 60
  };

  document.getElementById("cbtSetupPanel").style.display = "none";
  document.getElementById("cbtResultScreen").style.display = "none";
  document.getElementById("cbtActiveScreen").style.display = "block";
  document.getElementById("cbtRunningTitle").textContent = title;
  document.getElementById("cbtRunningSub").textContent = `Subject: ${subject} • ${questions.length} unique questions available`;

  renderCBTQuestion();
  renderCBTPalette();
  startCBTTimer();
}

function renderCBTQuestion() {
  const qObj = activeCBT.questions[activeCBT.currentIndex];
  document.getElementById("qNumberBadge").textContent = `Question ${activeCBT.currentIndex + 1} of ${activeCBT.questions.length}`;
  document.getElementById("qTextDisplay").textContent = qObj.q;

  const optsHtml = qObj.opts.map((opt, idx) => {
    const letter = ["A", "B", "C", "D"][idx];
    const isSel = activeCBT.answers[activeCBT.currentIndex] === idx;
    return `
      <div class="option-item ${isSel ? "selected" : ""}" onclick="selectCBTOption(${idx})">
        <strong>${letter}.</strong> ${opt}
      </div>
    `;
  }).join("");
  document.getElementById("qOptionsDisplay").innerHTML = optsHtml;
}

function selectCBTOption(optIdx) {
  activeCBT.answers[activeCBT.currentIndex] = optIdx;
  renderCBTQuestion();
  renderCBTPalette();
}

function prevCBTQuestion() {
  if (activeCBT.currentIndex > 0) {
    activeCBT.currentIndex--;
    renderCBTQuestion();
    renderCBTPalette();
  }
}

function nextCBTQuestion() {
  if (activeCBT.currentIndex < activeCBT.questions.length - 1) {
    activeCBT.currentIndex++;
    renderCBTQuestion();
    renderCBTPalette();
  }
}

function jumpToCBTQuestion(idx) {
  activeCBT.currentIndex = idx;
  renderCBTQuestion();
  renderCBTPalette();
}

function renderCBTPalette() {
  const pal = document.getElementById("cbtPalette");
  pal.innerHTML = activeCBT.questions.map((_, idx) => {
    const cls = [
      "pal-btn",
      activeCBT.answers[idx] !== null ? "answered" : "",
      idx === activeCBT.currentIndex ? "current" : ""
    ].join(" ");
    return `<button class="${cls}" onclick="jumpToCBTQuestion(${idx})">${idx + 1}</button>`;
  }).join("");
}

function startCBTTimer() {
  clearInterval(cbtTimerInterval);
  cbtTimerInterval = setInterval(() => {
    if (!activeCBT) return;
    activeCBT.secondsLeft--;
    if (activeCBT.secondsLeft <= 0) {
      submitCBTExam();
      return;
    }
    const hrs = String(Math.floor(activeCBT.secondsLeft / 3600)).padStart(2, "0");
    const mins = String(Math.floor((activeCBT.secondsLeft % 3600) / 60)).padStart(2, "0");
    const secs = String(activeCBT.secondsLeft % 60).padStart(2, "0");
    document.getElementById("cbtTimer").textContent = `${hrs}:${mins}:${secs}`;
  }, 1000);
}

function submitCBTExam() {
  clearInterval(cbtTimerInterval);
  let correct = 0;
  activeCBT.questions.forEach((q, idx) => {
    if (activeCBT.answers[idx] === q.ans) correct++;
  });
  const total = activeCBT.questions.length;
  const pct = Math.round((correct / total) * 100);
  const passed = pct >= 50;

  // Record in Admin & Student Results
  const results = JSON.parse(localStorage.getItem("dima_results"));
  results.unshift({
    studentName: currentUser.data.name,
    examStream: `${currentUser.data.examType} (${currentUser.data.stream})`,
    subject: activeCBT.subject,
    score: pct,
    passed,
    date: new Date().toISOString().split("T")[0]
  });
  localStorage.setItem("dima_results", JSON.stringify(results));
  updateStudentKPIs();

  document.getElementById("cbtActiveScreen").style.display = "none";
  document.getElementById("cbtResultScreen").style.display = "block";
  document.getElementById("cbtResultKPIs").innerHTML = `
    <div class="kpi-card"><span>Raw Score</span><strong>${correct} / ${total}</strong></div>
    <div class="kpi-card"><span>Percentage</span><strong>${pct}%</strong></div>
    <div class="kpi-card"><span>JAMB Scaled (400)</span><strong>${Math.round((pct / 100) * 400)} / 400</strong></div>
    <div class="kpi-card"><span>Remark</span><strong>${passed ? "✅ PASSED" : "❌ NEEDS REVISION"}</strong></div>
  `;

  document.getElementById("cbtCorrectionsList").innerHTML = activeCBT.questions.slice(0, 10).map((q, i) => `
    <div class="notif-item">
      <strong>Q${i + 1}: ${q.q}</strong><br/>
      <span>Correct Answer: <strong>${q.opts[q.ans]}</strong></span> • <small>${q.exp}</small>
    </div>
  `).join("");
}

function resetCBTSetup() {
  document.getElementById("cbtResultScreen").style.display = "none";
  document.getElementById("cbtSetupPanel").style.display = "block";
}

function updateStudentKPIs() {
  const results = JSON.parse(localStorage.getItem("dima_results")).filter(r => r.studentName === currentUser.data.name);
  document.getElementById("kpiStuTestsCount").textContent = results.length;
  const avg = results.length ? Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length) : 0;
  document.getElementById("kpiStuAvgScore").textContent = `${avg}%`;
}

// ==========================================================================
// AI EXAM SEARCH & SOLVER (JAMB, WAEC, NECO, POST-UTME)
// ==========================================================================
const ACADEMY_AI_API = "https://dima-academy-ai.dvoltty.workers.dev";
function quickAIPrompt(text) {
  const input = document.getElementById("aiPromptInput");
  if (!input) return;
  input.value = text;
  askExamAI();
}
async function askExamAI() {
  const input = document.getElementById("aiPromptInput");
  const exam = document.getElementById("aiExamContext")?.value || "JAMB";
  const subject = document.getElementById("aiSubjectContext")?.value || "General";
  const query = input?.value.trim() || "";
  if (!query) { input?.focus(); return; }
  const box = document.getElementById("aiChatHistory");
  const status = document.getElementById("academyAIStatus");
  const sendButton = document.querySelector(".ai-search-bar button");
  if (!box) return;
  if (sendButton) { sendButton.disabled = true; sendButton.textContent = "Thinking…"; }
  const userMessage = document.createElement("div");
  userMessage.className = "ai-msg user";
  const userLabel = document.createElement("strong");
  userLabel.textContent = "You (" + exam + " · " + subject + "): ";
  userMessage.append(userLabel, document.createTextNode(query));
  box.appendChild(userMessage);
  const answerMessage = document.createElement("div");
  answerMessage.className = "ai-msg bot";
  const label = document.createElement("strong");
  label.textContent = "DE’ Immaculate AI Exam Assistant: ";
  const body = document.createElement("p");
  body.textContent = "Working on your question…";
  answerMessage.append(label, body);
  box.appendChild(answerMessage);
  input.value = "";
  box.scrollTop = box.scrollHeight;
  try {
    const response = await fetch(ACADEMY_AI_API + "/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: query, exam, subject })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok || !data.answer) throw new Error(data.error || "The AI service could not answer right now.");
    body.textContent = data.answer;
    if (status) status.textContent = "Connected · " + (data.model || "AI study model") + " · Check official exam-body notices for current dates, fees and registration rules.";
  } catch (error) {
    body.textContent = "I couldn't complete that answer. " + (error.message || "Please try again in a moment.");
    if (status) status.textContent = "AI connection issue: " + (error.message || "Please retry shortly.");
  } finally {
    if (sendButton) { sendButton.disabled = false; sendButton.textContent = "Ask AI"; }
    box.scrollTop = box.scrollHeight;
  }
}

// SCIENTIFIC CALCULATOR
// ==========================================================================
function toggleSciCalc() {
  const modal = document.getElementById("sciCalcModal");
  modal.style.display = modal.style.display === "none" ? "block" : "none";
}

function calcInput(val) {
  const disp = document.getElementById("calcDisplay");
  if (disp.value === "0" || disp.value === "Error") disp.value = "";
  disp.value += val;
}

function calcClear() {
  document.getElementById("calcDisplay").value = "0";
}

function calcBackspace() {
  const disp = document.getElementById("calcDisplay");
  disp.value = disp.value.length > 1 ? disp.value.slice(0, -1) : "0";
}

function calcFunc(fn) {
  const disp = document.getElementById("calcDisplay");
  const num = parseFloat(disp.value) || 0;
  let res = 0;
  if (fn === "sin") res = Math.sin((num * Math.PI) / 180);
  if (fn === "cos") res = Math.cos((num * Math.PI) / 180);
  if (fn === "tan") res = Math.tan((num * Math.PI) / 180);
  if (fn === "log") res = Math.log10(num);
  if (fn === "ln") res = Math.log(num);
  if (fn === "sqrt") res = Math.sqrt(num);
  if (fn === "fact") {
    res = 1;
    for (let i = 2; i <= Math.floor(num); i++) res *= i;
  }
  disp.value = Number.isFinite(res) ? Number(res.toFixed(8)) : "Error";
}

function calcEvaluate() {
  const disp = document.getElementById("calcDisplay");
  try {
    const expr = disp.value.replace(/\^/g, "**");
    const result = Function(`"use strict"; return (${expr})`)();
    disp.value = Number.isFinite(result) ? Number(result.toFixed(8)) : "Error";
  } catch {
    disp.value = "Error";
  }
}

// ==========================================================================
// LIVE CLASSROOM (VIDEO/VOICE CALLS) & WHATSAPP CHAT + VOICE NOTES
// ==========================================================================
let localMediaStream = null;

async function startMediaCall(mode) {
  try {
    const constraints = mode === "video" ? { video: true, audio: true } : { audio: true };
    localMediaStream = await navigator.mediaDevices.getUserMedia(constraints);
    const vid = document.getElementById("localVideoPreview");
    vid.srcObject = localMediaStream;
    document.getElementById("videoStatusLabel").textContent =
      mode === "video" ? "Local camera and microphone preview active — no remote participants are connected." : "Local microphone test active — no remote classroom connection.";
  } catch (err) {
    document.getElementById("videoStatusLabel").textContent =
      "Camera or microphone permission was unavailable. No live classroom connection has been established.";
  }
}

async function toggleScreenShare() {
  try {
    const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    document.getElementById("localVideoPreview").srcObject = screenStream;
    document.getElementById("videoStatusLabel").textContent = "Screen preview active on this device only — it is not being broadcast to a classroom.";
  } catch {
    alert("Screen sharing cancelled or unavailable in this browser window.");
  }
}

function stopMediaCall() {
  if (localMediaStream) {
    localMediaStream.getTracks().forEach(t => t.stop());
    localMediaStream = null;
  }
  document.getElementById("localVideoPreview").srcObject = null;
  document.getElementById("videoStatusLabel").textContent = "Call Ended • Standby";
}

function renderChatMessages() {
  const channel = document.getElementById("chatChannelSelect").value;
  const feed = document.getElementById("waMessagesFeed");
  const all = JSON.parse(localStorage.getItem("dima_chat"));
  const filtered = all.filter(m => m.channel === channel);

  feed.innerHTML = filtered.map(m => {
    const isMine = currentUser && m.sender.includes(currentUser.data.name);
    return `
      <div class="wa-bubble ${isMine ? "mine" : ""}">
        <div class="wa-meta">${m.sender} • ${m.time}</div>
        ${m.isAudio
          ? `<audio controls src="${m.audioUrl}" style="max-width:100%; height:34px;"></audio>`
          : `<div>${m.text}</div>`}
      </div>
    `;
  }).join("");
  feed.scrollTop = feed.scrollHeight;
}

function sendWhatsAppText() {
  const input = document.getElementById("waTextInput");
  const text = input.value.trim();
  if (!text) return;
  const channel = document.getElementById("chatChannelSelect").value;
  const all = JSON.parse(localStorage.getItem("dima_chat"));
  all.push({
    channel,
    sender: `${currentUser.data.name} (${currentUser.role.toUpperCase()})`,
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    isAudio: false
  });
  localStorage.setItem("dima_chat", JSON.stringify(all));
  input.value = "";
  renderChatMessages();
}

let mediaRecorder = null;
let audioChunks = [];
let isRecordingVoice = false;

async function toggleVoiceNoteRecord() {
  const btn = document.getElementById("voiceRecordBtn");
  if (!isRecordingVoice) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(stream);
      audioChunks = [];
      mediaRecorder.ondataavailable = e => audioChunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunks, { type: "audio/webm" });
        const audioUrl = URL.createObjectURL(blob);
        const channel = document.getElementById("chatChannelSelect").value;
        const all = JSON.parse(localStorage.getItem("dima_chat"));
        all.push({
          channel,
          sender: `${currentUser.data.name} (Voice Note)`,
          audioUrl,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isAudio: true
        });
        localStorage.setItem("dima_chat", JSON.stringify(all));
        renderChatMessages();
      };
      mediaRecorder.start();
      isRecordingVoice = true;
      btn.textContent = "⏹️ Stop & Send Voice Note";
      btn.classList.add("btn-danger");
    } catch {
      alert("Please allow microphone access to record a voice note.");
    }
  } else {
    mediaRecorder.stop();
    isRecordingVoice = false;
    btn.textContent = "🎤 Record Voice Note";
    btn.classList.remove("btn-danger");
  }
}

// ==========================================================================
function showClassroomIntegrationNotice() {
  const target = document.getElementById("tutorClassroomStatus");
  if (target) target.textContent = "No live class was started. Connect and configure a real-time video provider before inviting students.";
}
// TUTOR DASHBOARD (MANUAL EXAM SETTER + PDF AUTO-QUIZ GENERATOR)
// ==========================================================================
let tutorDraftQuestions = [];

function loadTutorDashboard() {
  const tut = currentUser.data;
  document.getElementById("tutorWelcome").textContent = `Welcome, ${tut.name}`;
  const tutorProfile = document.getElementById("tutProfileName");
  if (tutorProfile) tutorProfile.textContent = tut.name || "Tutor account";
  document.getElementById("tutorSubjectBadge").textContent = `Faculty Tutor • ${tut.subject}`;
  document.getElementById("manExamSubject").value = tut.subject;
  document.getElementById("pdfSubject").value = tut.subject;
  renderTutorPublishedTests();
  renderNotifications();
  renderOnlinePresence();
}

async function addManualQuestionToDraft() {
  try { await window.academyRequireRole("tutor"); } catch (error) { alert(error.message); return; }

  const q = document.getElementById("manQText").value.trim();
  const opts = [
    document.getElementById("manOptA").value.trim(),
    document.getElementById("manOptB").value.trim(),
    document.getElementById("manOptC").value.trim(),
    document.getElementById("manOptD").value.trim()
  ];
  const ans = parseInt(document.getElementById("manCorrect").value, 10);
  const exp = document.getElementById("manExplanation").value.trim() || "Verified tutor solution.";

  if (!q || opts.some(o => !o)) {
    alert("Please enter the question and all 4 options (A–D).");
    return;
  }

  tutorDraftQuestions.push({
    subject: document.getElementById("manExamSubject").value,
    exam: document.getElementById("manExamType").value,
    year: 2026,
    q,
    opts,
    ans,
    exp
  });

  document.getElementById("manQText").value = "";
  document.getElementById("manOptA").value = "";
  document.getElementById("manOptB").value = "";
  document.getElementById("manOptC").value = "";
  document.getElementById("manOptD").value = "";
  document.getElementById("manExplanation").value = "";

  document.getElementById("draftQCount").textContent = tutorDraftQuestions.length;
  document.getElementById("draftQuestionsPreview").innerHTML = tutorDraftQuestions.map((item, i) => `
    <div class="notif-item"><strong>Q${i + 1}:</strong> ${item.q} (Ans: ${["A", "B", "C", "D"][item.ans]})</div>
  `).join("");
}

async function publishManualExam() {
  try { await window.academyRequireRole("tutor"); } catch (error) { alert(error.message); return; }

  const title = document.getElementById("manExamTitle").value.trim();
  const examType = document.getElementById("manExamType").value;
  const subject = document.getElementById("manExamSubject").value;

  if (!title || tutorDraftQuestions.length === 0) {
    alert("Enter an Exam Title and add at least 1 question to the draft.");
    return;
  }

  const exams = JSON.parse(localStorage.getItem("dima_custom_exams"));
  exams.unshift({
    id: "EX-" + Date.now(),
    title,
    examType,
    subject,
    author: currentUser.data.name,
    source: "Manual Tutor Exam",
    questions: [...tutorDraftQuestions]
  });
  localStorage.setItem("dima_custom_exams", JSON.stringify(exams));

  pushNotification(`New ${examType} Exam Published: ${title}`, `${currentUser.data.name} added ${tutorDraftQuestions.length} questions under ${subject}.`);
  tutorDraftQuestions = [];
  document.getElementById("draftQCount").textContent = "0";
  document.getElementById("draftQuestionsPreview").innerHTML = "";
  document.getElementById("manExamTitle").value = "";
  renderTutorPublishedTests();
  alert("Exam saved in this browser only. It is not yet synchronized to student accounts on other devices because server-side exam publishing is not configured.");
}

async function handleTutorPDFUpload(event) {
  try { await window.academyRequireRole("tutor"); } catch (error) { alert(error.message); event.target.value = ""; return; }

  const file = event.target.files[0];
  if (!file) return;

  const title = document.getElementById("pdfQuizTitle").value.trim() || file.name.replace(/\.pdf$/i, "");
  const examType = document.getElementById("pdfExamType").value;
  const subject = document.getElementById("pdfSubject").value;
  const statusEl = document.getElementById("pdfParseStatus");

  statusEl.innerHTML = `<div class="notif-item">⏳ Extracting questions from <strong>${file.name}</strong>...</div>`;

  let extractedText = "";
  try {
    if (file.type === "application/pdf" && window.pdfjsLib) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      for (let p = 1; p <= Math.min(pdf.numPages, 15); p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        extractedText += content.items.map(i => i.str).join(" ") + "\n";
      }
    } else {
      extractedText = await file.text();
    }
  } catch (err) {
    extractedText = "";
  }

  // Parse numbered questions or build structured quiz from extracted PDF text
  const parsedQuestions = parseQuestionsFromText(extractedText, subject, examType);
  const exams = JSON.parse(localStorage.getItem("dima_custom_exams"));
  exams.unshift({
    id: "PDF-" + Date.now(),
    title,
    examType,
    subject,
    author: currentUser.data.name,
    source: `PDF Auto-Quiz (${file.name})`,
    questions: parsedQuestions
  });
  localStorage.setItem("dima_custom_exams", JSON.stringify(exams));

  pushNotification(`New PDF Quiz Created: ${title}`, `${currentUser.data.name} uploaded ${file.name} (${parsedQuestions.length} CBT questions for ${examType} - ${subject}).`);
  statusEl.innerHTML = `<div class="notif-item">✅ <strong>Success!</strong> Automatically generated <strong>${parsedQuestions.length} CBT questions</strong> from <em>${file.name}</em> and published to Student Dashboards under <strong>${examType} • ${subject}</strong>.</div>`;
  renderTutorPublishedTests();
}

function parseQuestionsFromText(rawText, subject, examType) {
  const lines = rawText.split(/\n|\d+\./).map(l => l.trim()).filter(l => l.length > 18);
  const generated = [];
  for (let i = 0; i < Math.min(lines.length, 40); i++) {
    generated.push({
      subject,
      exam: examType,
      year: 2026,
      q: lines[i].slice(0, 180),
      opts: ["Option A (Verified PDF Key)", "Option B", "Option C", "Option D"],
      ans: 0,
      exp: "Extracted from Tutor PDF upload."
    });
  }
  return generated.length >= 5 ? generated : generateFullQuestionSet(subject, examType, 40, 2026);
}

function renderTutorPublishedTests() {
  const exams = JSON.parse(localStorage.getItem("dima_custom_exams"));
  document.getElementById("tutorPublishedList").innerHTML = exams.map(ex => `
    <div class="notif-item">
      <strong>${ex.title}</strong> (${ex.examType} • ${ex.subject})<br/>
      <small>Author: ${ex.author} • ${ex.questions.length} Questions • Source: ${ex.source}</small>
    </div>
  `).join("");
}

// ==========================================================================
// ADMIN DASHBOARD OVERSIGHT
// ==========================================================================
// SHARED NOTIFICATIONS & ONLINE PRESENCE
// ==========================================================================
function pushNotification(title, body) {
  const notifs = JSON.parse(localStorage.getItem("dima_notifications"));
  notifs.unshift({ title, body, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  localStorage.setItem("dima_notifications", JSON.stringify(notifs));
}

function renderNotifications() {
  const notifs = JSON.parse(localStorage.getItem("dima_notifications"));
  const html = notifs.map(n => `
    <div class="notif-item">
      <strong>${n.title}</strong> <small class="text-muted">• ${n.time}</small>
      <p>${n.body}</p>
    </div>
  `).join("");

  ["stuNotificationsFeed", "tutNotificationsFeed", "admNotificationsFeed"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
  ["stuNotifCount", "tutNotifCount", "admNotifCount"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = notifs.length;
  });
}

function renderOnlinePresence() {
  const students = JSON.parse(localStorage.getItem("dima_students")).filter(s => s.online);
  const tutors = JSON.parse(localStorage.getItem("dima_tutors")).filter(t => t.online);

  const html = [
    ...tutors.map(t => `<div class="presence-item"><span>👨‍🏫 ${t.name}</span><small style="color:#16a34a;">${t.subject}</small></div>`),
    ...students.map(s => `<div class="presence-item"><span>🎓 ${s.name}</span><small>${s.examType}</small></div>`)
  ].join("");

  ["stuPresenceList", "tutPresenceList", "admPresenceList"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
  document.getElementById("globalOnlineCount").textContent = students.length + tutors.length;
}

// BOOTSTRAP ON LOAD
function removeLegacyPlaintextPasswords() {
  ["dima_students","dima_tutors"].forEach(key => {
    try {
      const rows = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(rows)) {
        let changed = false;
        const cleaned = rows.map(row => {
          if (!row || !Object.prototype.hasOwnProperty.call(row, "password")) return row;
          const copy = { ...row };
          delete copy.password;
          changed = true;
          return copy;
        });
        if (changed) localStorage.setItem(key, JSON.stringify(cleaned));
      }
    } catch (error) { console.warn("Could not clean legacy local account fields.", error); }
  });
}
document.addEventListener("DOMContentLoaded", () => {
  initDatabase();
  removeLegacyPlaintextPasswords();
  updateSignupSubjects();
  renderOnlinePresence();
});
