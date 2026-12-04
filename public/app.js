(function () {
  "use strict";

  const QUICK_CHIPS = {
    mistake: [
      "Wrong sign / math on board",
      "Check the last step",
      "Typo in formula / code",
      "Board / slide not visible"
    ],
    doubt: [
      "Please repeat the last step",
      "Why did we use this formula?",
      "Can you show one example?"
    ]
  };

  function getClientId() {
    try {
      let id = localStorage.getItem("spot_client_id");
      if (!id) {
        id = Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem("spot_client_id", id);
      }
      return id;
    } catch (_) {
      return "c" + Math.random().toString(36).slice(2);
    }
  }

  function getSavedRoll() {
    try {
      return localStorage.getItem("spot_roll_no") || "";
    } catch (_) {
      return "";
    }
  }

  const state = {
    clientId: getClientId(),
    screen: "gate", // 'gate' | 'student-auth' | 'faculty-auth' | 'admin-auth' | 'student' | 'faculty' | 'admin'
    role: null,
    rollNo: getSavedRoll(),
    postType: "mistake",
    roomCode: "",
    defaultRoomCode: "",
    pausedMistakes: false,
    pausedDoubts: false,
    connectedCount: 0,
    students: [],
    blockedRolls: [],
    items: [],
    resources: [],
    review: null,
    quiz: null,
    quizAnswers: {},
    quizFile: null,
    selectedRating: 0,
    selectedReviewTags: new Set(),
    rectifiedAlertIds: new Set(),
    facultyToken: null,
    facultyName: "",
    adminToken: null,
    adminUser: null,
    adminData: null,
    adminTab: "classes",
    primaryUrl: "",
    soundOn: true,
    es: null
  };

  // Core Layout Elements
  const topbar = document.getElementById("topbar");
  const roomChip = document.getElementById("room-chip");
  const roomChipText = document.getElementById("room-chip-text");
  const identityPill = document.getElementById("identity-pill");
  const btnExitRole = document.getElementById("btn-exit-role");

  const roleGate = document.getElementById("role-gate");
  const chooseStudentBtn = document.getElementById("choose-student");
  const chooseFacultyBtn = document.getElementById("choose-faculty");
  const chooseAdminBtn = document.getElementById("choose-admin");

  const studentAuth = document.getElementById("student-auth");
  const studentBack = document.getElementById("student-back");
  const studentEnterForm = document.getElementById("student-enter-form");
  const studentRollInput = document.getElementById("student-roll-input");
  const studentRoomPillRow = document.getElementById("student-room-pill-row");
  const studentRoomLabel = document.getElementById("student-room-label");
  const btnEditStuRoom = document.getElementById("btn-edit-stu-room");
  const studentRoomField = document.getElementById("student-room-field");
  const studentRoomInput = document.getElementById("student-room-input");
  const studentAuthError = document.getElementById("student-auth-error");

  const facultyAuth = document.getElementById("faculty-auth");
  const facultyBack = document.getElementById("faculty-back");
  const facultyAuthForm = document.getElementById("faculty-auth-form");
  const facultyRoomInput = document.getElementById("faculty-room-input");
  const facultyPinInput = document.getElementById("faculty-pin-input");
  const facultyNameInput = document.getElementById("faculty-name-input");
  const facultyAuthError = document.getElementById("faculty-auth-error");

  const adminAuth = document.getElementById("admin-auth");
  const adminBack = document.getElementById("admin-back");
  const tabAdminLogin = document.getElementById("tab-admin-login");
  const tabAdminSignup = document.getElementById("tab-admin-signup");
  const adminLoginForm = document.getElementById("admin-login-form");
  const adminLoginUser = document.getElementById("admin-login-user");
  const adminLoginPass = document.getElementById("admin-login-pass");
  const adminLoginError = document.getElementById("admin-login-error");
  const adminSignupForm = document.getElementById("admin-signup-form");
  const adminSignupName = document.getElementById("admin-signup-name");
  const adminSignupUser = document.getElementById("admin-signup-user");
  const adminSignupPass = document.getElementById("admin-signup-pass");
  const adminSignupError = document.getElementById("admin-signup-error");

  const studentView = document.getElementById("student-view");
  const facultyView = document.getElementById("faculty-view");
  const adminView = document.getElementById("admin-view");

  // Student UI
  const stuComposePanel = document.getElementById("stu-compose-panel");
  const studentFeedWrap = document.getElementById("student-feed-wrap");
  const tabDoubtsCount = document.getElementById("tab-doubts-count");
  const stuDoubtsCount = document.getElementById("stu-doubts-count");
  const stuResourcesCount = document.getElementById("stu-resources-count");
  const studentResourcesList = document.getElementById("student-resources-list");
  const studentReviewCard = document.getElementById("student-review-card");
  const stuReviewDoneBadge = document.getElementById("stu-review-done-badge");
  const studentReviewForm = document.getElementById("student-review-form");
  const reviewComment = document.getElementById("review-comment");
  const btnSubmitReview = document.getElementById("btn-submit-review");
  const reviewError = document.getElementById("review-error");
  const studentAiAnswersCard = document.getElementById("student-ai-answers-card");
  const stuAiAnswersCount = document.getElementById("stu-ai-answers-count");
  const stuAiAnswersList = document.getElementById("stu-ai-answers-list");
  const studentQuizCard = document.getElementById("student-quiz-card");
  const stuQuizMeta = document.getElementById("stu-quiz-meta");
  const stuQuizTitle = document.getElementById("stu-quiz-title");
  const stuQuizBadge = document.getElementById("stu-quiz-badge");
  const stuQuizBody = document.getElementById("stu-quiz-body");
  const stuQuizError = document.getElementById("stu-quiz-error");
  const btnSubmitQuiz = document.getElementById("btn-submit-quiz");

  const btnTypeMistake = document.getElementById("btn-type-mistake");
  const btnTypeDoubt = document.getElementById("btn-type-doubt");
  const quickChipsEl = document.getElementById("quick-chips");
  const postForm = document.getElementById("post-form");
  const postInput = document.getElementById("post-input");
  const charCount = document.getElementById("char-count");
  const registeredRollNote = document.getElementById("registered-roll-note");
  const sendBtn = document.getElementById("send-btn");
  const postFeedback = document.getElementById("post-feedback");
  const privateReceipts = document.getElementById("private-receipts");
  const privateMistakesList = document.getElementById("private-mistakes-list");
  const studentFeed = document.getElementById("student-feed");

  // Faculty UI
  const btnFacStudents = document.getElementById("btn-fac-students");
  const facConnected = document.getElementById("fac-connected");
  const studentsModal = document.getElementById("students-modal");
  const studentsModalCount = document.getElementById("students-modal-count");
  const studentsClose = document.getElementById("students-close");
  const facStudentsList = document.getElementById("fac-students-list");
  const facAlertCount = document.getElementById("fac-alert-count");
  const btnCopyLink = document.getElementById("btn-copy-link");
  const btnSoundToggle = document.getElementById("btn-sound-toggle");
  const btnPauseMistakes = document.getElementById("btn-pause-mistakes");
  const btnPauseDoubts = document.getElementById("btn-pause-doubts");
  const btnClearResolved = document.getElementById("btn-clear-resolved");
  const btnReviewToggle = document.getElementById("btn-review-toggle");
  const btnNewRoom = document.getElementById("btn-new-room");
  const facReviewPanel = document.getElementById("fac-review-panel");
  const facReviewAvg = document.getElementById("fac-review-avg");
  const facReviewCount = document.getElementById("fac-review-count");
  const facReviewTags = document.getElementById("fac-review-tags");
  const facAiDoubtStatus = document.getElementById("fac-ai-doubt-status");
  const facReviewComments = document.getElementById("fac-review-comments");
  const urgentBanner = document.getElementById("urgent-banner");
  const urgentBannerTitle = document.getElementById("urgent-banner-title");
  const urgentBannerSub = document.getElementById("urgent-banner-sub");
  const btnQuickRectify = document.getElementById("btn-quick-rectify");

  const facMistakesPanel = document.getElementById("fac-mistakes-panel");
  const facDoubtsPanel = document.getElementById("fac-doubts-panel");
  const facSharePanel = document.getElementById("fac-share-panel");
  const facQuizPanel = document.getElementById("fac-quiz-panel");
  const tabMistakesCount = document.getElementById("tab-mistakes-count");
  const tabFacDoubtsCount = document.getElementById("tab-fac-doubts-count");
  const facMistakesBadge = document.getElementById("fac-mistakes-badge");
  const facDoubtsBadge = document.getElementById("fac-doubts-badge");
  const facResourcesBadge = document.getElementById("fac-resources-badge");
  const facMistakesList = document.getElementById("fac-mistakes-list");
  const facDoubtsList = document.getElementById("fac-doubts-list");
  const facResourcesList = document.getElementById("fac-resources-list");
  const blockedBar = document.getElementById("blocked-bar");
  const blockedChips = document.getElementById("blocked-chips");

  // Faculty Resource Sharing Form
  const resourceForm = document.getElementById("resource-form");
  const resTitle = document.getElementById("res-title");
  const resFile = document.getElementById("res-file");
  const resFileLabel = document.getElementById("res-file-label");
  const resText = document.getElementById("res-text");
  const resStatus = document.getElementById("res-status");
  const btnShareResource = document.getElementById("btn-share-resource");

  // Faculty AI Quiz Generator UI
  const facQuizBadge = document.getElementById("fac-quiz-badge");
  const quizGenForm = document.getElementById("quiz-gen-form");
  const quizDropzone = document.getElementById("quiz-dropzone");
  const quizPdfInput = document.getElementById("quiz-pdf-input");
  const quizPdfLabel = document.getElementById("quiz-pdf-label");
  const quizTitleInput = document.getElementById("quiz-title-input");
  const quizDifficulty = document.getElementById("quiz-difficulty");
  const quizCount = document.getElementById("quiz-count");
  const quizModel = document.getElementById("quiz-model");
  const quizTopicText = document.getElementById("quiz-topic-text");
  const quizGenStatus = document.getElementById("quiz-gen-status");
  const btnGenerateQuiz = document.getElementById("btn-generate-quiz");
  const facQuizWorkspace = document.getElementById("fac-quiz-workspace");
  const facQuizTitle = document.getElementById("fac-quiz-title");
  const facQuizMeta = document.getElementById("fac-quiz-meta");
  const btnLaunchQuiz = document.getElementById("btn-launch-quiz");
  const btnCloseQuiz = document.getElementById("btn-close-quiz");
  const facQuizPreview = document.getElementById("fac-quiz-preview");
  const facQuizResults = document.getElementById("fac-quiz-results");

  // Admin UI
  const admCountClasses = document.getElementById("adm-count-classes");
  const admCountFaculties = document.getElementById("adm-count-faculties");
  const admCountStudents = document.getElementById("adm-count-students");
  const admCountAdmins = document.getElementById("adm-count-admins");

  const admClassForm = document.getElementById("adm-class-form");
  const admClsName = document.getElementById("adm-cls-name");
  const admClsFaculty = document.getElementById("adm-cls-faculty");
  const admClsRoom = document.getElementById("adm-cls-room");
  const admClsPin = document.getElementById("adm-cls-pin");
  const admClassesList = document.getElementById("adm-classes-list");

  const admFacultyForm = document.getElementById("adm-faculty-form");
  const admFacName = document.getElementById("adm-fac-name");
  const admFacDept = document.getElementById("adm-fac-dept");
  const admFacCode = document.getElementById("adm-fac-code");
  const admFacultiesList = document.getElementById("adm-faculties-list");

  const admStudentForm = document.getElementById("adm-student-form");
  const admStuRoll = document.getElementById("adm-stu-roll");
  const admStuName = document.getElementById("adm-stu-name");
  const admStuRoom = document.getElementById("adm-stu-room");
  const admStudentsList = document.getElementById("adm-students-list");

  const admAssignForm = document.getElementById("adm-assign-form");
  const admNewName = document.getElementById("adm-new-name");
  const admNewUser = document.getElementById("adm-new-user");
  const admNewPass = document.getElementById("adm-new-pass");
  const admAdminsList = document.getElementById("adm-admins-list");

  // Toast & QR Modal
  const toastEl = document.getElementById("toast");
  const qrModal = document.getElementById("qr-modal");
  const qrClose = document.getElementById("qr-close");
  const qrContainer = document.getElementById("qr-container");
  const qrUrlText = document.getElementById("qr-url-text");
  const qrRoomCode = document.getElementById("qr-room-code");

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2800);
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function formatBytes(bytes) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function playAlertChime() {
    if (!state.soundOn || state.role !== "faculty") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [660, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.26);
      });
    } catch (_) {}
  }

  function showScreen(screen) {
    state.screen = screen;
    roleGate.classList.toggle("hidden", screen !== "gate");
    studentAuth.classList.toggle("hidden", screen !== "student-auth");
    facultyAuth.classList.toggle("hidden", screen !== "faculty-auth");
    adminAuth.classList.toggle("hidden", screen !== "admin-auth");

    const inWorkspace = screen === "student" || screen === "faculty" || screen === "admin";
    topbar.classList.toggle("hidden", !inWorkspace);
    studentView.classList.toggle("hidden", screen !== "student");
    facultyView.classList.toggle("hidden", screen !== "faculty");
    adminView.classList.toggle("hidden", screen !== "admin");
  }

  function renderQuickChips() {
    quickChipsEl.innerHTML = "";
    QUICK_CHIPS[state.postType].forEach((label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.textContent = label;
      btn.addEventListener("click", () => {
        postInput.value = label;
        charCount.textContent = `${postInput.value.length}/180`;
        postInput.focus();
      });
      quickChipsEl.appendChild(btn);
    });
  }

  function setPostType(type) {
    state.postType = type;
    btnTypeMistake.classList.toggle("active", type === "mistake");
    btnTypeDoubt.classList.toggle("active", type === "doubt");
    if (type === "mistake") {
      postInput.placeholder = "e.g. Step 3 on the board should be minus (-)";
      sendBtn.className = "btn btn-mistake";
      sendBtn.querySelector("span").textContent = "Send Privately";
    } else {
      postInput.placeholder = "Write your doubt briefly...";
      sendBtn.className = "btn btn-doubt";
      sendBtn.querySelector("span").textContent = "Post to Class";
    }
    renderQuickChips();
    syncStudentPauseState();
  }

  function syncStudentPauseState() {
    if (state.role !== "student") return;
    const isPaused = state.postType === "mistake" ? state.pausedMistakes : state.pausedDoubts;
    if (isPaused) {
      postInput.disabled = true;
      sendBtn.disabled = true;
      postFeedback.textContent = state.postType === "mistake"
        ? "Board mistake alerts are paused by faculty."
        : "Student doubts are paused by faculty.";
    } else {
      postInput.disabled = false;
      sendBtn.disabled = false;
      if (postFeedback.textContent.includes("paused by faculty")) {
        postFeedback.textContent = "";
      }
    }
  }

  function statusBadgeHtml(item) {
    if (item.status === "checking") {
      return `<span class="status-tag status-checking">Checking</span>`;
    }
    if (item.status === "resolved") {
      if (item.type === "mistake") {
        return `<span class="thanks-tag">Rectified · Thanks for spotting!</span>`;
      }
      return `<span class="status-tag status-resolved">Answered</span>`;
    }
    return "";
  }

  function sortItemsForFeed(items) {
    const rank = (it) => {
      if (it.status === "resolved") return 3;
      if (it.type === "mistake") return it.status === "checking" ? 1 : 0;
      return 2;
    };
    return [...items].sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (b.votes !== a.votes) return b.votes - a.votes;
      return b.createdAt - a.createdAt;
    });
  }

  function renderResourcesList(container, isFaculty) {
    if (state.resources.length === 0) {
      container.innerHTML = `<div class="empty-box">${isFaculty ? "Share notes, links, code, or files with your students." : "No notes or files shared by faculty yet."}</div>`;
      return;
    }

    container.innerHTML = state.resources.map((r) => `
      <article class="resource-card">
        <div class="item-top">
          <span class="resource-title">${esc(r.title)}</span>
          <span class="item-time">${formatTime(r.createdAt)}</span>
        </div>
        ${r.noteText ? `<div class="resource-note">${esc(r.noteText)}</div>` : ""}
        <div class="resource-actions">
          <span class="file-meta">${r.fileName ? `${esc(r.fileName)} (${formatBytes(r.fileSize)})` : "Text Note"}</span>
          <div class="fac-actions">
            ${r.noteText ? `<button type="button" class="btn btn-soft btn-sm" data-copy-note="${r.id}">Copy Text</button>` : ""}
            ${r.downloadUrl && String(r.downloadUrl).startsWith("/api/resources/") ? `<a class="btn btn-white btn-sm" href="${esc(r.downloadUrl)}" download="${esc(r.fileName || "file")}">Download</a>` : ""}
            ${isFaculty ? `<button type="button" class="btn btn-soft btn-sm" data-del-res="${r.id}">Remove</button>` : ""}
          </div>
        </div>
      </article>
    `).join("");

    container.querySelectorAll("[data-copy-note]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const resObj = state.resources.find((x) => x.id === btn.dataset.copyNote);
        if (!resObj) return;
        try {
          await navigator.clipboard.writeText(resObj.noteText);
          showToast("Note copied");
        } catch (_) {}
      });
    });

    if (isFaculty) {
      container.querySelectorAll("[data-del-res]").forEach((btn) => {
        btn.addEventListener("click", () => deleteResource(btn.dataset.delRes));
      });
    }
  }

  function renderStudentFeed() {
    const myMistakes = state.items
      .filter((it) => it.type === "mistake")
      .sort((a, b) => b.createdAt - a.createdAt);

    // Notify student once when faculty rectifies their alert
    myMistakes.forEach((m) => {
      if (m.status === "resolved" && !state.rectifiedAlertIds.has(m.id)) {
        state.rectifiedAlertIds.add(m.id);
        showToast("Rectified by faculty — Thanks for spotting!");
      }
    });

    if (myMistakes.length > 0) {
      privateReceipts.classList.remove("hidden");
      privateMistakesList.innerHTML = myMistakes.map((it) => `
        <article class="item-card mistake${it.status === "resolved" ? " resolved" : ""}">
          <div class="item-top">
            <div class="item-label">
              <span>Sent to Faculty</span>
              ${statusBadgeHtml(it)}
            </div>
            <span class="item-time">${formatTime(it.createdAt)}</span>
          </div>
          <div class="item-text">${esc(it.text)}</div>
        </article>
      `).join("");
    } else {
      privateReceipts.classList.add("hidden");
      privateMistakesList.innerHTML = "";
    }

    const doubts = sortItemsForFeed(state.items.filter((it) => it.type === "doubt"));
    const activeDoubtsCount = doubts.filter((d) => d.status !== "resolved").length;
    tabDoubtsCount.textContent = String(activeDoubtsCount + state.resources.length);
    stuDoubtsCount.textContent = String(activeDoubtsCount);
    stuResourcesCount.textContent = String(state.resources.length);

    if (doubts.length === 0) {
      studentFeed.innerHTML = `<div class="empty-box">No class doubts yet.</div>`;
    } else {
      studentFeed.innerHTML = doubts.map((it) => {
        const cls = `doubt${it.status === "resolved" ? " resolved" : ""}`;
        const voteLabel = it.votes === 1 ? "1 person" : `${it.votes} people`;
        return `
          <article class="item-card ${cls}">
            <div class="item-top">
              <div class="item-label">
                <span>Doubt</span>
                ${statusBadgeHtml(it)}
              </div>
              <span class="item-time">${formatTime(it.createdAt)}</span>
            </div>
            <div class="item-text">${esc(it.text)}</div>
            ${it.aiAnswer ? `
              <div class="ai-answer-box">
                <span class="ai-answer-label">Private AI Answer · Only you see this</span>
                <div class="ai-answer-text">${esc(it.aiAnswer.text)}</div>
              </div>
            ` : ""}
            <div class="item-foot">
              <span class="item-author">${esc(it.author)} · ${voteLabel}</span>
              ${it.status !== "resolved" ? `
                <button type="button" class="vote-btn ${it.voted ? "voted" : ""}" data-vote="${it.id}">
                  +1 Same (${it.votes})
                </button>
              ` : ""}
            </div>
          </article>
        `;
      }).join("");

      studentFeed.querySelectorAll("[data-vote]").forEach((btn) => {
        btn.addEventListener("click", () => toggleVote(btn.dataset.vote));
      });
    }

    renderResourcesList(studentResourcesList, false);
    renderStudentAiAnswers(doubts);
    renderStudentReview();
    renderStudentQuizCard();
  }

  function renderStudentAiAnswers(doubts) {
    const answeredMine = (doubts || []).filter((it) => it.aiAnswer && it.aiAnswer.text);
    if (answeredMine.length === 0) {
      studentAiAnswersCard.classList.add("hidden");
      stuAiAnswersList.innerHTML = "";
      return;
    }
    studentAiAnswersCard.classList.remove("hidden");
    stuAiAnswersCount.textContent = String(answeredMine.length);
    stuAiAnswersList.innerHTML = answeredMine.map((it) => `
      <article class="item-card doubt">
        <div class="item-top">
          <div class="item-label">
            <span>Your Unanswered Doubt</span>
          </div>
          <span class="item-time">${formatTime(it.createdAt)}</span>
        </div>
        <div class="item-text">${esc(it.text)}</div>
        <div class="ai-answer-box">
          <span class="ai-answer-label">Gemini AI Private Explanation</span>
          <div class="ai-answer-text">${esc(it.aiAnswer.text)}</div>
        </div>
      </article>
    `).join("");
  }

  function quizTypeLabel(t) {
    if (t === "multiple") return "Multiple Choice (Select all)";
    if (t === "truefalse") return "True / False";
    return "Single Correct";
  }

  function renderStudentQuizCard() {
    const qz = state.quiz;
    if (!qz || !qz.launched) {
      studentQuizCard.classList.add("hidden");
      return;
    }
    studentQuizCard.classList.remove("hidden");
    if (state.quizLastId !== qz.id) {
      state.quizLastId = qz.id;
      state.quizAnswers = {};
    }

    stuQuizMeta.textContent = `${String(qz.difficulty || "medium").toUpperCase()} · ${qz.questionCount} Questions`;
    stuQuizTitle.textContent = qz.title || "Class Quiz";

    const sub = qz.mySubmission;
    if (sub) {
      stuQuizBadge.innerHTML = `<span class="count-pill count-mint">Score: ${sub.score}/${sub.total}</span>`;
      btnSubmitQuiz.classList.add("hidden");
    } else {
      stuQuizBadge.innerHTML = `<span class="count-pill count-lav">Live Now</span>`;
      btnSubmitQuiz.classList.remove("hidden");
    }

    stuQuizBody.innerHTML = (qz.questions || []).map((q, qi) => {
      const picked = sub ? (sub.answers?.[q.id] || []) : (state.quizAnswers[q.id] || []);
      const correctSet = Array.isArray(q.correctIndices) ? q.correctIndices : [];
      const optsHtml = (q.options || []).map((opt, oi) => {
        const isPicked = picked.includes(oi);
        const isCorrect = correctSet.includes(oi);
        let cls = "";
        if (sub) {
          if (isCorrect) cls = "correct";
          else if (isPicked && !isCorrect) cls = "wrong";
        } else if (isPicked) {
          cls = "selected";
        }
        return `
          <button type="button" class="quiz-opt-btn ${cls}" data-quiz-q="${esc(q.id)}" data-quiz-opt="${oi}" data-quiz-type="${esc(q.type)}" ${sub ? "disabled" : ""}>
            <span>${q.type === "multiple" ? (isPicked ? "☑" : "☐") : (isPicked ? "●" : "○")}</span>
            <span>${esc(opt)}</span>
          </button>
        `;
      }).join("");

      return `
        <div class="quiz-q-card">
          <div class="quiz-q-head">
            <span class="muted">Question ${qi + 1}</span>
            <span class="quiz-type-badge">${quizTypeLabel(q.type)}</span>
          </div>
          <div class="quiz-q-prompt">${esc(q.prompt)}</div>
          <div class="quiz-opts-grid">${optsHtml}</div>
          ${sub && q.explanation ? `<div class="quiz-q-explain">${esc(q.explanation)}</div>` : ""}
        </div>
      `;
    }).join("");

    if (!sub) {
      stuQuizBody.querySelectorAll("[data-quiz-q]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qId = btn.dataset.quizQ;
          const optIdx = Number(btn.dataset.quizOpt);
          const qType = btn.dataset.quizType;
          const prev = Array.isArray(state.quizAnswers[qId]) ? [...state.quizAnswers[qId]] : [];
          if (qType === "multiple") {
            const idx = prev.indexOf(optIdx);
            if (idx >= 0) prev.splice(idx, 1);
            else prev.push(optIdx);
            state.quizAnswers[qId] = prev.sort((a, b) => a - b);
          } else {
            state.quizAnswers[qId] = [optIdx];
          }
          stuQuizError.classList.add("hidden");
          renderStudentQuizCard();
        });
      });
    }
  }

  function renderStudentReview() {
    const rev = state.review;
    if (!rev || !rev.open) {
      studentReviewCard.classList.add("hidden");
      return;
    }
    studentReviewCard.classList.remove("hidden");

    if (rev.myReview) {
      stuReviewDoneBadge.classList.remove("hidden");
      btnSubmitReview.textContent = "Update Rating";
      if (!state.selectedRating) {
        state.selectedRating = rev.myReview.rating;
        state.selectedReviewTags = new Set(rev.myReview.tags || []);
        reviewComment.value = rev.myReview.comment || "";
      }
    } else {
      stuReviewDoneBadge.classList.add("hidden");
      btnSubmitReview.textContent = "Submit Rating";
    }

    document.querySelectorAll("[data-star]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.star) === state.selectedRating);
    });
    document.querySelectorAll("[data-rtag]").forEach((btn) => {
      btn.classList.toggle("active", state.selectedReviewTags.has(btn.dataset.rtag));
    });
  }

  function renderFacultyItemCard(it) {
    const cls = `${it.type}${it.status === "resolved" ? " resolved" : ""}`;
    const resolveLabel = it.type === "mistake" ? "Rectified" : "Answered";
    const voteLabel = it.votes === 1 ? "1 student" : `${it.votes} students`;
    const roll = it.rollNo || it.author || "Unknown";

    return `
      <article class="item-card ${cls}">
        <div class="item-top">
          <div class="item-label">
            <span class="roll-pill">Roll ${esc(roll)}</span>
            <button type="button" class="remove-student-btn" data-block="${esc(roll)}" title="Instantly remove this student from the class">Remove</button>
            <span>${voteLabel}</span>
            ${statusBadgeHtml(it)}
          </div>
          <span class="item-time">${formatTime(it.createdAt)}</span>
        </div>
        <div class="item-text">${esc(it.text)}</div>
        ${it.aiAnswer ? `
          <div class="ai-answer-box">
            <span class="ai-answer-label">Sent privately to student by Gemini AI after class</span>
            <div class="ai-answer-text">${esc(it.aiAnswer.text)}</div>
          </div>
        ` : ""}
        ${it.status !== "resolved" ? `
          <div class="item-foot">
            <span></span>
            <div class="fac-actions">
              ${it.status === "active" ? `<button type="button" class="btn btn-soft btn-sm" data-status="${it.id}:checking">Checking</button>` : ""}
              <button type="button" class="btn btn-mint btn-sm" data-status="${it.id}:resolved">${resolveLabel}</button>
            </div>
          </div>
        ` : ""}
      </article>
    `;
  }

  function renderFacultyView() {
    facConnected.textContent = String(state.connectedCount);

    const activeMistakes = state.items
      .filter((it) => it.type === "mistake" && it.status !== "resolved")
      .sort((a, b) => b.votes - a.votes || b.createdAt - a.createdAt);
    const resolvedMistakes = state.items.filter((it) => it.type === "mistake" && it.status === "resolved");
    const allMistakes = [...activeMistakes, ...resolvedMistakes];

    const activeDoubts = state.items
      .filter((it) => it.type === "doubt" && it.status !== "resolved")
      .sort((a, b) => b.votes - a.votes || b.createdAt - a.createdAt);
    const resolvedDoubts = state.items.filter((it) => it.type === "doubt" && it.status === "resolved");
    const allDoubts = [...activeDoubts, ...resolvedDoubts];

    facAlertCount.textContent = String(activeMistakes.length);
    facMistakesBadge.textContent = String(activeMistakes.length);
    facDoubtsBadge.textContent = String(activeDoubts.length);
    facResourcesBadge.textContent = String(state.resources.length);
    tabMistakesCount.textContent = String(activeMistakes.length);
    tabFacDoubtsCount.textContent = String(activeDoubts.length);

    btnPauseMistakes.textContent = state.pausedMistakes ? "Resume" : "Pause";
    btnPauseMistakes.classList.toggle("active", state.pausedMistakes);
    btnPauseDoubts.textContent = state.pausedDoubts ? "Resume" : "Pause";
    btnPauseDoubts.classList.toggle("active", state.pausedDoubts);

    if (activeMistakes.length > 0) {
      const top = activeMistakes[0];
      urgentBanner.classList.remove("hidden");
      urgentBannerTitle.textContent = `${activeMistakes.length} private board alert${activeMistakes.length > 1 ? "s" : ""} · Roll ${top.rollNo || top.author}`;
      urgentBannerSub.textContent = top.text;
      btnQuickRectify.dataset.id = top.id;
    } else {
      urgentBanner.classList.add("hidden");
    }

    facMistakesList.innerHTML = allMistakes.length
      ? allMistakes.map(renderFacultyItemCard).join("")
      : `<div class="empty-box">No board mistakes flagged. All clear.</div>`;

    facDoubtsList.innerHTML = allDoubts.length
      ? allDoubts.map(renderFacultyItemCard).join("")
      : `<div class="empty-box">No student doubts yet.</div>`;

    renderResourcesList(facResourcesList, true);

    if (state.blockedRolls.length > 0) {
      blockedBar.classList.remove("hidden");
      blockedChips.innerHTML = state.blockedRolls.map((r) => `
        <button type="button" class="blocked-chip" data-unblock="${esc(r)}" title="Click to unblock">${esc(r)} ×</button>
      `).join("");
      blockedChips.querySelectorAll("[data-unblock]").forEach((btn) => {
        btn.addEventListener("click", () => unblockStudentRoll(btn.dataset.unblock));
      });
    } else {
      blockedBar.classList.add("hidden");
      blockedChips.innerHTML = "";
    }

    document.querySelectorAll("[data-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [id, status] = btn.dataset.status.split(":");
        updateItemStatus(id, status);
      });
    });

    document.querySelectorAll("[data-block]").forEach((btn) => {
      btn.addEventListener("click", () => blockStudentRoll(btn.dataset.block));
    });

    if (!studentsModal.classList.contains("hidden")) {
      renderStudentsModal();
    }

    renderFacultyReviewPanel();
    renderFacultyQuizPanel();
  }

  function renderFacultyQuizPanel() {
    const qz = state.quiz;
    if (!qz) {
      facQuizBadge.textContent = "Ready";
      facQuizWorkspace.classList.add("hidden");
      return;
    }
    facQuizWorkspace.classList.remove("hidden");
    facQuizBadge.textContent = qz.launched ? `Live · ${qz.totalSubmissions}/${qz.questions.length} Qs` : "Draft Preview";
    facQuizTitle.textContent = qz.title;
    facQuizMeta.textContent = `${String(qz.difficulty).toUpperCase()} · ${qz.questionCount} questions · ${qz.questionModel} · ${qz.generator} (${qz.sourceLabel})`;
    btnLaunchQuiz.textContent = qz.launched ? "Pause Quiz" : "Launch to Class";
    btnLaunchQuiz.classList.toggle("active", qz.launched);

    facQuizPreview.innerHTML = (qz.questions || []).map((q, qi) => {
      const correctSet = Array.isArray(q.correctIndices) ? q.correctIndices : [];
      const optsHtml = (q.options || []).map((opt, oi) => `
        <div class="quiz-opt-btn ${correctSet.includes(oi) ? "correct" : ""}">
          <span>${correctSet.includes(oi) ? "✓" : "•"}</span>
          <span>${esc(opt)}</span>
        </div>
      `).join("");

      return `
        <div class="quiz-q-card">
          <div class="quiz-q-head">
            <span class="muted">Q${qi + 1}</span>
            <span class="quiz-type-badge">${quizTypeLabel(q.type)}</span>
          </div>
          <div class="quiz-q-prompt">${esc(q.prompt)}</div>
          <div class="quiz-opts-grid">${optsHtml}</div>
          ${q.explanation ? `<div class="quiz-q-explain">${esc(q.explanation)}</div>` : ""}
        </div>
      `;
    }).join("");

    const results = qz.results || [];
    if (results.length > 0) {
      facQuizResults.classList.remove("hidden");
      facQuizResults.innerHTML = `
        <strong>Live Submissions (${qz.totalSubmissions}) · Avg Score: ${qz.avgScore}/${qz.questionCount}</strong>
        <div class="quiz-results-list">
          ${results.map((r) => `<span class="quiz-score-pill mono">${esc(r.rollNo)}: ${r.score}/${r.total}</span>`).join("")}
        </div>
      `;
    } else {
      facQuizResults.classList.add("hidden");
      facQuizResults.innerHTML = "";
    }
  }

  function renderFacultyReviewPanel() {
    const rev = state.review;
    const isOpen = Boolean(rev && rev.open);
    btnReviewToggle.textContent = isOpen ? "Close Review" : "End & Review";
    btnReviewToggle.classList.toggle("active", isOpen);

    if (!rev || (!isOpen && rev.totalReviews === 0)) {
      facReviewPanel.classList.add("hidden");
      return;
    }
    facReviewPanel.classList.remove("hidden");
    facReviewAvg.textContent = `${(rev.avgRating || 0).toFixed(1)} ★`;
    facReviewCount.textContent = `${rev.totalReviews} ${rev.totalReviews === 1 ? "rating" : "ratings"}`;

    const tagEntries = Object.entries(rev.tagCounts || {}).sort((a, b) => b[1] - a[1]);
    facReviewTags.innerHTML = tagEntries.length
      ? tagEntries.map(([tag, cnt]) => `<span class="review-summary-chip">${esc(tag)} (${cnt})</span>`).join("")
      : `<span class="muted">${isOpen ? "Waiting for student ratings..." : "No tags selected."}</span>`;

    if (rev.aiDoubtStatus && rev.aiDoubtStatus.message) {
      facAiDoubtStatus.textContent = rev.aiDoubtStatus.message;
      facAiDoubtStatus.classList.remove("hidden");
    } else {
      facAiDoubtStatus.textContent = "";
      facAiDoubtStatus.classList.add("hidden");
    }

    const comments = rev.comments || [];
    facReviewComments.innerHTML = comments.length
      ? comments.map((c) => `
          <div class="review-comment-item">
            <span>${esc(c.comment)}</span>
            <span class="count-pill count-butter">${c.rating} ★</span>
          </div>
        `).join("")
      : "";
  }

  function renderStudentsModal() {
    const list = state.students || [];
    studentsModalCount.textContent = String(list.length);
    if (list.length === 0) {
      facStudentsList.innerHTML = `<div class="empty-box">No students have joined this class yet.</div>`;
      return;
    }
    facStudentsList.innerHTML = list.map((s) => `
      <div class="student-roster-row">
        <div class="student-roster-left">
          <span class="online-dot ${s.online ? "live" : ""}" title="${s.online ? "Online now" : "Offline"}"></span>
          <div>
            <strong class="mono">${esc(s.rollNo)}</strong>
            <div class="muted">${esc(s.name)} · ${s.online ? "Online" : "Offline"}</div>
          </div>
        </div>
        <button type="button" class="remove-student-btn" data-roster-remove="${esc(s.rollNo)}">Remove</button>
      </div>
    `).join("");

    facStudentsList.querySelectorAll("[data-roster-remove]").forEach((btn) => {
      btn.addEventListener("click", () => blockStudentRoll(btn.dataset.rosterRemove));
    });
  }

  function renderAdminDashboard() {
    const d = state.adminData;
    if (!d) return;

    admCountClasses.textContent = String(d.classes.length);
    admCountFaculties.textContent = String(d.faculties.length);
    admCountStudents.textContent = String(d.students.length);
    admCountAdmins.textContent = String(d.admins.length);

    // Populate Faculty dropdown in Create Class
    admClsFaculty.innerHTML = `<option value="">-- Optional: Select Faculty --</option>` +
      d.faculties.map((f) => `<option value="${esc(f.id)}">${esc(f.name)} (${esc(f.department)} · Code ${esc(f.code)})</option>`).join("");

    // Populate Class dropdown in Add Student
    const classOpts = d.classes.map((c) => `<option value="${esc(c.roomCode)}">${esc(c.name)} (${esc(c.roomCode)})</option>`).join("");
    admStuRoom.innerHTML = classOpts || `<option value="${esc(state.defaultRoomCode || "")}">Default (${esc(state.defaultRoomCode || "----")})</option>`;

    // Classes list
    admClassesList.innerHTML = d.classes.length ? d.classes.map((c) => `
      <article class="admin-card-item">
        <div class="admin-card-top">
          <div>
            <strong>${esc(c.name)}</strong>
            <div class="admin-card-meta">
              <span>Room: <strong class="mono">${esc(c.roomCode)}</strong></span>
              <span>Faculty Code: <strong class="mono">${esc(c.facultyCode)}</strong></span>
              <span>Faculty: ${esc(c.facultyName)}</span>
            </div>
          </div>
          <div class="fac-actions">
            <button type="button" class="btn btn-soft btn-sm" data-adm-qr="${esc(c.roomCode)}">QR</button>
            <button type="button" class="btn btn-soft btn-sm" data-adm-del-cls="${esc(c.roomCode)}">Delete</button>
          </div>
        </div>
        <div class="admin-card-meta">
          <span>${c.connectedCount} online</span>
          <span>· ${c.studentCount} students listed</span>
          ${c.totalReviews ? `<span>· <strong>${Number(c.avgRating).toFixed(1)} ★</strong> (${c.totalReviews} reviews)</span>` : ""}
        </div>
      </article>
    `).join("") : `<div class="empty-box">No custom classes created yet. Use the form to create a class session.</div>`;

    // Faculties list
    admFacultiesList.innerHTML = d.faculties.length ? d.faculties.map((f) => `
      <article class="admin-card-item">
        <div class="admin-card-top">
          <div>
            <strong>${esc(f.name)}</strong>
            <div class="admin-card-meta">
              <span>Dept: ${esc(f.department)}</span>
              <span>Faculty Code: <strong class="mono">${esc(f.code)}</strong></span>
            </div>
          </div>
          <button type="button" class="btn btn-soft btn-sm" data-adm-del-fac="${f.id}">Remove</button>
        </div>
      </article>
    `).join("") : `<div class="empty-box">No faculty added yet.</div>`;

    // Students list
    admStudentsList.innerHTML = d.students.length ? d.students.map((s) => `
      <article class="admin-card-item">
        <div class="admin-card-top">
          <div>
            <strong class="mono">${esc(s.rollNo)}</strong> · ${esc(s.name)}
            <div class="admin-card-meta">
              <span>Class Room: <strong class="mono">${esc(s.roomCode)}</strong></span>
            </div>
          </div>
          <button type="button" class="btn btn-soft btn-sm" data-adm-del-stu="${s.id}">Remove</button>
        </div>
      </article>
    `).join("") : `<div class="empty-box">No students registered yet.</div>`;

    // Admins list
    admAdminsList.innerHTML = d.admins.map((a) => `
      <article class="admin-card-item">
        <div class="admin-card-top">
          <div>
            <strong>${esc(a.name)}</strong>
            <div class="admin-card-meta">
              <span>${esc(a.username)}</span>
              <span>· Added via ${esc(a.assignedBy)}</span>
            </div>
          </div>
          <span class="thanks-tag">Admin</span>
        </div>
      </article>
    `).join("");

    // Bind admin list actions
    admClassesList.querySelectorAll("[data-adm-qr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.roomCode = btn.dataset.admQr;
        openQrModal();
      });
    });

    admClassesList.querySelectorAll("[data-adm-del-cls]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await apiRequest(`/api/admin/classes/${encodeURIComponent(btn.dataset.admDelCls)}`, "DELETE");
        await loadAdminDashboard();
        showToast("Class removed");
      });
    });

    admFacultiesList.querySelectorAll("[data-adm-del-fac]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await apiRequest(`/api/admin/faculties/${encodeURIComponent(btn.dataset.admDelFac)}`, "DELETE");
        await loadAdminDashboard();
        showToast("Faculty removed");
      });
    });

    admStudentsList.querySelectorAll("[data-adm-del-stu]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await apiRequest(`/api/admin/students/${encodeURIComponent(btn.dataset.admDelStu)}`, "DELETE");
        await loadAdminDashboard();
        showToast("Student removed");
      });
    });
  }

  function renderWorkspace() {
    roomChipText.textContent = `Room ${state.roomCode || "----"}`;
    roomChip.classList.toggle("hidden", state.role === "admin");

    if (state.role === "student") {
      identityPill.classList.remove("hidden", "admin");
      identityPill.classList.add("student");
      identityPill.textContent = `Roll ${state.rollNo}`;
      registeredRollNote.innerHTML = `Roll <strong>${esc(state.rollNo)}</strong>`;

      syncStudentPauseState();
      renderStudentFeed();
    } else if (state.role === "faculty") {
      identityPill.classList.remove("hidden", "student", "admin");
      identityPill.textContent = state.facultyName ? `Faculty · ${state.facultyName}` : "Faculty";
      renderFacultyView();
    } else if (state.role === "admin") {
      identityPill.classList.remove("hidden", "student");
      identityPill.classList.add("admin");
      identityPill.textContent = state.adminUser ? state.adminUser.name : "Admin";
      renderAdminDashboard();
    }
  }

  function connectStream(roomCode) {
    if (state.es) state.es.close();
    state.roomCode = roomCode;
    let url = `/api/stream?room=${encodeURIComponent(roomCode)}&clientId=${encodeURIComponent(state.clientId)}`;
    if (state.role === "student" && state.rollNo) {
      url += `&rollNo=${encodeURIComponent(state.rollNo)}`;
    }
    if (state.role === "faculty" && state.facultyToken) {
      url += `&facultyToken=${encodeURIComponent(state.facultyToken)}`;
    }
    const es = new EventSource(url);
    state.es = es;

    es.addEventListener("snapshot", (e) => {
      const snap = JSON.parse(e.data);
      state.roomCode = snap.roomCode;
      if (snap.facultyName && !state.facultyName) state.facultyName = snap.facultyName;
      state.pausedMistakes = Boolean(snap.pausedMistakes);
      state.pausedDoubts = Boolean(snap.pausedDoubts);
      state.connectedCount = snap.connectedCount;
      state.students = snap.students || [];
      state.blockedRolls = snap.blockedRolls || [];
      state.items = snap.items || [];
      state.resources = snap.resources || [];
      state.review = snap.review || null;
      state.quiz = snap.quiz || null;
      renderWorkspace();
    });

    es.addEventListener("item_created", (e) => {
      const data = JSON.parse(e.data);
      if (data.snapshot) {
        state.roomCode = data.snapshot.roomCode;
        if (data.snapshot.facultyName && !state.facultyName) state.facultyName = data.snapshot.facultyName;
        state.pausedMistakes = Boolean(data.snapshot.pausedMistakes);
        state.pausedDoubts = Boolean(data.snapshot.pausedDoubts);
        state.connectedCount = data.snapshot.connectedCount;
        state.students = data.snapshot.students || [];
        state.blockedRolls = data.snapshot.blockedRolls || [];
        state.items = data.snapshot.items || [];
        state.resources = data.snapshot.resources || [];
        state.review = data.snapshot.review || null;
        state.quiz = data.snapshot.quiz || null;
      }
      if (data.item && data.item.type === "mistake") {
        playAlertChime();
      }
      renderWorkspace();
    });

    es.addEventListener("presence", (e) => {
      const data = JSON.parse(e.data);
      state.connectedCount = data.connectedCount;
      if (Array.isArray(data.students)) state.students = data.students;
      if (state.role === "faculty") {
        facConnected.textContent = String(state.connectedCount);
        if (!studentsModal.classList.contains("hidden")) renderStudentsModal();
      }
    });

    es.addEventListener("kicked", (e) => {
      const data = JSON.parse(e.data);
      if (state.es) {
        state.es.close();
        state.es = null;
      }
      state.role = null;
      state.items = [];
      state.resources = [];
      showScreen("student-auth");
      studentAuthError.textContent = data.reason || "You were removed from this session by the faculty.";
      studentAuthError.classList.remove("hidden");
    });
  }

  async function apiRequest(url, method, body) {
    const headers = { "Content-Type": "application/json" };
    if (state.facultyToken) headers["X-Faculty-Token"] = state.facultyToken;
    if (state.adminToken) headers["X-Admin-Token"] = state.adminToken;
    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (_) {
      throw new Error("Cannot reach Spot server. Run start-spot.bat or 'node server.js' and open http://localhost:3000.");
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      if (!data && (res.status === 404 || res.status === 405)) {
        throw new Error("Wrong server or outdated instance. Restart 'node server.js' and open http://localhost:3000.");
      }
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  }

  const apiPost = (url, body) => apiRequest(url, "POST", body);

  async function loadAdminDashboard() {
    state.adminData = await apiRequest("/api/admin/dashboard", "GET");
    renderAdminDashboard();
  }

  async function toggleVote(id) {
    try {
      await apiPost(`/api/items/${id}/upvote`, {
        roomCode: state.roomCode,
        clientId: state.clientId,
        rollNo: state.rollNo
      });
    } catch (err) {
      postFeedback.textContent = err.message;
    }
  }

  async function updateItemStatus(id, status) {
    try {
      await apiPost(`/api/items/${id}/status`, {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken,
        status
      });
      if (status === "resolved") showToast("Marked as rectified");
    } catch (err) {
      showToast(err.message);
    }
  }

  async function blockStudentRoll(rollNo) {
    try {
      await apiPost("/api/faculty/block-roll", {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken,
        rollNo
      });
      showToast(`Restricted Roll ${rollNo}`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function unblockStudentRoll(rollNo) {
    try {
      await apiPost("/api/faculty/unblock-roll", {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken,
        rollNo
      });
      showToast(`Unblocked Roll ${rollNo}`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function deleteResource(id) {
    try {
      await apiRequest(`/api/resources/${encodeURIComponent(state.roomCode)}/${encodeURIComponent(id)}`, "DELETE");
      showToast("Removed shared item");
    } catch (err) {
      showToast(err.message);
    }
  }

  async function facultyControl(action) {
    try {
      const res = await apiPost("/api/session/control", {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken,
        action
      });
      if (action === "new_room" && res.roomCode) {
        await refreshServerInfo(res.roomCode);
        connectStream(res.roomCode);
        showToast(`New room ${res.roomCode} ready`);
      } else if (action === "clear_resolved") {
        showToast("Cleared resolved items");
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function refreshServerInfo(roomOverride) {
    const code = roomOverride || state.roomCode || "";
    const qs = code ? `?room=${encodeURIComponent(code)}` : "";
    const res = await fetch(`/api/info${qs}`);
    if (!res.ok) throw new Error("Room not found");
    const info = await res.json();
    state.defaultRoomCode = info.defaultRoomCode || info.roomCode;
    state.primaryUrl = info.primaryUrl || `${location.origin}/?room=${info.roomCode}`;
    qrUrlText.textContent = state.primaryUrl;
    qrRoomCode.textContent = info.roomCode;
    return info;
  }

  // Mobile Tab Navigation
  document.querySelectorAll("[data-stu-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-stu-tab]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const showDoubts = btn.dataset.stuTab === "doubts";
      stuComposePanel.classList.toggle("mobile-hide", showDoubts);
      studentFeedWrap.classList.toggle("mobile-hide", !showDoubts);
    });
  });

  document.querySelectorAll("[data-fac-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-fac-tab]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.facTab;
      facMistakesPanel.classList.toggle("mobile-hide", target !== "mistakes");
      facDoubtsPanel.classList.toggle("mobile-hide", target !== "doubts");
      facSharePanel.classList.toggle("mobile-hide", target !== "share");
      facQuizPanel.classList.toggle("mobile-hide", target !== "quiz");
    });
  });

  // Admin Tab Navigation
  document.querySelectorAll("[data-adm-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-adm-tab]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const t = btn.dataset.admTab;
      ["classes", "faculties", "students", "admins"].forEach((p) => {
        document.getElementById(`adm-panel-${p}`).classList.toggle("hidden", p !== t);
      });
    });
  });

  // Gateway & Auth Events
  chooseStudentBtn.addEventListener("click", () => {
    studentAuthError.classList.add("hidden");
    studentRollInput.value = state.rollNo || "";
    const activeCode = state.roomCode || state.defaultRoomCode || "";
    studentRoomInput.value = activeCode;
    studentRoomLabel.textContent = activeCode ? `Room ${activeCode}` : "Enter room code";
    studentRoomPillRow.classList.toggle("hidden", !activeCode);
    studentRoomField.classList.toggle("hidden", Boolean(activeCode));
    showScreen("student-auth");
    studentRollInput.focus();
  });

  btnEditStuRoom.addEventListener("click", () => {
    studentRoomPillRow.classList.add("hidden");
    studentRoomField.classList.remove("hidden");
    studentRoomInput.focus();
  });

  chooseFacultyBtn.addEventListener("click", () => {
    facultyAuthError.classList.add("hidden");
    facultyPinInput.value = "";
    facultyRoomInput.value = state.roomCode || state.defaultRoomCode || "";
    showScreen("faculty-auth");
    facultyPinInput.focus();
  });

  chooseAdminBtn.addEventListener("click", () => {
    adminLoginError.classList.add("hidden");
    adminSignupError.classList.add("hidden");
    showScreen("admin-auth");
    adminLoginUser.focus();
  });

  studentBack.addEventListener("click", () => showScreen("gate"));
  facultyBack.addEventListener("click", () => showScreen("gate"));
  adminBack.addEventListener("click", () => showScreen("gate"));

  tabAdminLogin.addEventListener("click", () => {
    tabAdminLogin.classList.add("active");
    tabAdminSignup.classList.remove("active");
    adminLoginForm.classList.remove("hidden");
    adminSignupForm.classList.add("hidden");
  });

  tabAdminSignup.addEventListener("click", () => {
    tabAdminSignup.classList.add("active");
    tabAdminLogin.classList.remove("active");
    adminSignupForm.classList.remove("hidden");
    adminLoginForm.classList.add("hidden");
  });

  studentEnterForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    studentAuthError.classList.add("hidden");
    const rollNo = studentRollInput.value.trim().toUpperCase();
    const roomCode = (studentRoomInput.value || state.roomCode || state.defaultRoomCode).trim().toUpperCase();
    try {
      const res = await apiPost("/api/student/enter", { rollNo, roomCode });
      state.role = "student";
      state.facultyToken = null;
      state.adminToken = null;
      state.rollNo = res.rollNo;
      state.rectifiedAlertIds.clear();
      try { localStorage.setItem("spot_roll_no", res.rollNo); } catch (_) {}
      showScreen("student");
      connectStream(res.roomCode);
      await refreshServerInfo(res.roomCode);
      renderWorkspace();
    } catch (err) {
      studentAuthError.textContent = err.message;
      studentAuthError.classList.remove("hidden");
    }
  });

  facultyAuthForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    facultyAuthError.classList.add("hidden");
    const roomCode = facultyRoomInput.value.trim().toUpperCase();
    const pin = facultyPinInput.value.trim();
    const facultyName = facultyNameInput.value.trim();
    try {
      const res = await apiPost("/api/faculty/auth", { roomCode, pin, facultyName });
      state.role = "faculty";
      state.facultyToken = res.token;
      state.facultyName = res.facultyName || facultyName || "";
      state.adminToken = null;
      showScreen("faculty");
      connectStream(res.roomCode);
      await refreshServerInfo(res.roomCode);
      renderWorkspace();
    } catch (err) {
      facultyAuthError.textContent = err.message;
      facultyAuthError.classList.remove("hidden");
    }
  });

  adminLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    adminLoginError.classList.add("hidden");
    try {
      const res = await apiPost("/api/admin/login", {
        username: adminLoginUser.value.trim(),
        password: adminLoginPass.value
      });
      state.role = "admin";
      state.adminToken = res.token;
      state.adminUser = res.admin;
      state.facultyToken = null;
      showScreen("admin");
      await loadAdminDashboard();
      renderWorkspace();
    } catch (err) {
      adminLoginError.textContent = err.message;
      adminLoginError.classList.remove("hidden");
    }
  });

  adminSignupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    adminSignupError.classList.add("hidden");
    try {
      const res = await apiPost("/api/admin/signup", {
        name: adminSignupName.value.trim(),
        username: adminSignupUser.value.trim(),
        password: adminSignupPass.value
      });
      state.role = "admin";
      state.adminToken = res.token;
      state.adminUser = res.admin;
      state.facultyToken = null;
      showScreen("admin");
      await loadAdminDashboard();
      renderWorkspace();
      showToast("Admin account created");
    } catch (err) {
      adminSignupError.textContent = err.message;
      adminSignupError.classList.remove("hidden");
    }
  });

  btnExitRole.addEventListener("click", () => {
    if (state.es) {
      state.es.close();
      state.es = null;
    }
    state.role = null;
    state.facultyToken = null;
    state.facultyName = "";
    state.adminToken = null;
    state.adminUser = null;
    state.items = [];
    state.resources = [];
    state.review = null;
    state.quiz = null;
    state.quizAnswers = {};
    state.selectedRating = 0;
    state.selectedReviewTags.clear();
    state.students = [];
    state.blockedRolls = [];
    showScreen("gate");
  });

  // Student Review Events
  document.querySelectorAll("[data-star]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedRating = Number(btn.dataset.star);
      reviewError.classList.add("hidden");
      renderStudentReview();
    });
  });

  document.querySelectorAll("[data-rtag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tag = btn.dataset.rtag;
      if (state.selectedReviewTags.has(tag)) state.selectedReviewTags.delete(tag);
      else state.selectedReviewTags.add(tag);
      renderStudentReview();
    });
  });

  studentReviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    reviewError.classList.add("hidden");
    if (!state.selectedRating) {
      reviewError.textContent = "Please tap 1 to 5 stars first.";
      reviewError.classList.remove("hidden");
      return;
    }
    btnSubmitReview.disabled = true;
    try {
      await apiPost("/api/reviews", {
        roomCode: state.roomCode,
        rollNo: state.rollNo,
        rating: state.selectedRating,
        tags: Array.from(state.selectedReviewTags),
        comment: reviewComment.value.trim()
      });
      showToast("Thanks for rating today's class!");
    } catch (err) {
      reviewError.textContent = err.message;
      reviewError.classList.remove("hidden");
    } finally {
      btnSubmitReview.disabled = false;
    }
  });

  // Student Composer Events
  btnTypeMistake.addEventListener("click", () => setPostType("mistake"));
  btnTypeDoubt.addEventListener("click", () => setPostType("doubt"));

  postInput.addEventListener("input", () => {
    charCount.textContent = `${postInput.value.length}/180`;
  });

  postInput.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      postForm.requestSubmit();
    }
  });

  postForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = postInput.value.trim();
    if (!text) {
      postFeedback.textContent = "Please write a brief note or tap a quick-fill chip above.";
      return;
    }
    sendBtn.disabled = true;
    try {
      await apiPost("/api/items", {
        roomCode: state.roomCode,
        clientId: state.clientId,
        rollNo: state.rollNo,
        type: state.postType,
        text
      });
      postInput.value = "";
      charCount.textContent = "0/180";
      postFeedback.textContent = "";
      showToast(state.postType === "mistake" ? "Sent privately to faculty" : "Doubt posted to class");
    } catch (err) {
      postFeedback.textContent = err.message;
    } finally {
      sendBtn.disabled = false;
    }
  });

  // Faculty Resource Sharing (File, Text, Notes)
  resFile.addEventListener("change", () => {
    const f = resFile.files[0];
    resFileLabel.textContent = f ? `${f.name} (${formatBytes(f.size)})` : "Attach File (max 5MB)";
  });

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });
  }

  resourceForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    resStatus.textContent = "";
    const file = resFile.files[0];
    const title = resTitle.value.trim();
    const noteText = resText.value.trim();

    if (!title && !noteText && !file) {
      resStatus.textContent = "Add a title, note, or file.";
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      resStatus.textContent = "File must be 5 MB or smaller.";
      return;
    }

    btnShareResource.disabled = true;
    try {
      let dataBase64 = "";
      let fileName = "";
      if (file) {
        dataBase64 = await readFileAsBase64(file);
        fileName = file.name;
      }
      await apiPost("/api/resources", {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken,
        title,
        noteText,
        fileName,
        dataBase64
      });
      resTitle.value = "";
      resText.value = "";
      resFile.value = "";
      resFileLabel.textContent = "Attach File (max 5MB)";
      showToast("Shared with class");
    } catch (err) {
      resStatus.textContent = err.message;
    } finally {
      btnShareResource.disabled = false;
    }
  });

  // Faculty AI Quiz Generator Events
  function setQuizPdfFile(file) {
    if (!file) {
      state.quizFile = null;
      quizPdfLabel.textContent = "Drop lecture PDF here or click to browse (max 5MB)";
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      quizGenStatus.textContent = "Please choose a PDF file.";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      quizGenStatus.textContent = "PDF must be 5 MB or smaller.";
      return;
    }
    quizGenStatus.textContent = "";
    state.quizFile = file;
    quizPdfLabel.textContent = `${file.name} (${formatBytes(file.size)})`;
  }

  quizPdfInput.addEventListener("change", () => {
    setQuizPdfFile(quizPdfInput.files[0] || null);
  });

  quizDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    quizDropzone.classList.add("dragover");
  });

  quizDropzone.addEventListener("dragleave", () => {
    quizDropzone.classList.remove("dragover");
  });

  quizDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    quizDropzone.classList.remove("dragover");
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) setQuizPdfFile(dropped);
  });

  quizGenForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    quizGenStatus.textContent = "";
    const file = state.quizFile || quizPdfInput.files[0] || null;
    const topicText = quizTopicText.value.trim();

    if (!file && topicText.length < 3) {
      quizGenStatus.textContent = "Drop a PDF or enter a topic / notes first.";
      return;
    }

    btnGenerateQuiz.disabled = true;
    btnGenerateQuiz.textContent = "Analyzing...";
    try {
      let dataBase64 = "";
      let fileName = "";
      if (file) {
        dataBase64 = await readFileAsBase64(file);
        fileName = file.name;
      }
      const res = await apiPost("/api/quiz/generate", {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken,
        title: quizTitleInput.value.trim(),
        topicText,
        fileName,
        dataBase64,
        difficulty: quizDifficulty.value,
        count: Number(quizCount.value),
        questionModel: quizModel.value,
        autoLaunch: false
      });
      state.quiz = res.quiz;
      renderFacultyQuizPanel();
      showToast("Quiz ready — preview & click Launch to Class");
    } catch (err) {
      quizGenStatus.textContent = err.message;
    } finally {
      btnGenerateQuiz.disabled = false;
      btnGenerateQuiz.textContent = "Generate Quiz";
    }
  });

  btnLaunchQuiz.addEventListener("click", async () => {
    if (!state.quiz) return;
    btnLaunchQuiz.disabled = true;
    try {
      const nextLaunch = !state.quiz.launched;
      const res = await apiPost("/api/quiz/launch", {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken,
        launched: nextLaunch
      });
      state.quiz = res.quiz;
      renderFacultyQuizPanel();
      showToast(nextLaunch ? "Quiz is live for all students!" : "Quiz paused");
    } catch (err) {
      showToast(err.message);
    } finally {
      btnLaunchQuiz.disabled = false;
    }
  });

  btnCloseQuiz.addEventListener("click", async () => {
    try {
      await apiPost("/api/quiz/close", {
        roomCode: state.roomCode,
        facultyToken: state.facultyToken
      });
      state.quiz = null;
      renderFacultyQuizPanel();
      showToast("Quiz cleared");
    } catch (err) {
      showToast(err.message);
    }
  });

  btnSubmitQuiz.addEventListener("click", async () => {
    const qz = state.quiz;
    if (!qz) return;
    const unanswered = (qz.questions || []).filter((q) => !state.quizAnswers[q.id] || state.quizAnswers[q.id].length === 0);
    if (unanswered.length > 0) {
      stuQuizError.textContent = `Please answer all questions (${unanswered.length} remaining).`;
      stuQuizError.classList.remove("hidden");
      return;
    }
    btnSubmitQuiz.disabled = true;
    stuQuizError.classList.add("hidden");
    try {
      const res = await apiPost("/api/quiz/submit", {
        roomCode: state.roomCode,
        rollNo: state.rollNo,
        answers: state.quizAnswers
      });
      state.quiz = res.quiz;
      renderStudentQuizCard();
      showToast(`Quiz submitted! Score: ${res.quiz.mySubmission.score}/${res.quiz.mySubmission.total}`);
    } catch (err) {
      stuQuizError.textContent = err.message;
      stuQuizError.classList.remove("hidden");
    } finally {
      btnSubmitQuiz.disabled = false;
    }
  });

  // Faculty Controls
  btnSoundToggle.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    btnSoundToggle.textContent = state.soundOn ? "Chime On" : "Chime Off";
    btnSoundToggle.classList.toggle("active", state.soundOn);
    if (state.soundOn) playAlertChime();
  });

  async function openQrModal() {
    await refreshServerInfo(state.roomCode);
    qrContainer.innerHTML = window.SpotQR.generateQrSvg(state.primaryUrl, 210);
    qrModal.classList.remove("hidden");
  }

  roomChip.addEventListener("click", openQrModal);

  btnCopyLink.addEventListener("click", async () => {
    await refreshServerInfo(state.roomCode);
    try {
      await navigator.clipboard.writeText(state.primaryUrl);
      showToast("Join link copied");
    } catch (_) {
      showToast("Copy the link manually from the box above");
    }
  });

  btnPauseMistakes.addEventListener("click", () => facultyControl("toggle_pause_mistakes"));
  btnPauseDoubts.addEventListener("click", () => facultyControl("toggle_pause_doubts"));
  btnClearResolved.addEventListener("click", () => facultyControl("clear_resolved"));
  btnReviewToggle.addEventListener("click", () => {
    const isOpen = Boolean(state.review && state.review.open);
    facultyControl(isOpen ? "close_review" : "start_review");
  });
  btnNewRoom.addEventListener("click", () => facultyControl("new_room"));
  btnQuickRectify.addEventListener("click", () => {
    if (btnQuickRectify.dataset.id) {
      updateItemStatus(btnQuickRectify.dataset.id, "resolved");
    }
  });

  qrClose.addEventListener("click", () => qrModal.classList.add("hidden"));
  qrModal.addEventListener("click", (e) => {
    if (e.target === qrModal) qrModal.classList.add("hidden");
  });

  btnFacStudents.addEventListener("click", () => {
    renderStudentsModal();
    studentsModal.classList.remove("hidden");
  });
  studentsClose.addEventListener("click", () => studentsModal.classList.add("hidden"));
  studentsModal.addEventListener("click", (e) => {
    if (e.target === studentsModal) studentsModal.classList.add("hidden");
  });

  // Admin Dashboard Forms
  admClassForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/admin/classes", {
        name: admClsName.value.trim(),
        facultyId: admClsFaculty.value,
        roomCode: admClsRoom.value.trim(),
        facultyCode: admClsPin.value.trim()
      });
      admClsName.value = "";
      admClsRoom.value = "";
      admClsPin.value = "";
      state.adminData = res.dashboard;
      state.defaultRoomCode = res.classSession.roomCode;
      renderAdminDashboard();
      showToast(`Class ${res.classSession.roomCode} created`);
    } catch (err) {
      showToast(err.message);
    }
  });

  admFacultyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/admin/faculties", {
        name: admFacName.value.trim(),
        department: admFacDept.value.trim(),
        code: admFacCode.value.trim()
      });
      admFacName.value = "";
      admFacDept.value = "";
      admFacCode.value = "";
      state.adminData = res.dashboard;
      renderAdminDashboard();
      showToast(`Added faculty ${res.faculty.name}`);
    } catch (err) {
      showToast(err.message);
    }
  });

  admStudentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/admin/students", {
        rollNo: admStuRoll.value.trim(),
        name: admStuName.value.trim(),
        roomCode: admStuRoom.value
      });
      admStuRoll.value = "";
      admStuName.value = "";
      state.adminData = res.dashboard;
      renderAdminDashboard();
      showToast("Student added");
    } catch (err) {
      showToast(err.message);
    }
  });

  admAssignForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await apiPost("/api/admin/assign-admin", {
        name: admNewName.value.trim(),
        username: admNewUser.value.trim(),
        password: admNewPass.value
      });
      admNewName.value = "";
      admNewUser.value = "";
      admNewPass.value = "";
      state.adminData = res.dashboard;
      renderAdminDashboard();
      showToast("New admin assigned");
    } catch (err) {
      showToast(err.message);
    }
  });

  (async function init() {
    setPostType("mistake");
    showScreen("gate");
    try {
      const params = new URLSearchParams(location.search);
      const urlRoom = (params.get("room") || "").trim().toUpperCase();
      const info = await refreshServerInfo(urlRoom || undefined);
      state.roomCode = info.roomCode;
    } catch (_) {
      try {
        const fallback = await refreshServerInfo();
        state.roomCode = fallback.roomCode;
      } catch (_) {}
    }
  })();
})();
