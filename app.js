/* ==========================================================================
   Gemini Enterprise Awareness Workshop: Application Logic
   Pure vanilla JS, zero backend dependencies.
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.WORKSHOP_DATA;
  const STORAGE_KEYS = {
    checklists: "gemini_workshop_checklists_v1",
    promptBuilder: "gemini_workshop_prompt_builder_v1",
    theme: "gemini_workshop_theme_v1",
    visitedSections: "gemini_workshop_visited_v1"
  };

  const SECTION_CODES = {
    overview: "00",
    "module-1": "01",
    "module-2": "02",
    "module-3": "03",
    "module-4": "04",
    "module-5": "05",
    qa: "QA",
    resources: "✦"
  };

  const TIMER_RING_CIRCUMFERENCE = 2 * Math.PI * 15; // r=15 -> ~94.25

  // Detect mode strictly via URL query parameter (?mode=facilitator)
  const urlParams = new URLSearchParams(window.location.search);
  const IS_FACILITATOR = (urlParams.get("mode") || "").toLowerCase() === "facilitator";

  function sanitizeChecklists(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const clean = {};
    Object.keys(raw).forEach((k) => {
      clean[k] = Boolean(raw[k]);
    });
    return clean;
  }

  function sanitizePromptBuilder(raw) {
    const base = { role: "", context: "", task: "", format: "" };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
    return {
      role: typeof raw.role === "string" ? raw.role : "",
      context: typeof raw.context === "string" ? raw.context : "",
      task: typeof raw.task === "string" ? raw.task : "",
      format: typeof raw.format === "string" ? raw.format : ""
    };
  }

  function sanitizeTheme(raw) {
    return raw === "dark" ? "dark" : "light";
  }

  function sanitizeVisitedSections(raw) {
    if (!Array.isArray(raw)) return new Set();
    const validIds = new Set(DATA.sections.map((s) => s.id));
    return new Set(raw.filter((id) => typeof id === "string" && validIds.has(id)));
  }

  // Application State
  const state = {
    currentSectionId: "overview",
    visitedSections: sanitizeVisitedSections(loadStorage(STORAGE_KEYS.visitedSections, [])),
    warmupChoice: null,
    theme: sanitizeTheme(loadStorage(STORAGE_KEYS.theme, "light")),
    timerSeconds: 120,
    timerPresetSeconds: 120,
    timerEndAt: null,
    activePresetIndex: 0,
    timerRunning: false,
    timerInterval: null,
    quizSelections: {}, // { [scenarioId]: "green" | "amber" | "red" }
    quizRevealed: {},   // { [scenarioId]: true }
    checklists: sanitizeChecklists(loadStorage(STORAGE_KEYS.checklists, {})),
    promptBuilder: sanitizePromptBuilder(loadStorage(STORAGE_KEYS.promptBuilder, null))
  };

  // DOM Elements
  const els = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    sidebarNav: document.getElementById("sidebar-nav"),
    sidebarClose: document.getElementById("sidebar-close"),
    sidebarProgressValue: document.getElementById("sidebar-progress-value"),
    sidebarProgressFill: document.getElementById("sidebar-progress-fill"),
    themeToggle: document.getElementById("theme-toggle"),
    themeToggleIcon: document.getElementById("theme-toggle-icon"),
    themeToggleLabel: document.getElementById("theme-toggle-label"),
    menuToggle: document.getElementById("menu-toggle"),
    facilitatorBanner: document.getElementById("facilitator-banner"),
    topbarChapter: document.getElementById("topbar-chapter"),
    topbarTimeBadge: document.getElementById("topbar-time-badge"),
    topbarTitle: document.getElementById("topbar-title"),
    journeyProgress: document.getElementById("journey-progress"),
    timerWidget: document.getElementById("timer-widget"),
    timerPresets: document.getElementById("timer-presets"),
    timerRingProgress: document.getElementById("timer-ring-progress"),
    timerDisplay: document.getElementById("timer-display"),
    timerToggle: document.getElementById("timer-toggle"),
    timerReset: document.getElementById("timer-reset"),
    mainContent: document.getElementById("main-content"),
    footerActions: document.getElementById("footer-actions"),
    toast: document.getElementById("toast")
  };

  let toastTimeout = null;

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */
  function loadStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Ignore storage quota / privacy mode errors
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  function legacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function flashCopiedButton(btn) {
    if (!btn || btn.dataset.copyFlashing === "true") return;
    const original = btn.textContent;
    btn.dataset.copyFlashing = "true";
    btn.classList.add("btn-copied");
    btn.textContent = "✓ Copied";
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("btn-copied");
      delete btn.dataset.copyFlashing;
    }, 1500);
  }

  async function copyToClipboard(text, label, triggerBtn) {
    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function" && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }
    if (!copied) {
      copied = legacyCopy(text);
    }
    if (copied) {
      if (triggerBtn) flashCopiedButton(triggerBtn);
      showToast(label ? `Copied: ${label}` : "Copied to clipboard");
    } else {
      showToast("Unable to copy automatically. Please select and copy manually.");
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloaded ${filename}`);
  }

  function formatTime(totalSeconds) {
    const clamped = Math.max(0, totalSeconds);
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function playGentleChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (_) {
      // Ignore audio autoplay restrictions
    }
  }

  /* ------------------------------------------------------------------------
     Timer Engine (Wall-clock anchored to prevent background-tab drift)
     ------------------------------------------------------------------------ */
  function setTimerPreset(seconds, autoStart, presetIndex) {
    stopTimer();
    state.timerPresetSeconds = seconds;
    state.timerSeconds = seconds;
    if (typeof presetIndex === "number") {
      state.activePresetIndex = presetIndex;
    }
    updateTimerUI();
    highlightActivePreset();
    if (autoStart) {
      startTimer();
    }
  }

  function syncTimerTick() {
    if (!state.timerRunning || !state.timerEndAt) return;
    const remaining = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
    if (remaining !== state.timerSeconds) {
      state.timerSeconds = remaining;
      if (state.timerSeconds <= 0) {
        state.timerSeconds = 0;
        stopTimer();
        playGentleChime();
        showToast("Timer complete!");
        return;
      }
      updateTimerUI();
    }
  }

  function startTimer() {
    if (state.timerRunning) return;
    if (state.timerSeconds <= 0) {
      state.timerSeconds = state.timerPresetSeconds;
    }
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    state.timerRunning = true;
    state.timerEndAt = Date.now() + state.timerSeconds * 1000;
    updateTimerUI();
    state.timerInterval = setInterval(syncTimerTick, 250);
  }

  function stopTimer() {
    if (state.timerRunning && state.timerEndAt) {
      state.timerSeconds = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
    }
    state.timerRunning = false;
    state.timerEndAt = null;
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    updateTimerUI();
  }

  function toggleTimer() {
    if (state.timerRunning) {
      stopTimer();
    } else {
      startTimer();
    }
  }

  function resetTimer() {
    stopTimer();
    state.timerSeconds = state.timerPresetSeconds;
    updateTimerUI();
  }

  function updateTimerUI() {
    els.timerDisplay.textContent = formatTime(state.timerSeconds);
    els.timerToggle.textContent = state.timerRunning ? "Pause" : "Start";

    if (els.timerRingProgress) {
      const ratio = state.timerPresetSeconds > 0
        ? Math.max(0, Math.min(1, state.timerSeconds / state.timerPresetSeconds))
        : 0;
      const offset = TIMER_RING_CIRCUMFERENCE * (1 - ratio);
      els.timerRingProgress.style.strokeDasharray = `${TIMER_RING_CIRCUMFERENCE.toFixed(2)}`;
      els.timerRingProgress.style.strokeDashoffset = `${offset.toFixed(2)}`;
    }

    els.timerWidget.classList.remove("timer-warning", "timer-done");
    if (state.timerSeconds === 0) {
      els.timerWidget.classList.add("timer-done");
    } else if (state.timerSeconds <= 120 && state.timerPresetSeconds > 120) {
      els.timerWidget.classList.add("timer-warning");
    }
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    if (state.theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    if (els.themeToggleIcon) {
      els.themeToggleIcon.textContent = state.theme === "dark" ? "☀" : "☾";
    }
    if (els.themeToggleLabel) {
      els.themeToggleLabel.textContent = state.theme === "dark" ? "Light" : "Dark";
    }
    saveStorage(STORAGE_KEYS.theme, state.theme);
  }

  function renderTimerPresets(section) {
    els.timerPresets.innerHTML = section.timerPresets
      .map(
        (preset, idx) => `
        <button
          type="button"
          class="preset-pill ${idx === state.activePresetIndex ? "active" : ""}"
          aria-pressed="${idx === state.activePresetIndex ? "true" : "false"}"
          data-preset-seconds="${preset.seconds}"
          data-preset-index="${idx}"
        >${escapeHtml(preset.label)}</button>`
      )
      .join("");
  }

  function highlightActivePreset() {
    els.timerPresets.querySelectorAll(".preset-pill").forEach((btn) => {
      const idx = Number(btn.getAttribute("data-preset-index"));
      const active = idx === state.activePresetIndex;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  /* ------------------------------------------------------------------------
     Reusable UI Component Builders
     ------------------------------------------------------------------------ */
  function renderPromptBox(label, promptText) {
    return `
      <div class="prompt-box">
        <div class="prompt-box-header">
          <span class="prompt-label">✦ ${escapeHtml(label)}</span>
          <button type="button" class="btn btn-primary btn-sm" data-copy-text="${escapeHtml(promptText)}" data-copy-label="${escapeHtml(label)}">
            Copy Prompt
          </button>
        </div>
        <p class="prompt-text">${escapeHtml(promptText)}</p>
      </div>
    `;
  }

  function renderSandboxBox(fileKey, extraTableHtml) {
    const file = DATA.sandboxFiles[fileKey];
    return `
      <div class="sandbox-box">
        <div class="sandbox-header">
          <span class="sandbox-title">${escapeHtml(file.title)}</span>
          <div class="sandbox-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-copy-sandbox="${fileKey}">Copy Text</button>
            <button type="button" class="btn btn-primary btn-sm" data-download-sandbox="${fileKey}">Download ${file.filename.endsWith(".csv") ? ".csv" : ".txt"}</button>
          </div>
        </div>
        ${extraTableHtml || `<pre class="sandbox-pre">${escapeHtml(file.content)}</pre>`}
      </div>
    `;
  }

  function renderCsvTableHtml(csvText) {
    const lines = csvText.trim().split("\n");
    const headers = lines[0].split(",");
    const rows = lines.slice(1).map((line) => line.split(","));
    return `
      <div class="table-wrap" style="margin:0; border:none; border-radius:0;">
        <table>
          <thead>
            <tr>${headers.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (cols) => `
              <tr>
                ${cols
                  .map((col, idx) => {
                    const isNum = idx === 3 || idx === 4 || idx === 5;
                    return `<td class="${isNum ? "num" : ""}">${escapeHtml(col)}</td>`;
                  })
                  .join("")}
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderChecklistCard(title, checklistKey, items, subtitle, isFacilitatorOnly) {
    if (isFacilitatorOnly && !IS_FACILITATOR) return "";
    const doneCount = items.filter((item) => Boolean(state.checklists[item.id])).length;
    const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
    const allDone = doneCount === items.length && items.length > 0;
    const wrapperClass = isFacilitatorOnly ? "facilitator-card" : "card";
    return `
      <section class="${wrapperClass}" data-checklist-group="${checklistKey}">
        ${isFacilitatorOnly ? '<span class="facilitator-tag">Director Cue · Facilitator Only</span>' : ""}
        <div class="checklist-header">
          <div>
            <h2 style="margin-bottom:0.2rem;">${escapeHtml(title)}</h2>
            ${subtitle ? `<p style="margin:0; font-size:0.9rem;">${escapeHtml(subtitle)}</p>` : ""}
          </div>
          <span class="checklist-progress ${allDone ? "all-done" : ""}" data-progress-for="${checklistKey}">${doneCount} / ${items.length} completed</span>
        </div>
        <div class="checklist-bar" aria-hidden="true">
          <div class="checklist-bar-fill ${allDone ? "all-done" : ""}" data-bar-for="${checklistKey}" style="width: ${pct}%"></div>
        </div>
        <ul class="checklist">
          ${items
            .map((item) => {
              const checked = Boolean(state.checklists[item.id]);
              return `
                <li class="checklist-item ${checked ? "checked" : ""}">
                  <input type="checkbox" id="chk-${item.id}" data-check-id="${item.id}" data-check-group="${checklistKey}" ${checked ? "checked" : ""}>
                  <label class="checklist-text" for="chk-${item.id}" style="cursor:pointer; flex:1;">${escapeHtml(item.text)}</label>
                </li>
              `;
            })
            .join("")}
        </ul>
      </section>
    `;
  }

  function renderFacilitatorBlock(tagLabel, innerHtml) {
    if (!IS_FACILITATOR) return "";
    return `
      <section class="facilitator-card">
        <span class="facilitator-tag">Director Cue · ${escapeHtml(tagLabel)}</span>
        ${innerHtml}
      </section>
    `;
  }

  function renderSectionPager(currentId) {
    const idx = DATA.sections.findIndex((s) => s.id === currentId);
    const prev = idx > 0 ? DATA.sections[idx - 1] : null;
    const next = idx < DATA.sections.length - 1 ? DATA.sections[idx + 1] : null;
    return `
      <nav class="section-pager" aria-label="Section pagination">
        <div>
          ${
            prev
              ? `<button type="button" class="pager-card" data-nav-section="${prev.id}">
                  <span class="pager-eyebrow">← Previous · ${escapeHtml(prev.time)}</span>
                  <span class="pager-title">${escapeHtml(prev.navLabel)}</span>
                </button>`
              : ""
          }
        </div>
        <div class="pager-slot-next">
          ${
            next
              ? `<button type="button" class="pager-card pager-card-next" data-nav-section="${next.id}">
                  <span class="pager-eyebrow">Next · ${escapeHtml(next.time)} →</span>
                  <span class="pager-title">${escapeHtml(next.navLabel)}</span>
                </button>`
              : ""
          }
        </div>
      </nav>
    `;
  }

  /* ------------------------------------------------------------------------
     Section Renderers
     ------------------------------------------------------------------------ */
  function renderOverview() {
    const parseMins = (dur) => {
      const m = String(dur).match(/(\d+)/);
      return m ? Number(m[1]) : 0;
    };
    return `
      <section class="card card-hero card-hero-dark">
        <span class="hero-watermark" aria-hidden="true">✦</span>
        <div class="meta-pills">
          <span class="pill pill-accent">00:00 – 02:00 · 120 MIN</span>
          <span class="pill">BEGINNER LEVEL</span>
          <span class="pill">HYBRID · IN-PERSON + GOOGLE MEET</span>
        </div>
        <h2>Gemini Enterprise Awareness Workshop</h2>
        <p>Build practical confidence with Gemini Enterprise across Google Docs, Gmail, Drive, Sheets, and Slides. Over two interactive hours, you will practice real workplace workflows, review data governance rules, and build repeatable prompting habits (no technical background required).</p>
        <div class="hero-kpi-grid">
          <div class="hero-kpi">
            <div class="hero-kpi-value">120 min</div>
            <div class="hero-kpi-label">Total Runtime</div>
          </div>
          <div class="hero-kpi">
            <div class="hero-kpi-value">5 Modules</div>
            <div class="hero-kpi-label">+ 20m Live Q&amp;A</div>
          </div>
          <div class="hero-kpi">
            <div class="hero-kpi-value">20–30</div>
            <div class="hero-kpi-label">Business Learners</div>
          </div>
          <div class="hero-kpi">
            <div class="hero-kpi-value">4 Datasets</div>
            <div class="hero-kpi-label">Ready-to-Use Sandbox</div>
          </div>
        </div>
        <div class="hero-cta-row">
          <button type="button" class="btn btn-prism" data-nav-section="module-1">Start Module 1 →</button>
          <button type="button" class="btn btn-secondary" data-nav-section="resources">Open Sandbox &amp; Resources</button>
        </div>
      </section>

      <section class="card">
        <h2>Timed Flight Plan</h2>
        <p>Select any workshop leg below or use the navigation rail on the left to jump straight into its exercises, prompts, and sandbox data.</p>
        <div class="flight-plan">
          ${DATA.agenda
            .map((row) => {
              const mins = parseMins(row.duration);
              const barPct = row.isTotal ? 100 : Math.min(100, Math.round((mins / 30) * 100));
              if (row.isTotal) {
                return `
                  <div class="flight-row flight-row-total">
                    <span class="flight-time">${escapeHtml(row.time)}</span>
                    <div class="flight-main">
                      <div class="flight-title">${escapeHtml(row.module)}</div>
                      <div class="flight-format">${escapeHtml(row.format)}</div>
                    </div>
                    <div class="flight-dur-wrap">
                      <span class="flight-dur-label">${escapeHtml(row.duration)}</span>
                      <div class="flight-dur-track" aria-hidden="true"><div class="flight-dur-fill" style="width:100%"></div></div>
                    </div>
                    <span class="flight-arrow" aria-hidden="true">✦</span>
                  </div>
                `;
              }
              return `
                <button type="button" class="flight-row" data-nav-section="${row.sectionId}">
                  <span class="flight-time">${escapeHtml(row.time)}</span>
                  <div class="flight-main">
                    <div class="flight-title">${escapeHtml(row.module)}</div>
                    <div class="flight-format">${escapeHtml(row.format)}</div>
                  </div>
                  <div class="flight-dur-wrap">
                    <span class="flight-dur-label">${escapeHtml(row.duration)}</span>
                    <div class="flight-dur-track" aria-hidden="true"><div class="flight-dur-fill" style="width:${barPct}%"></div></div>
                  </div>
                  <span class="flight-arrow" aria-hidden="true">→</span>
                </button>
              `;
            })
            .join("")}
        </div>
      </section>

      ${renderChecklistCard(
        "Pre-Session Tech Check (T-02:00 – 00:00)",
        "preSessionTechCheck",
        DATA.checklists.preSessionTechCheck,
        "Take 60 seconds before we kick off to confirm your Gemini Enterprise access is ready for the hands-on modules.",
        false
      )}

      ${renderFacilitatorBlock(
        "Hybrid Facilitation Tips (In-Person + Google Meet)",
        `
        <h2>Hybrid Facilitation Tips</h2>
        <ul>
          ${DATA.hybridTips
            .map((tip) => `<li><strong>${escapeHtml(tip.title)}:</strong> ${escapeHtml(tip.text)}</li>`)
            .join("")}
        </ul>
      `
      )}

      ${renderSectionPager("overview")}
    `;
  }

  function renderModule1() {
    const pollItems = [
      { key: "A", text: "Catching up on & replying to long email threads" },
      { key: "B", text: "Writing reports, memos, or project briefs from scratch" },
      { key: "C", text: "Cleaning up meeting notes & extracting action items" },
      { key: "D", text: "Searching Drive for information across multiple documents" },
      { key: "E", text: "Formatting data or building slide decks from notes" }
    ];
    return `
      <section class="card card-hero">
        <span class="hero-watermark" aria-hidden="true">01</span>
        <div class="meta-pills">
          <span class="pill pill-accent">00:00 – 00:15 (15 min)</span>
          <span class="pill">Presentation + Live Demo + Warm-Up Poll</span>
          <span class="pill">No hands-on exercise</span>
        </div>
        <h2>Module 1: What Gemini Enterprise Can Do at Work</h2>
        <p><strong>Objective:</strong> Build a clear mental model of Gemini Enterprise, understand how it differs from consumer AI tools, and identify where it fits in daily Google Workspace workflows.</p>
      </section>

      <section class="card">
        <h2>Core Mental Model: "AI for Every Employee and Workflow"</h2>
        <p>Gemini Enterprise is not a separate AI silo. It is an assistant embedded directly inside your Google Workspace tools, bounded by your existing permissions.</p>
        <h3>How Gemini Enterprise Differs from Public / Consumer AI</h3>
        <ul>
          <li><strong>Lives inside the tools you already use:</strong> Docs, Gmail, Sheets, Slides, Drive, and Meet, with no constant copy-pasting between tabs.</li>
          <li><strong>Stays inside our corporate boundary:</strong> Your prompts and Workspace data are not used to train public AI models.</li>
          <li><strong>Respects your existing permissions:</strong> Gemini only accesses files you are already allowed to see.</li>
        </ul>
        <h3>Three Pillars Working Together</h3>
        <div class="bento-pillars">
          <div class="pillar-card">
            <div class="pillar-num">01</div>
            <div class="pillar-title">Workspace-Integrated Assistance</div>
            <p class="pillar-desc">Draft, summarize, and analyze right where you work (Gmail, Docs, Sheets, Slides).</p>
          </div>
          <div class="pillar-card">
            <div class="pillar-num">02</div>
            <div class="pillar-title">Enterprise Search &amp; Grounding</div>
            <p class="pillar-desc">Answers grounded in company Drive/Workspace data you already have permission to view.</p>
          </div>
          <div class="pillar-card">
            <div class="pillar-num">03</div>
            <div class="pillar-title">Custom AI Agents</div>
            <p class="pillar-desc">Task-specific assistants for repeatable team workflows (e.g., onboarding FAQs, policy lookups, standardized reporting).</p>
          </div>
        </div>
        <div class="callout">
          <strong>Reference Video:</strong> <a href="https://www.youtube.com/watch?v=G78GQTDF00Q" target="_blank" rel="noopener noreferrer">Gemini Enterprise: AI for Every Employee and Workflow (Google Cloud Events, YouTube)</a> (optional 2–3 min pre-work or follow-up).
        </div>
      </section>

      <section class="card">
        <h2>Interactive Warm-Up Poll (00:11 – 00:14)</h2>
        <p><strong>"What is the most time-consuming text or document task in your week?"</strong> Click your pick below to mark your vote before we share in Meet / the room.</p>
        <div class="poll-options" role="group" aria-label="Warm-Up Poll Options">
          ${pollItems
            .map(
              (item) => `
              <button type="button" class="poll-option ${state.warmupChoice === item.key ? "selected" : ""}" aria-pressed="${state.warmupChoice === item.key ? "true" : "false"}" data-warmup-choice="${item.key}">
                <span class="poll-letter">${item.key}</span>
                <span>${escapeHtml(item.text)}</span>
              </button>`
            )
            .join("")}
        </div>
      </section>

      ${renderChecklistCard(
        "Pre-Session Tech Check (T-02:00 – 00:00)",
        "preSessionTechCheck",
        DATA.checklists.preSessionTechCheck,
        "Verify you see the four-pointed star Ask Gemini (✦) icon in the top-right corner of Google Docs or Gmail.",
        false
      )}

      ${renderChecklistCard(
        "Hybrid Setup Checklist (Complete 10 Minutes Before Start)",
        "module1HybridSetup",
        DATA.checklists.module1HybridSetup,
        "Complete before participants arrive in the room and Google Meet.",
        true
      )}

      ${renderFacilitatorBlock(
        "Pre-Session Tech Check Troubleshooting",
        `
        <h2>Quick Troubleshooting (Handled by Remote Advocate in Chat)</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Symptom</th><th>Likely Cause</th><th>Fix</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>No Gemini star icon in Docs/Gmail</td>
                <td>Logged into personal Gmail instead of corporate Workspace account</td>
                <td>Click profile avatar (top-right) and switch to corporate account, then hard-refresh (<code>Cmd+Shift+R</code> / <code>Ctrl+Shift+R</code>).</td>
              </tr>
              <tr>
                <td>Icon still missing on corporate account</td>
                <td>License provisioning or browser extension conflict</td>
                <td>Open an Incognito/Guest Chrome window, sign into corporate Workspace, and check again; flag to IT/facilitator if unresolved (participant can pair up or follow the demo).</td>
              </tr>
            </tbody>
          </table>
        </div>
      `
      )}

      ${renderFacilitatorBlock(
        "Minute-by-Minute Facilitator Script (00:00 – 00:15)",
        `
        <h2>Minute-by-Minute Talking Points</h2>
        <div class="script-block">
          <span class="script-time">00:00 – 00:02 (2 min) | Slide 1: Welcome &amp; Why We Are Here</span>
          <p><strong>[DO]:</strong> Introduce yourself and the Remote Advocate monitoring Google Meet.</p>
          <p><strong>[SAY]:</strong> "Welcome everyone, both here in the room and joining us on Google Meet. Over the next two hours, we're going to build practical confidence using Gemini Enterprise in your everyday work. You don't need any technical background. By the end of this first 15-minute module, you'll have a clear mental model of what Gemini Enterprise is, how it differs from public AI tools, and where it fits into your daily Google Workspace routine."</p>
          <p><em>Optional video cue:</em> Reference or play a brief 60-second segment of <code>https://www.youtube.com/watch?v=G78GQTDF00Q</code> with Meet tab audio shared.</p>
        </div>
        <div class="script-block">
          <span class="script-time">00:02 – 00:05 (3 min) | Slide 2: Consumer AI vs. Gemini Enterprise</span>
          <p>Contrast tab-switching/copy-pasting into consumer AI against Gemini Enterprise's three differentiators: (1) lives inside Workspace tools, (2) stays inside corporate boundary / never trains public models, (3) respects existing permissions (deep-dive in Module 3).</p>
        </div>
        <div class="script-block">
          <span class="script-time">00:05 – 00:08 (3 min) | Slide 3: "AI for Every Employee and Workflow"</span>
          <p>Walk through the three pillars: Workspace-Integrated Assistance, Enterprise Search &amp; Grounding, and Custom AI Agents. Bridge into the live walkthrough.</p>
        </div>
        <div class="script-block">
          <span class="script-time">00:08 – 00:11 (3 min) | Exact 3-Minute Live Demo Script</span>
          <p><strong>Pre-Demo Check:</strong> Confirm Chrome zoom is <strong>125% or higher</strong> and you are on the <strong>Workshop Sandbox Folder</strong> in Google Drive.</p>
          <ol>
            <li><strong>Minute 1 (00:08 – 00:09), Grounding in Drive:</strong> Click Ask Gemini (✦) in Google Drive, run the Drive prompt below, and point out source citations/file chips and permission guardrails.</li>
            <li><strong>Minute 2 (00:09 – 00:10), Transition to Docs:</strong> Open the sample Project Brief Google Doc, click Ask Gemini (✦), and run the 3-bullet executive summary prompt.</li>
            <li><strong>Minute 3 (00:10 – 00:11), Insert &amp; Refine:</strong> Click <strong>Insert</strong> (or show Refine options like Shorten / More formal). Reinforce: <em>"I'm still the author and decision-maker. Gemini gives me a faster first draft."</em></li>
          </ol>
          ${renderPromptBox("Demo Prompt 1 (Google Drive)", "Summarize the key goals and timeline from the files in this Workshop Sandbox folder.")}
          ${renderPromptBox("Demo Prompt 2 (Google Docs)", "Create a 3-bullet executive summary of this document for a busy director.")}
        </div>
        <div class="script-block">
          <span class="script-time">00:11 – 00:14 (3 min) | Warm-Up Poll Delivery &amp; Debrief</span>
          <p><strong>Launch (20s):</strong> Remote Advocate launches Meet Poll A–E (or posts in chat). In-room votes in Meet or holds up 1–5 fingers (A=1 … E=5). <strong>Collect (40s):</strong> Combine top 2 percentages + room show of hands. <strong>Debrief (2 min):</strong> Ask 1 remote + 1 in-room volunteer (30s each) what makes their chosen task painful, then connect to Modules 2 and 4.</p>
        </div>
        <div class="script-block">
          <span class="script-time">00:14 – 00:15 (1 min) | Slide 5: Recap &amp; Bridge to Module 2</span>
          <p><strong>[SAY]:</strong> "Gemini Enterprise = Built-in Workspace Teammate (Permissions Intact). In Module 2, you'll get hands-on in Docs and Gmail to tackle those exact email and meeting-note tasks."</p>
        </div>
      `
      )}

      ${renderSectionPager("module-1")}
    `;
  }

  function renderModule2() {
    return `
      <section class="card card-hero">
        <span class="hero-watermark" aria-hidden="true">02</span>
        <div class="meta-pills">
          <span class="pill pill-accent">00:15 – 00:35 (20 min)</span>
          <span class="pill">5 min Presentation &amp; Demo</span>
          <span class="pill pill-green">15 min Hands-On Exercise</span>
        </div>
        <h2>Module 2: Writing &amp; Communicating Faster (Docs &amp; Gmail)</h2>
        <p><strong>Objective:</strong> Draft, summarize, and refine written communications directly inside Google Docs and Gmail.</p>
      </section>

      <section class="card">
        <h2>How to Invoke Gemini in Docs &amp; Gmail</h2>
        <ul>
          <li><strong>Google Docs (Side Panel, ✦ Ask Gemini, top-right):</strong> Best for summarizing an entire document, extracting action items, or asking questions about what's on the page.</li>
          <li><strong>Google Docs (Inline "Help me write", sparkle pencil icon):</strong> Best for drafting from scratch, turning rough bullets into a structured memo, or rewriting/changing tone in place.</li>
          <li><strong>Gmail (Thread Summarization, "Summarize this email" / ✦ side panel):</strong> Turns a 20-reply thread into key decisions and next steps in seconds.</li>
          <li><strong>Gmail ("Help me write", Compose toolbar):</strong> Drafts replies or stakeholder updates, with one-click <strong>Refine</strong> options (<em>Formalize</em>, <em>Elaborate</em>, <em>Shorten</em>).</li>
        </ul>
      </section>

      <section class="card">
        <h2>Hands-On Exercise (15 min | 00:20 – 00:35)</h2>
        <p><strong>Goal:</strong> Turn a messy 1-page meeting note into an executive summary, an action-item table, and a concise stakeholder follow-up email.</p>

        <h3>Step 0: Make Your Own Copy (2 min)</h3>
        <ol>
          <li>Open the shared <strong>Workshop Sandbox Doc</strong> (link in Meet chat / Workshop Hub), or copy the raw meeting notes below into a new Google Doc.</li>
          <li>Click <strong>File → Make a copy</strong>, rename it <code>[Your Name] - Module 2 Sandbox</code>, and save it to your Drive.</li>
        </ol>

        <h3>Task 1: Summarize &amp; Extract Actions in Google Docs (7 min)</h3>
        <ol>
          <li>In your copy of the Doc, click the <strong>Ask Gemini (✦)</strong> icon in the top-right corner to open the side panel.</li>
          <li>Ask Gemini to create a <strong>5-bullet executive summary</strong> of the meeting and an <strong>action-item table</strong> with three columns: <strong>Owner</strong>, <strong>Action</strong>, and <strong>Due Date</strong>.</li>
          <li>Review the output against the raw notes (check that dates and owners are accurate), then click <strong>Insert</strong> to place it at the top of your Doc.</li>
        </ol>
        ${renderPromptBox(
          "Task 1 Sample Prompt (Docs Side Panel)",
          "Based on these meeting notes, write a 5-bullet executive summary highlighting the key decisions, timeline changes, and open risks. Below that, create an action-item table with columns: Owner, Action, and Due Date."
        )}
        ${renderPromptBox(
          "Follow-Up Prompt (If Table Formatting Is Missing)",
          "Format the action items as a 3-column table (Owner, Action, Due Date) and write 'TBD' if a date is missing."
        )}

        <h3>Task 2: Draft &amp; Refine a Stakeholder Email in Gmail (6 min)</h3>
        <ol>
          <li>Open <strong>Gmail</strong> and click <strong>Compose</strong> <em>(fallback: scroll to the bottom of your Doc and use "Help me write")</em>.</li>
          <li>Click the <strong>Help me write (✦)</strong> icon in the compose toolbar.</li>
          <li>Prompt Gemini to draft a follow-up email to a senior stakeholder (e.g., your VP of Operations) summarizing the key decisions, risks, and next steps from the meeting.</li>
          <li>Click <strong>Insert</strong>, then refine the draft to make it <strong>more concise</strong> (either click <strong>Refine → Shorten</strong> in Gmail or use the refinement prompt below).</li>
        </ol>
        ${renderPromptBox(
          "Task 2 Sample Prompt (Gmail 'Help me write')",
          "Draft a follow-up email to Marcus (VP of Operations) summarizing the Q3 Onboarding Portal sync. Include the decision to split the Nov 18 pilot and Dec 2 legacy rollout, the SSO migration risk, the clean security test, and next steps."
        )}
        ${renderPromptBox(
          "Task 2 Refinement Prompt",
          "Make this email 50% shorter, using bullet points for scannability."
        )}
      </section>

      <section class="card">
        <h2>Sandbox Data: Raw Meeting Notes</h2>
        <p>Copy or download the raw meeting notes below if you need to create your own Google Doc copy directly.</p>
        ${renderSandboxBox("module2Notes")}
      </section>

      ${renderFacilitatorBlock(
        "Hybrid Cues, Live Demo & Timer Checkpoints",
        `
        <h2>Hybrid Facilitation Cues</h2>
        <ul>
          <li><strong>Screen Share &amp; Zoom:</strong> Share only the browser window at <strong>125%+ zoom</strong>.</li>
          <li><strong>Remote Advocate:</strong> Post the Workshop Sandbox Doc link in Meet chat at <code>00:20</code> and monitor chat/raised hands.</li>
          <li><strong>Check-In Signals:</strong> Use Meet 👍 reaction (remote) and raised hand (in-room).</li>
          <li><strong>Balanced Debrief:</strong> Explicitly take <strong>1 remote</strong> and <strong>1 in-room</strong> volunteer.</li>
        </ul>

        <h3>Part 1 Live Demo Script (00:17 – 00:20, 3 min)</h3>
        <ol>
          <li><strong>Docs (1.5 min):</strong> Open Ask Gemini (✦), run the demo prompt below, point out Insert/Copy buttons, then highlight a paragraph and click inline Help me write → Tone → Formal (or Shorten).</li>
          <li><strong>Gmail (1.5 min):</strong> Open a multi-reply thread, click <em>Summarize this email</em>, click Reply → Help me write (✦), run the Gmail demo prompt below, then click <em>Refine → Shorten</em>.</li>
        </ol>
        ${renderPromptBox("Live Demo Prompt (Docs)", "Summarize this document in 3 bullet points for a busy manager.")}
        ${renderPromptBox("Live Demo Prompt (Gmail)", "Draft a polite 3-sentence reply confirming we'll deliver the updated timeline by Friday.")}

        <h3>Hands-On Timer Checkpoints (00:20 – 00:35)</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>Checkpoint</th><th>Facilitator &amp; Remote Advocate Actions</th></tr></thead>
            <tbody>
              <tr><td><code>00:20</code></td><td>Kickoff &amp; Copy</td><td>Display 15-min countdown timer. Post Sandbox Doc link in Meet chat. Remind: <strong>File &gt; Make a copy</strong>.</td></tr>
              <tr><td><code>00:22</code></td><td>Copy Check</td><td>Ask for 👍 in Meet / hand raise in room once editable copy is open. Remote Advocate helps anyone stuck on view-only.</td></tr>
              <tr><td><code>00:27</code></td><td>Halfway Check-in</td><td>Announce: "7 minutes left! Give a 👍 / hand raise if you've done Task 1 and move to Task 2 (Gmail)."</td></tr>
              <tr><td><code>00:33</code></td><td>2-Minute Warning</td><td>Announce: "2 minutes left. Use Refine / Shorten to make your email concise."</td></tr>
              <tr><td><code>00:35</code></td><td>Stop &amp; Debrief</td><td>Ask 1 remote + 1 in-room: "What worked well, or what surprised you about the output?"</td></tr>
            </tbody>
          </table>
        </div>
        <p><strong>Troubleshooting Note:</strong> If a participant cannot see the ✦ Gemini icon, verify they are signed into their <strong>corporate Workspace account</strong> (not a personal <code>@gmail.com</code> profile) and refresh. If Gmail is restricted in their sandbox view, complete Task 2 in a new section at the bottom of their Google Doc copy.</p>
      `
      )}

      ${renderFacilitatorBlock(
        "Expected Model Outputs (Debrief Reference)",
        `
        <h2>Expected Output: Task 1 (Executive Summary &amp; Action Table)</h2>
        <ul>
          <li><strong>Phased Launch Approved:</strong> Nov 18 pilot for new/cloud-native accounts only; legacy accounts requiring SSO migration move to Dec 2 full rollout wave.</li>
          <li><strong>SSO Timeline Risk:</strong> Legacy SSO migration could slip by 1 week if identity team does not clear backlog by Oct 24.</li>
          <li><strong>Security Cleared:</strong> Penetration testing passed with zero critical findings; 2 low-severity UI items patched by Oct 21.</li>
          <li><strong>Legal &amp; Support Readiness:</strong> Privacy consent wording must be updated before launch; Support needs training materials and live sessions prior to Nov 10.</li>
          <li><strong>Communications Scope:</strong> No external press release for Nov 18 pilot; internal Customer Success updates only until Dec 2 newsletter.</li>
        </ul>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Owner</th><th>Action</th><th>Due Date</th></tr></thead>
            <tbody>
              <tr><td><strong>Sofia</strong></td><td>Update the executive dashboard in Sheets with the split Nov 18 / Dec 2 dates</td><td>Oct 16</td></tr>
              <tr><td><strong>David</strong></td><td>Send approved privacy consent redline text to Maya</td><td>Oct 17</td></tr>
              <tr><td><strong>Maya</strong></td><td>Submit approved consent text to frontend dev (ticket <code>#ONB-412</code>)</td><td>Oct 20</td></tr>
              <tr><td><strong>Maya</strong></td><td>Decide on Day 1 vs. Day 3 automated welcome email trigger</td><td>Oct 21</td></tr>
              <tr><td><strong>Liam</strong></td><td>Patch two low-severity UI items from penetration test</td><td>Oct 21</td></tr>
              <tr><td><strong>Sofia</strong></td><td>Verify Northstar UX agency deliverables against SOW and approve invoice ($14,500)</td><td>Oct 22</td></tr>
              <tr><td><strong>Priya</strong></td><td>Create quick-start guide and FAQ for Support agents</td><td>Before Nov 10</td></tr>
              <tr><td><strong>Ben</strong></td><td>Schedule two live Support training sessions (morning &amp; afternoon)</td><td>Before Nov 10</td></tr>
            </tbody>
          </table>
        </div>

        <h3>Expected Initial Draft: Task 2 (Before Refinement)</h3>
        <div class="script-block">
          <p><strong>Subject:</strong> Update: Q3 Customer Onboarding Portal Sync (Phased Rollout Decision)</p>
          <p>Hi Marcus, Here is a quick summary from today's Q3 Customer Onboarding Portal cross-functional sync:</p>
          <p>To protect our Nov 18 pilot timeline, the team agreed to split the rollout. New/cloud-native accounts (approx. 150 enterprise accounts) will launch on Nov 18 as planned, while legacy accounts will move to the Dec 2 wave due to ongoing SSO migration work. Note that if the identity team doesn't clear the SSO backlog by Oct 24, the legacy wave could slip by one week.</p>
          <p>On the positive side, our penetration test passed with zero critical findings, with two minor UI items scheduled for patching on Oct 21. Legal is also finalizing updated consent wording this week, and Support training is on track ahead of Nov 10. Sofia will update the executive dashboard with the revised dates by Thursday, Oct 16.</p>
          <p>Please let me know if you have any questions ahead of our next sync on Oct 21. Best regards, [Your Name]</p>
        </div>

        <h3>Expected Concise Output: Task 2 (Refined Email)</h3>
        <div class="script-block">
          <p><strong>Subject:</strong> Q3 Onboarding Portal Sync: Split Rollout &amp; Key Updates</p>
          <p>Hi Marcus, Quick update from today's onboarding portal sync:</p>
          <ul>
            <li><strong>Phased Launch:</strong> Nov 18 pilot will cover cloud-native accounts only; legacy accounts move to Dec 2.</li>
            <li><strong>Risk:</strong> Legacy SSO migration could slip 1 week if the backlog isn't cleared by Oct 24.</li>
            <li><strong>Security &amp; Ops:</strong> Pen test passed (0 criticals); Support training and Legal consent updates are on track for launch.</li>
            <li><strong>Next Step:</strong> Sofia will update the executive dashboard by Oct 16.</li>
          </ul>
          <p>Let me know if you need anything before our Oct 21 sync. Best, [Your Name]</p>
        </div>
      `
      )}

      ${renderSectionPager("module-2")}
    `;
  }

  function renderModule3QuizCards() {
    const scenarios = DATA.module3Scenarios;
    const total = scenarios.length;
    let correctCount = 0;
    let checkedCount = 0;

    const cardsHtml = scenarios
      .map((s) => {
        const selected = state.quizSelections[s.id];
        const revealed = IS_FACILITATOR || Boolean(state.quizRevealed[s.id]);
        if (state.quizRevealed[s.id]) {
          checkedCount += 1;
          if (selected === s.answer) correctCount += 1;
        }

        let feedbackHtml = "";
        if (revealed) {
          if (IS_FACILITATOR && !selected) {
            feedbackHtml = `
              <div class="quiz-feedback facilitator-key">
                <strong>Answer Key: ${escapeHtml(s.ratingLabel)}</strong>
                <p style="margin:0.35rem 0 0;">${escapeHtml(s.rationale)}</p>
              </div>
            `;
          } else {
            const isCorrect = selected === s.answer;
            const statusText = selected
              ? isCorrect
                ? `Correct! (${s.ratingLabel})`
                : `Not quite. Correct rating: ${s.ratingLabel}`
              : `Answer: ${s.ratingLabel}`;
            const cls = selected ? (isCorrect ? "correct" : "incorrect") : "facilitator-key";
            feedbackHtml = `
              <div class="quiz-feedback ${cls}">
                <strong>${escapeHtml(statusText)}</strong>
                <p style="margin:0.35rem 0 0;">${escapeHtml(s.rationale)}</p>
              </div>
            `;
          }
        }

        return `
          <div class="quiz-card" data-scenario-id="${s.id}">
            <div class="quiz-card-top">
              <span class="quiz-num">Scenario ${s.id}</span>
              <p class="quiz-prompt">${escapeHtml(s.text)}</p>
            </div>
            <div class="quiz-choices">
              <button type="button" class="triage-btn ${selected === "green" ? "selected" : ""}" aria-pressed="${selected === "green" ? "true" : "false"}" data-triage-scenario="${s.id}" data-choice="green">🟢 Green: Allowed</button>
              <button type="button" class="triage-btn ${selected === "amber" ? "selected" : ""}" aria-pressed="${selected === "amber" ? "true" : "false"}" data-triage-scenario="${s.id}" data-choice="amber">🟡 Amber: Allowed with Care</button>
              <button type="button" class="triage-btn ${selected === "red" ? "selected" : ""}" aria-pressed="${selected === "red" ? "true" : "false"}" data-triage-scenario="${s.id}" data-choice="red">🔴 Red: Do Not Entrust</button>
              ${
                !IS_FACILITATOR
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-check-scenario="${s.id}" style="margin-left:auto;">${revealed ? "Checked" : "Check Answer"}</button>`
                  : ""
              }
            </div>
            ${feedbackHtml}
          </div>
        `;
      })
      .join("");

    const dotsHtml = scenarios
      .map((s) => {
        const selected = state.quizSelections[s.id];
        const revealed = Boolean(state.quizRevealed[s.id]);
        let dotState = "";
        if (revealed && selected) {
          dotState = selected === s.answer ? "state-correct" : "state-incorrect";
        } else if (IS_FACILITATOR && !selected) {
          dotState = "state-key";
        } else if (selected) {
          dotState = "state-picked";
        }
        return `<span class="quiz-dot ${dotState}" title="Scenario ${s.id}">${s.id}</span>`;
      })
      .join("");

    const scoreText =
      checkedCount > 0
        ? `Score: ${correctCount} / ${total} correct (${checkedCount} checked)`
        : IS_FACILITATOR
        ? "Director View: All 6 answer keys & rationales shown"
        : `Select Green, Amber, or Red for each scenario, then check your answers.`;

    return `
      <div class="quiz-tracker">
        <span class="quiz-score">${escapeHtml(scoreText)}</span>
        <div class="quiz-dots" aria-label="Scenario progress">${dotsHtml}</div>
      </div>
      <div class="quiz-list">${cardsHtml}</div>
      <div class="quiz-toolbar">
        <span class="quiz-score">${escapeHtml(scoreText)}</span>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          ${!IS_FACILITATOR ? '<button type="button" class="btn btn-primary btn-sm" id="quiz-check-all">Check All Answers</button>' : ""}
          <button type="button" class="btn btn-ghost btn-sm" id="quiz-reset">Reset Quiz</button>
        </div>
      </div>
    `;
  }

  function renderModule3() {
    return `
      <section class="card card-hero">
        <span class="hero-watermark" aria-hidden="true">03</span>
        <div class="meta-pills">
          <span class="pill pill-accent">00:35 – 00:55 (20 min)</span>
          <span class="pill">10 min Presentation</span>
          <span class="pill pill-green">10 min Data Triage Challenge</span>
        </div>
        <h2>Module 3: Data Governance: What You Can &amp; Cannot Entrust</h2>
        <p><strong>Objective:</strong> Identify which data classifications are permitted, which require caution, and which are strictly prohibited when using Gemini Enterprise.</p>
      </section>

      <section class="card">
        <h2>Enterprise Privacy Baseline</h2>
        <ul>
          <li><strong>Stay inside the fence:</strong> Unlike public consumer AI tools, prompts entered in <strong>Gemini Enterprise</strong> and data pulled from <strong>Google Workspace</strong> stay within our organization's security and compliance boundary.</li>
          <li><strong>No public model training:</strong> Your prompts, files, and generated outputs are <strong>never</strong> used to train public AI models or shared with external users.</li>
          <li><strong>Permissions are respected:</strong> Gemini only accesses Drive files, Docs, and emails that <strong>you already have permission to view</strong>.</li>
          <li><strong>Human-in-the-Loop Rule:</strong> Never treat Gemini output as authoritative without verification, especially for figures, policy interpretations, legal/contractual wording, or external commitments. <strong>You own the final output.</strong></li>
        </ul>
      </section>

      <section class="card">
        <h2>Traffic-Light Data Rules</h2>
        <p>Map these tiers to your organization's official Data Classification Policy:</p>
        <div class="traffic-grid">
          <div class="traffic-card traffic-green">
            <div class="traffic-signal" aria-hidden="true">
              <span class="signal-lamp on-green"></span>
              <span class="signal-lamp"></span>
              <span class="signal-lamp"></span>
            </div>
            <h3>🟢 GREEN (Allowed)</h3>
            <p><strong>Covers:</strong> Public information (press releases, public websites, published reports), general drafting/brainstorming with no sensitive data, internal non-sensitive working documents and Workspace files you already have permission to access.</p>
            <p><strong>Action:</strong> Go ahead. Use Gemini freely to draft, summarize, or brainstorm.</p>
          </div>
          <div class="traffic-card traffic-amber">
            <div class="traffic-signal" aria-hidden="true">
              <span class="signal-lamp"></span>
              <span class="signal-lamp on-amber"></span>
              <span class="signal-lamp"></span>
            </div>
            <h3>🟡 AMBER (Allowed with Care)</h3>
            <p><strong>Covers:</strong> Internal business-sensitive data (e.g., project plans, internal delivery metrics, budget trade-offs, team roadmaps).</p>
            <p><strong>Action:</strong> Verify all facts/numbers for hallucinations, do not expose outputs to unauthorized colleagues, and double-check To/CC recipient lists before sending.</p>
          </div>
          <div class="traffic-card traffic-red">
            <div class="traffic-signal" aria-hidden="true">
              <span class="signal-lamp"></span>
              <span class="signal-lamp"></span>
              <span class="signal-lamp on-red"></span>
            </div>
            <h3>🔴 RED (Do Not Entrust)</h3>
            <p><strong>Covers:</strong> Export-controlled / ITAR / defense-regulated data; unannounced M&amp;A, legal disputes, or unpublished financial results; sensitive PII (HR records, salaries, medical/health data, national IDs); passwords, API keys, tokens, or secrets; any data barred by corporate AI or DLP policies.</p>
            <p><strong>Action:</strong> Stop. Do not paste, upload, or reference. Use approved secure workflows only.</p>
          </div>
        </div>
      </section>

      <section class="card" id="module3-quiz-section">
        <h2>Hands-On Exercise: Data Triage Challenge (10 min)</h2>
        <p>Classify each of the 6 workplace scenarios as <strong>Green</strong>, <strong>Amber</strong>, or <strong>Red</strong> for Gemini Enterprise.</p>
        <div id="module3-quiz-container">
          ${renderModule3QuizCards()}
        </div>
      </section>

      ${renderChecklistCard(
        'Quick-Reference Checklist: "Before You Prompt"',
        "module3BeforePrompt",
        DATA.checklists.module3BeforePrompt,
        "Run through these 3 checks before entering sensitive workplace information into any prompt.",
        false
      )}

      ${renderFacilitatorBlock(
        "Part 1 & Part 2 Pacing, Poll Setup & Debrief Script",
        `
        <h2>Part 1: Presentation Talking Points (10 min | 00:35 – 00:45)</h2>
        <ul>
          <li><strong>Enterprise Privacy Baseline (3 min):</strong> Key message: <em>Gemini Enterprise is not public consumer AI; your Workspace boundary stays intact.</em> Cover: prompts stay inside the corporate fence, no public model training, Drive/Workspace permissions are respected, and internal boundaries/legal/accuracy rules still apply.</li>
          <li><strong>Traffic-Light Data Rules (5 min):</strong> Walk through <strong>Green</strong> (Allowed), <strong>Amber</strong> (Allowed with Care), and <strong>Red</strong> (Do Not Entrust). Remind participants to map these tiers to your organization's official Data Classification Policy.</li>
          <li><strong>The Human-in-the-Loop Rule (2 min):</strong> Key message: <em>Gemini is an assistant, not an authority.</em> Never treat output as final truth (hallucinations); always verify figures, policy interpretations, legal/contractual wording, and external commitments. <strong>You own the output</strong>.</li>
        </ul>

        <h2>Part 2: Data Triage Challenge: Pacing &amp; Poll Setup (10 min | 00:45 – 00:55)</h2>
        <ul>
          <li><strong>Timing Breakdown:</strong> <code>0:00 – 1:00</code> (1 min) explain rules and confirm poll visibility; <code>1:00 – 7:00</code> (6 min) run 6 scenarios (~1 min each: read aloud, 20–30 sec vote, quick reveal); <code>7:00 – 10:00</code> (3 min) debrief edge cases (alternate 1 in-room + 1 remote).</li>
          <li><strong>Pre-Staging:</strong> Pre-create 6 draft polls in <strong>Activities → Polls</strong> with exact options: <code>🟢 Green: Allowed</code>, <code>🟡 Amber: Allowed with Care</code>, <code>🔴 Red: Do Not Entrust</code>. Keep "Show everyone the results" <strong>OFF</strong> while voting, then toggle ON after closing each poll.</li>
          <li><strong>Single Digital Poll &amp; Hybrid Cues:</strong> Have in-room participants join Meet on laptop/phone (mic muted, speaker off) or use a shared Slido QR/link. Do not rely on physical hand-raising as the primary vote. Keep shared screen at <strong>125%+ zoom</strong> and repeat in-room comments into the room mic.</li>
        </ul>

        <h3>Debrief Edge-Case Prompt (3 min)</h3>
        <p>Ask 1 in-room and 1 remote participant: <em>"Which scenario surprised you most, especially between Amber and Red?"</em></p>
        <p><strong>Key takeaway to reinforce:</strong> Notice that <strong>Scenario 3</strong> and <strong>Scenario 6</strong> would be <em>Red</em> in a public consumer AI tool, but are <strong>Amber</strong> in Gemini Enterprise because your data stays inside our Workspace boundary, provided <strong>you</strong> verify accuracy and audience permissions.</p>
      `
      )}

      ${renderSectionPager("module-3")}
    `;
  }

  function renderModule4() {
    return `
      <section class="card card-hero">
        <span class="hero-watermark" aria-hidden="true">04</span>
        <div class="meta-pills">
          <span class="pill pill-accent">00:55 – 01:25 (30 min)</span>
          <span class="pill">8 min Presentation &amp; Demo</span>
          <span class="pill pill-green">22 min Hands-On (7m Drive · 8m Sheets · 7m Slides)</span>
        </div>
        <h2>Module 4: Organizing, Analyzing &amp; Presenting (Drive, Sheets &amp; Slides)</h2>
        <p><strong>Objective:</strong> Synthesize information across Google Drive, structure and analyze operational data in Google Sheets without complex formulas or pivot tables, and turn insights into an executive-ready deck in Google Slides.</p>
      </section>

      <div class="pipeline-strip" role="navigation" aria-label="Module 4 three-stage workflow">
        <button type="button" class="pipeline-step" data-scroll-target="m4-part-a">
          <span class="pipeline-badge">A</span>
          <div class="pipeline-copy">
            <div class="pipeline-title">Google Drive</div>
            <div class="pipeline-sub">Compare &amp; Spot Risks · 7m</div>
          </div>
        </button>
        <button type="button" class="pipeline-step" data-scroll-target="m4-part-b">
          <span class="pipeline-badge">B</span>
          <div class="pipeline-copy">
            <div class="pipeline-title">Google Sheets</div>
            <div class="pipeline-sub">Summarize &amp; Takeaways · 8m</div>
          </div>
        </button>
        <button type="button" class="pipeline-step" data-scroll-target="m4-part-c">
          <span class="pipeline-badge">C</span>
          <div class="pipeline-copy">
            <div class="pipeline-title">Google Slides</div>
            <div class="pipeline-sub">3-Slide Outline &amp; Notes · 7m</div>
          </div>
        </button>
      </div>

      ${renderChecklistCard(
        "Module 4 Pre-Session Checklist",
        "module4PreSession",
        DATA.checklists.module4PreSession,
        "Verify the Workshop Sandbox Folder and hybrid readiness before launching the 22-minute hands-on sequence.",
        true
      )}

      <section class="card" id="m4-part-a">
        <div class="subblock-header">
          <h2 style="margin:0;">Part A: Google Drive: Compare &amp; Spot Risks (7 min)</h2>
          ${IS_FACILITATOR ? '<button type="button" class="btn btn-secondary btn-sm" data-start-subtimer="420" data-preset-index="0">⏱ Start 7m Drive Timer</button>' : ""}
        </div>
        <p><strong>Goal:</strong> Use Gemini in Drive to compare two project documents and extract key differences and risks.</p>
        <ol>
          <li>Open the <strong>Workshop Sandbox Folder</strong> in Google Drive.</li>
          <li>Click the <strong>Gemini icon (✦)</strong> in the top-right corner to open the side panel.</li>
          <li>Type <code>@</code> and select both <code>Doc A - Q3 Onboarding Portal Rollout - Initial Plan</code> and <code>Doc B - Q3 Onboarding Portal Rollout - Updated Vendor &amp; Risk Review</code> (or select both files and click <em>Summarize / Ask Gemini</em>).</li>
          <li>Paste or adapt one of the prompts below.</li>
          <li><strong>Save or copy</strong> the resulting summary, as you will use it in Part C (Slides).</li>
        </ol>
        ${renderPromptBox(
          "Part A Prompt (Beginner)",
          "Compare @Doc A - Q3 Onboarding Portal Rollout - Initial Plan and @Doc B - Q3 Onboarding Portal Rollout - Updated Vendor & Risk Review. List the 5 biggest differences in timeline, scope, budget, and risks."
        )}
        ${renderPromptBox(
          "Part A Prompt (Action-Oriented)",
          "Act as a project manager. Compare @Doc A and @Doc B and create a short executive brief with two sections: (1) What Changed, and (2) Top Risks Requiring Leadership Decision."
        )}
      </section>

      <section class="card" id="m4-part-b">
        <div class="subblock-header">
          <h2 style="margin:0;">Part B: Google Sheets: Summarize &amp; Surface Takeaways (8 min)</h2>
          ${IS_FACILITATOR ? '<button type="button" class="btn btn-secondary btn-sm" data-start-subtimer="480" data-preset-index="1">⏱ Start 8m Sheets Timer</button>' : ""}
        </div>
        <p><strong>Goal:</strong> Turn raw tracking rows into a category summary and identify the top 3 takeaways.</p>
        <ol>
          <li>In the Sandbox Folder, open <code>Q3 Onboarding Rollout - Budget &amp; Readiness Tracker</code> (or import the CSV below into Google Sheets).</li>
          <li>Click <strong>File &gt; Make a copy</strong> and save it to your own <strong>My Drive</strong> so you can edit freely.</li>
          <li>Click the <strong>Gemini icon (✦)</strong> in the top-right corner of your copied Sheet.</li>
          <li>Ask Gemini to build a summary table (or formulas) by <code>Category</code> and highlight the top 3 takeaways.</li>
          <li><strong>Bonus (if you finish early):</strong> Ask Gemini to write a <code>SUMIF</code> formula you can paste into a cell, or ask which <code>Region</code> has the most delayed/deferred items.</li>
        </ol>
        ${renderPromptBox(
          "Part B Prompt (Summary Table + Insights)",
          "Create a summary table showing Total Planned Budget, Total Actual Spend, and Average Completion % for each Category. Then list the top 3 takeaways or budget risks."
        )}
        ${renderPromptBox(
          "Part B Prompt (Formula Helper)",
          'Write a Google Sheets formula to calculate Total Actual Spend for the "Security & IT Integration" category, and explain how the formula works in plain English.'
        )}
      </section>

      <section class="card" id="m4-part-c">
        <div class="subblock-header">
          <h2 style="margin:0;">Part C: Google Slides: 3-Slide Outline &amp; Speaker Notes (7 min)</h2>
          ${IS_FACILITATOR ? '<button type="button" class="btn btn-secondary btn-sm" data-start-subtimer="420" data-preset-index="2">⏱ Start 7m Slides Timer</button>' : ""}
        </div>
        <p><strong>Goal:</strong> Turn your Drive findings into a 3-slide executive outline and draft speaker notes for Slide 2.</p>
        <ol>
          <li>Open a new blank presentation at <strong>slides.new</strong> (or <strong>New &gt; Google Slides</strong> in your My Drive).</li>
          <li>Click the <strong>Gemini icon (✦)</strong> in the top-right corner.</li>
          <li>Ask Gemini to create a 3-slide outline (<strong>Slide 1: Title</strong>, <strong>Slide 2: Key Findings &amp; Risks</strong>, <strong>Slide 3: Next Steps</strong>) using your Drive comparison brief (either <code>@mention</code> Doc A &amp; Doc B or paste your summary from Part A).</li>
          <li>Create the 3 slides using the generated outline (keep bullet points short, max 3–4 bullets per slide).</li>
          <li>On <strong>Slide 2</strong>, ask Gemini in the side panel to draft <strong>60-second speaker notes</strong> you could read in a leadership update.</li>
        </ol>
        ${renderPromptBox(
          "Part C Prompt (3-Slide Outline)",
          "Based on this project update [paste your Drive brief or @Doc B], create a 3-slide executive update outline: Slide 1 (Title & Status), Slide 2 (Key Findings & Risks), Slide 3 (Decisions & Next Steps). Keep each slide to 3–4 concise bullets."
        )}
        ${renderPromptBox(
          "Part C Prompt (Slide 2 Speaker Notes)",
          "Write concise, natural-sounding 60-second speaker notes for Slide 2 (Key Findings & Risks) aimed at senior leaders. Highlight the budget overrun and security blocker clearly."
        )}
      </section>

      <section class="card">
        <h2>Ready-to-Use Sandbox Data (Doc A, Doc B &amp; Sheets CSV)</h2>
        <p>Copy or download the exact sandbox documents and the 18-row CSV dataset for Google Sheets.</p>
        ${renderSandboxBox("module4DocA")}
        ${renderSandboxBox("module4DocB")}
        ${renderSandboxBox("module4Csv", renderCsvTableHtml(DATA.sandboxFiles.module4Csv.content))}
      </section>

      ${renderFacilitatorBlock(
        "Live Demo Sequence (8 min) & Hybrid Cues",
        `
        <h2>Hybrid Facilitation Cues</h2>
        <ul>
          <li><strong>Before starting the 22-min block:</strong> Confirm both in-room and remote participants can open the Sandbox Folder (thumbs-up in Meet / raised hand in room).</li>
          <li><strong>Timer discipline:</strong> Use the topbar sub-timers (<strong>7m Drive → 8m Sheets → 7m Slides</strong>) and announce transitions clearly for remote attendees.</li>
          <li><strong>Halfway check-in (minute 4 of each block):</strong> Ask for a thumbs-up if they got their first Gemini response; "help" in chat or raised hand if stuck.</li>
        </ul>

        <h3>Presentation &amp; Live Demo Sequence (8 min)</h3>
        <ol>
          <li><strong>Framing (1 min):</strong> Connect the Dots workflow: <em>Gather &amp; Compare (Drive) → Analyze &amp; Summarize (Sheets) → Package &amp; Present (Slides)</em>.</li>
          <li><strong>Live Demo 1: Drive (2.5 min):</strong> Open Gemini side panel in Drive, <code>@mention</code> Doc A &amp; Doc B, show source citations at bottom.</li>
          <li><strong>Live Demo 2: Sheets (2.5 min):</strong> Open sample Sheet, ask Gemini to create a summary table of Planned Budget &amp; Actual Spend by Category, show <strong>Insert</strong>, then ask for top 3 budget risks.</li>
          <li><strong>Live Demo 3: Slides (2 min):</strong> Open blank Slides, reference <code>@Doc</code> to generate an outline, demonstrate <strong>"Help me visualize"</strong> (remind: avoid text inside generated images), and draft speaker notes.</li>
        </ol>
        ${renderPromptBox("Live Demo Prompt (Drive)", "Summarize the key differences between @Doc A and @Doc B in 3 bullet points.")}
        ${renderPromptBox("Live Demo Prompt (Sheets 1)", "Create a summary table showing total Planned Budget and Actual Spend by Category.")}
        ${renderPromptBox("Live Demo Prompt (Sheets 2)", "What are the top 3 budget risks in this sheet?")}
      `
      )}

      ${renderFacilitatorBlock(
        "Expected Takeaways & Model Outputs (Parts A, B & C)",
        `
        <h2>Expected Output: Part A (Drive Comparison: 5 Core Differences)</h2>
        <ol>
          <li><strong>Timeline Delay:</strong> Go-live slipped 4 weeks from <strong>August 15</strong> to <strong>September 15, 2026</strong>.</li>
          <li><strong>Scope Reduction:</strong> Reduced from 4 regions (450 hires) to <strong>EMEA &amp; North America only (320 hires)</strong>; APAC and LATAM deferred to Q4 due to localization delays.</li>
          <li><strong>Budget Overrun:</strong> Vendor cost increased <strong>+20% ($60,000 → $72,000)</strong> due to SSO/SCIM add-on and localization, crossing the <strong>$65,000</strong> limit and requiring <strong>VP Finance approval</strong> (plus unfunded <strong>$8,000</strong> training backfill).</li>
          <li><strong>Security Blocker:</strong> BrightPath's <strong>SOC 2 Type II</strong> expires <strong>July 31</strong>; IT Security will block launch until renewed attestation arrives.</li>
          <li><strong>Resourcing &amp; SLA Gaps:</strong> HR Ops capacity is down <strong>30%</strong>, and vendor support narrowed from <strong>24/7</strong> to <strong>08:00–18:00 EST</strong> only.</li>
        </ol>

        <h2>Expected Output: Part B (Sheets Category Summary)</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th class="num">Planned Budget</th>
                <th class="num">Actual Spend</th>
                <th class="num">Variance</th>
                <th class="num">Avg Completion %</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>Software &amp; Licensing</strong></td><td class="num">$59,000</td><td class="num">$61,800</td><td class="num">+$2,800</td><td class="num">75.0%</td></tr>
              <tr><td><strong>Localization &amp; Content</strong></td><td class="num">$18,000</td><td class="num">$14,700</td><td class="num">-$3,300</td><td class="num">63.0%</td></tr>
              <tr><td><strong>Security &amp; IT Integration</strong></td><td class="num">$13,500</td><td class="num">$18,100</td><td class="num">+$4,600</td><td class="num">83.8%</td></tr>
              <tr><td><strong>Training &amp; Change Mgmt</strong></td><td class="num">$14,500</td><td class="num">$11,900</td><td class="num">-$2,600</td><td class="num">45.0%</td></tr>
              <tr class="row-total"><td>Grand Total</td><td class="num">$105,000</td><td class="num">$106,500</td><td class="num">+$1,500</td><td class="num">65.3%</td></tr>
            </tbody>
          </table>
        </div>
        <h3>Top 3 Takeaways Gemini Should Highlight</h3>
        <ol>
          <li><strong>Headline budget masks a larger overrun:</strong> Overall spend is only <strong>+$1,500 (+1.4%)</strong> over plan <em>only</em> because 5 APAC/LATAM items ($16,000 planned) were deferred or put on hold ($2,100 spent). Active items are running significantly over budget.</li>
          <li><strong>Security &amp; IT Integration has the highest cost overrun:</strong> Actual spend is <strong>$18,100 vs. $13,500 planned (+34% / +$4,600)</strong>, driven by Global SSO/SCIM (<code>ONB-10</code>) and SOC 2 review (<code>ONB-11</code>), both flagged <strong>At Risk</strong>.</li>
          <li><strong>All 3 "At Risk" items are Global dependencies:</strong> <code>ONB-10</code>, <code>ONB-11</code>, and <code>ONB-16</code> (External facilitator backfill, +62.5% over budget) sit at 50%–75% completion and threaten the revised September 15 launch.</li>
        </ol>

        <h2>Expected Output: Part C (Slides Outline &amp; Speaker Notes)</h2>
        <ul>
          <li><strong>Slide 1 (Title &amp; Status):</strong> <em>Q3 Onboarding Portal Rollout: Revised Scope &amp; Risk Update</em> | Status: Amber | Target Phase 1 Launch: Sept 15, 2026 (EMEA &amp; NA).</li>
          <li><strong>Slide 2 (Key Findings &amp; Risks):</strong> 4-week slip (Aug 15 → Sept 15) &amp; APAC/LATAM (130 hires) deferred to Q4; Vendor cost +20% ($60K → $72K, above $65K limit) &amp; Security/IT +34% over plan; SOC 2 expires July 31 &amp; HR Ops capacity down 30% ($8K unfunded backfill).</li>
          <li><strong>Slide 3 (Decisions &amp; Next Steps):</strong> Approve $72K vendor budget (VP Finance) + $8K enablement backfill; enforce July 31 SOC 2 attestation gate; confirm EMEA/NA support coverage window &amp; Q4 localization plan.</li>
        </ul>
        <div class="script-block">
          <strong>Sample Speaker Notes (Slide 2):</strong>
          <p style="margin:0.35rem 0 0;">"While our Phase 1 launch for EMEA and North America is now targeted for September 15, three risks need leadership visibility today. First, APAC and LATAM are moving to Q4 because translations aren't ready. Second, mandatory SSO/SCIM and localization pushed vendor costs to $72,000 (20% over our baseline and above our $65,000 approval limit), with Security and IT integration running 34% over budget. Finally, BrightPath's SOC 2 expires July 31, which is a hard IT Security gate before we can go live."</p>
        </div>
      `
      )}

      ${renderSectionPager("module-4")}
    `;
  }

  function assemblePrompt() {
    const parts = [];
    if (state.promptBuilder.role.trim()) parts.push(`Role: ${state.promptBuilder.role.trim()}`);
    if (state.promptBuilder.context.trim()) parts.push(`Context: ${state.promptBuilder.context.trim()}`);
    if (state.promptBuilder.task.trim()) parts.push(`Task: ${state.promptBuilder.task.trim()}`);
    if (state.promptBuilder.format.trim()) parts.push(`Format/Constraints: ${state.promptBuilder.format.trim()}`);
    return parts.join("\n\n");
  }

  function getBuilderStatsText() {
    const filled = ["role", "context", "task", "format"].filter((k) => state.promptBuilder[k].trim()).length;
    const text = assemblePrompt();
    const words = text ? text.trim().split(/\s+/).length : 0;
    return `${filled}/4 parts · ${words} words`;
  }

  function renderModule5() {
    const assembled = assemblePrompt();
    return `
      <section class="card card-hero">
        <span class="hero-watermark" aria-hidden="true">05</span>
        <div class="meta-pills">
          <span class="pill pill-accent">01:25 – 01:40 (15 min)</span>
          <span class="pill">5 min Presentation</span>
          <span class="pill pill-green">10 min Hands-On + Debrief</span>
        </div>
        <h2>Module 5: Effective Prompting &amp; Continuous Learning</h2>
        <p><strong>Objective:</strong> Apply a repeatable prompting structure and use self-paced resources to keep building Gemini skills after the session.</p>
      </section>

      <section class="card">
        <h2>4-Part Prompt Formula Cheat Sheet</h2>
        <p>Drawn from the <strong>Prompt Guide for Gemini Enterprise</strong> in the <a href="https://cloud.google.com/gemini/learning-hub" target="_blank" rel="noopener noreferrer">Gemini Enterprise Learning Hub</a>.</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Part</th><th>What It Answers</th><th>Examples</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>1. Role</strong></td>
                <td><em>Who should Gemini act as?</em></td>
                <td>"Act as a project coordinator..." / "You are an internal communications specialist..."</td>
              </tr>
              <tr>
                <td><strong>2. Context</strong></td>
                <td><em>What is the background, audience, and goal?</em></td>
                <td>"I'm writing to a busy VP who wasn't in today's 1-hour supplier sync..."</td>
              </tr>
              <tr>
                <td><strong>3. Task</strong></td>
                <td><em>What specific action should Gemini perform?</em></td>
                <td>"Summarize the 3 decisions made and list next steps..."</td>
              </tr>
              <tr>
                <td><strong>4. Format / Constraints</strong></td>
                <td><em>How should the output look? What to avoid?</em></td>
                <td>"Use 5 bullet points max, under 150 words, plain language, no jargon."</td>
              </tr>
            </tbody>
          </table>
        </div>
        <h3>Three Common Pitfalls to Avoid</h3>
        <ul>
          <li><strong>Vague requests:</strong> Asking <em>"Write an email about the project"</em> forces Gemini to guess your goal, tone, and facts.</li>
          <li><strong>Missing audience or format:</strong> Not specifying <em>who</em> will read it or <em>how</em> it should look.</li>
          <li><strong>Not iterating on the first response:</strong> Prompting is a conversation. Follow up to adjust length, tone, or layout.</li>
        </ul>
      </section>

      <section class="card">
        <h2>Interactive 4-Part Prompt Builder</h2>
        <p>Use a <strong>Green (non-sensitive)</strong> workplace task, or load one of the workshop examples below to practice.</p>
        <div class="builder-presets">
          <span style="font-size:0.8rem; font-weight:700; color:var(--text-muted);">Load Preset:</span>
          ${DATA.module5BuilderPresets
            .map((p) => `<button type="button" class="btn btn-ghost btn-sm" data-builder-preset="${p.id}">${escapeHtml(p.label)}</button>`)
            .join("")}
          <button type="button" class="btn btn-ghost btn-sm" id="builder-clear">Clear</button>
        </div>

        <div class="builder-grid">
          <div class="field-group">
            <div class="field-head">
              <span class="field-num">01</span>
              <label for="pb-role">Role</label>
            </div>
            <span class="field-hint">Who should Gemini act as?</span>
            <textarea id="pb-role" data-builder-field="role" placeholder="e.g., Act as an internal project coordinator.">${escapeHtml(state.promptBuilder.role)}</textarea>
          </div>
          <div class="field-group">
            <div class="field-head">
              <span class="field-num">02</span>
              <label for="pb-context">Context</label>
            </div>
            <span class="field-hint">Background, audience, and goal</span>
            <textarea id="pb-context" data-builder-field="context" placeholder="e.g., Our floor-2 team move is pushed back by two weeks...">${escapeHtml(state.promptBuilder.context)}</textarea>
          </div>
          <div class="field-group">
            <div class="field-head">
              <span class="field-num">03</span>
              <label for="pb-task">Task</label>
            </div>
            <span class="field-hint">Specific action Gemini should perform</span>
            <textarea id="pb-task" data-builder-field="task" placeholder="e.g., Draft a reassurance email explaining the new date...">${escapeHtml(state.promptBuilder.task)}</textarea>
          </div>
          <div class="field-group">
            <div class="field-head">
              <span class="field-num">04</span>
              <label for="pb-format">Format / Constraints</label>
            </div>
            <span class="field-hint">Length, tone, structure, what to avoid</span>
            <textarea id="pb-format" data-builder-field="format" placeholder="e.g., Keep it under 150 words, empathetic tone, 3 bullets at the end.">${escapeHtml(state.promptBuilder.format)}</textarea>
          </div>
        </div>

        <div class="prompt-box">
          <div class="prompt-box-header">
            <span class="prompt-label">✦ Assembled Prompt Preview</span>
            <span class="builder-stats" id="builder-stats">${escapeHtml(getBuilderStatsText())}</span>
            <button type="button" class="btn btn-primary btn-sm" id="builder-copy-btn">Copy Assembled Prompt</button>
          </div>
          <p class="prompt-text" id="builder-preview">${
            assembled ? escapeHtml(assembled) : "Fill in one or more fields above to build your structured prompt..."
          }</p>
        </div>

        <h3>Quick Iteration Follow-Ups (Click to Copy)</h3>
        <div class="chip-row">
          ${DATA.module5FollowUps
            .map(
              (f) =>
                `<button type="button" class="copy-chip" data-copy-text="${escapeHtml(f)}" data-copy-label="Follow-up prompt">✦ ${escapeHtml(f)}</button>`
            )
            .join("")}
        </div>
      </section>

      <section class="card">
        <h2>Hands-On Exercise (6 min | 01:30 – 01:36) + Fallback Task</h2>
        <ol>
          <li><strong>Choose Your Task (1 min):</strong> Pick a real, <strong>non-sensitive (Green)</strong> task from your own job, <strong>OR</strong> use the Fallback Task below.</li>
          <li><strong>Run Draft 1 ("Before", 2 min):</strong> Write your normal 1-sentence first-draft prompt in Gemini and note what feels generic or missing.</li>
          <li><strong>Apply the 4-Part Formula ("After", 2 min):</strong> Rewrite the prompt using <strong>Role + Context + Task + Format/Constraints</strong>.</li>
          <li><strong>Iterate Once (1 min):</strong> Give Gemini one follow-up instruction to refine length, tone, or layout.</li>
        </ol>
        <div class="callout callout-amber">
          <strong>Fallback Task Scenario:</strong> You need to send a quick update to your cross-functional team (12 people) because the <strong>monthly team lunch-and-learn</strong> is moving from <strong>Thursday at 12:00 PM</strong> to <strong>Friday at 12:30 PM</strong> in <strong>Room B2 / Google Meet</strong>, and the topic is changing from <em>"Q3 Goals"</em> to <em>"Tips for Organizing Shared Drive Folders."</em>
        </div>

        <h3>Before &amp; After Examples (Non-Sensitive / Green Data)</h3>
        <details class="accordion">
          <summary>Example 1: Stakeholder Follow-Up Email (Operations / Project Management)</summary>
          <div class="accordion-body">
            <p style="margin-top:0.75rem;"><strong>Before (Weak):</strong> <em>"Write an email about the office move delay."</em> (No audience, no reason, no tone, no length limit.)</p>
            ${renderPromptBox(
              "Example 1: After (4-Part Formula)",
              "Act as an internal project coordinator. Our floor-2 team move is pushed back by two weeks (from May 5 to May 19) due to IT network testing. The audience is 40 employees who already packed some boxes. Draft a reassurance email explaining the new date, why it's happening, and that their current desks remain available. Keep it under 150 words, empathetic and clear tone, with a 3-bullet 'What You Need to Do' section at the end."
            )}
          </div>
        </details>
        <details class="accordion">
          <summary>Example 2: Executive Brief from Meeting Notes (Finance / Procurement / Strategy)</summary>
          <div class="accordion-body">
            <p style="margin-top:0.75rem;"><strong>Before (Weak):</strong> <em>"Summarize these notes."</em> (Gemini doesn't know what matters most or who will read it.)</p>
            ${renderPromptBox(
              "Example 2: After (4-Part Formula)",
              "You are a business analyst preparing a briefing. My director missed a 45-minute quarterly vendor review and needs to know if we are on track before tomorrow's leadership call. Here are my rough notes: [paste non-sensitive notes]. Extract the key decisions, open risks, and items requiring director approval. Use three short headings (Decisions, Risks, Needed Approvals), bullet points only, maximum 120 words, and highlight any unresolved items."
            )}
          </div>
        </details>
        <details class="accordion">
          <summary>Example 3: Onboarding Checklist for a New Team Member (HR / Team Lead)</summary>
          <div class="accordion-body">
            <p style="margin-top:0.75rem;"><strong>Before (Weak):</strong> <em>"Make an onboarding plan for a new hire."</em> (Generic output that ignores role, timeline, and tools.)</p>
            ${renderPromptBox(
              "Example 3: After (4-Part Formula)",
              "Act as a welcoming team lead. A new non-technical marketing coordinator is joining our hybrid team next Monday. They will work mostly in Google Workspace (Docs, Gmail, Drive) and attend weekly team standups. Create a practical Week 1 onboarding checklist covering key people to meet, tools to set up, and first small wins. Present it as a day-by-day table (Day 1 to Day 5) with columns for Day, Focus Area, and Action Item. Keep each item under 12 words."
            )}
          </div>
        </details>
      </section>

      ${renderFacilitatorBlock(
        "Part 1 & Part 2 Talking Points & Hybrid Debrief Script",
        `
        <h2>Part 1: Presentation Talking Points (5 min | 01:25 – 01:30)</h2>
        <ul>
          <li><strong>Bridge from Modules 1–4 (30 sec):</strong> "You've seen Gemini in Docs, Gmail, Drive, Sheets, and Slides. The tool is the same for everyone; what separates an average output from a genuinely useful one is how you ask." Note that these guidelines come from the <strong>Prompt Guide for Gemini Enterprise</strong> in the Learning Hub.</li>
          <li><strong>The 4-Part Prompt Formula (2 min):</strong> Introduce <strong>Role + Context + Task + Format/Constraints</strong>. Emphasize that you don't need all four parts for every quick question, but when an output feels generic, one of these four pieces is usually missing.</li>
          <li><strong>Three Common Pitfalls (1.5 min):</strong> Vague requests, missing audience or format, and not iterating on the first response (prompting is a conversation).</li>
          <li><strong>Transition to Hands-On (1 min):</strong> Remind participants of Module 3's Traffic-Light Rule: use <strong>Green (non-sensitive)</strong> workplace tasks only (no confidential, PII, or restricted data). Point to the exercise steps and Fallback Task on screen and in Meet chat.</li>
        </ul>

        <h2>Part 2: Hands-On Exercise &amp; Hybrid Debrief (10 min | 01:30 – 01:40)</h2>
        <ul>
          <li><strong>At 01:30 (Hands-On Kickoff, 6 min, 01:30 – 01:36):</strong> Display the 6-minute countdown timer and have the Co-Facilitator paste the <strong>4-Part Formula Cheat Sheet</strong> and <strong>Fallback Task</strong> into Google Meet chat. Pacing: Choose Task (1 min) → Draft 1 "Before" (2 min) → Apply 4-Part Formula "After" (2 min) → Iterate Once (1 min).</li>
          <li><strong>At 01:33 (Halfway Check-In):</strong> "We're halfway through! Give me a thumbs-up in Meet or a quick nod in the room if you've run your second prompt. If you're stuck, drop a question in Meet chat or raise your hand."</li>
          <li><strong>01:36 – 01:40 (Hybrid Debrief, 4 min, 2–3 volunteers, at least 1 remote + 1 in-room):</strong>
            <ol>
              <li><code>01:36</code> Start with Google Meet: invite a remote participant to paste their Before &amp; After prompt in chat or unmute and share.</li>
              <li><code>01:37</code> Switch to In-Room: ask for a volunteer and repeat their example into the room mic.</li>
              <li><code>01:38</code> Take an optional 3rd volunteer (remote or in-room) if time allows.</li>
              <li><code>01:39</code> Wrap-up takeaway: "Notice the pattern: none of you needed complex technical language. Just telling Gemini who it is, who it's writing for, what you want, and what format to use, plus one quick follow-up, cut your editing time in half."</li>
            </ol>
          </li>
        </ul>
      `
      )}

      ${renderSectionPager("module-5")}
    `;
  }

  function renderQA() {
    return `
      <section class="card card-hero">
        <span class="hero-watermark" aria-hidden="true">QA</span>
        <div class="meta-pills">
          <span class="pill pill-accent">01:40 – 02:00 (20 min)</span>
          <span class="pill">Interactive Q&amp;A</span>
          <span class="pill">In-Room + Google Meet Parity</span>
        </div>
        <h2>Q&amp;A &amp; Open Discussion</h2>
        <p><strong>Objective:</strong> Address role-specific questions, licensing/access questions, and data-policy edge cases.</p>
        <p><strong>Format:</strong> Alternate between in-room raised hands and Google Meet "Raise Hand" / Q&amp;A panel questions.</p>
      </section>

      <section class="card">
        <h2>Common Questions &amp; Quick Answers</h2>
        ${DATA.faqs
          .map(
            (faq) => `
          <details class="accordion" ${IS_FACILITATOR ? "open" : ""}>
            <summary>${escapeHtml(faq.q)}</summary>
            <div class="accordion-body">
              <p style="margin-top:0.75rem;">${escapeHtml(faq.a)}</p>
            </div>
          </details>
        `
          )
          .join("")}
      </section>

      ${renderChecklistCard(
        "Closing Checklist (Last 3 Minutes: 01:57 – 02:00)",
        "closingChecklist",
        DATA.checklists.closingChecklist,
        "Confirm all final governance reminders and post-workshop links are shared before ending at 02:00.",
        true
      )}

      ${renderFacilitatorBlock(
        "20-Minute Q&A Moderation Rules",
        `
        <h2>Q&amp;A Moderation Rules (01:40 – 02:00)</h2>
        <ul>
          <li><strong>Timebox:</strong> 20 minutes total (<code>01:40 – 01:57</code> Q&amp;A, <code>01:57 – 02:00</code> closing).</li>
          <li><strong>Hybrid Alternation:</strong> Strictly alternate <strong>1 in-room question → 1 Google Meet question</strong> (read from Meet Q&amp;A/chat or unmuted raised hand by the co-facilitator).</li>
          <li><strong>Mic Discipline:</strong> Always repeat in-room questions into the microphone before answering.</li>
          <li><strong>Parking Lot:</strong> If a question requires company-specific IT/legal/security sign-off you don't have, log it in the shared Workshop Hub Doc ("Parking Lot") and commit to an owner/follow-up channel.</li>
        </ul>
      `
      )}

      ${renderSectionPager("qa")}
    `;
  }

  function renderResources() {
    return `
      <section class="card card-hero">
        <span class="hero-watermark" aria-hidden="true">✦</span>
        <div class="meta-pills">
          <span class="pill pill-accent">Post-Workshop Reference</span>
          <span class="pill">Official Links &amp; Sandbox Downloads</span>
        </div>
        <h2>Post-Workshop Resources &amp; Sandbox Files</h2>
        <p>Continue building Gemini Enterprise skills at your own pace using the official resources below, or grab any workshop sandbox file for practice.</p>
      </section>

      <section class="card">
        <h2>Where Each Resource Fits</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Placement in Workshop</th>
                <th>How to Use It</th>
              </tr>
            </thead>
            <tbody>
              ${DATA.resources
                .map(
                  (r) => `
                <tr>
                  <td>
                    <a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(r.name)}</strong></a>
                    <div style="margin-top:0.4rem;">
                      <button type="button" class="btn btn-ghost btn-sm" data-copy-text="${escapeHtml(r.url)}" data-copy-label="Resource URL">Copy Link</button>
                    </div>
                  </td>
                  <td><strong>${escapeHtml(r.placement)}</strong></td>
                  <td>${escapeHtml(r.howToUse)}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2>All Workshop Sandbox Downloads</h2>
        <p>One-click copy or download for every sandbox dataset used in Modules 2 and 4.</p>
        ${renderSandboxBox("module2Notes")}
        ${renderSandboxBox("module4DocA")}
        ${renderSandboxBox("module4DocB")}
        ${renderSandboxBox("module4Csv", renderCsvTableHtml(DATA.sandboxFiles.module4Csv.content))}
      </section>

      ${renderSectionPager("resources")}
    `;
  }

  /* ------------------------------------------------------------------------
     Navigation & Rendering
     ------------------------------------------------------------------------ */
  function renderSidebar() {
    els.sidebarNav.innerHTML = DATA.sections
      .map((sec) => {
        const isActive = sec.id === state.currentSectionId;
        const isVisited = !isActive && state.visitedSections.has(sec.id);
        const code = SECTION_CODES[sec.id] || "•";
        return `
        <button
          type="button"
          class="nav-item ${isActive ? "active" : ""} ${isVisited ? "visited" : ""}"
          data-nav-section="${sec.id}"
          aria-current="${isActive ? "page" : "false"}"
        >
          <span class="nav-node" aria-hidden="true">${escapeHtml(code)}</span>
          <span class="nav-body">
            <span class="nav-item-top">
              <span class="nav-time">${escapeHtml(sec.time)}</span>
              <span class="nav-duration">${escapeHtml(sec.durationLabel)}</span>
            </span>
            <span class="nav-label">${escapeHtml(sec.navLabel)}</span>
          </span>
        </button>
      `;
      })
      .join("");
  }

  function buildParticipantUrl(sectionId) {
    const params = new URLSearchParams(window.location.search);
    Array.from(params.keys()).forEach((key) => {
      if (key.toLowerCase() === "mode") {
        params.delete(key);
      }
    });
    const query = params.toString();
    const hash = sectionId ? `#${sectionId}` : (window.location.hash || "");
    return `${window.location.pathname}${query ? `?${query}` : ""}${hash}`;
  }

  function rerenderModule3Quiz(focusSelector) {
    const container = document.getElementById("module3-quiz-container");
    if (!container) return;
    container.innerHTML = renderModule3QuizCards();
    if (focusSelector) {
      const target = container.querySelector(focusSelector);
      if (target && typeof target.focus === "function") {
        target.focus({ preventScroll: true });
      }
    }
  }

  function navigateTo(sectionId, updateHash) {
    const sectionIndex = Math.max(0, DATA.sections.findIndex((s) => s.id === sectionId));
    const section = DATA.sections[sectionIndex] || DATA.sections[0];
    state.currentSectionId = section.id;
    state.visitedSections.add(section.id);
    saveStorage(STORAGE_KEYS.visitedSections, Array.from(state.visitedSections));

    // Update topbar & progress indicators based on actually visited sections
    const visitedCount = state.visitedSections.size;
    const pct = Math.round((visitedCount / DATA.sections.length) * 100);
    if (els.topbarChapter) els.topbarChapter.textContent = SECTION_CODES[section.id] || "00";
    els.topbarTimeBadge.textContent = section.time;
    els.topbarTitle.textContent = section.title;
    if (els.journeyProgress) els.journeyProgress.style.width = `${pct}%`;
    if (els.sidebarProgressFill) els.sidebarProgressFill.style.width = `${pct}%`;
    if (els.sidebarProgressValue) {
      els.sidebarProgressValue.textContent = `${visitedCount} / ${DATA.sections.length}`;
    }

    // Reset timer to section default preset (Facilitator View only)
    if (IS_FACILITATOR) {
      setTimerPreset(section.defaultSeconds, false, 0);
      renderTimerPresets(section);
    }

    // Render sidebar active state
    renderSidebar();

    // Render main content with subtle entrance
    let html = "";
    switch (section.id) {
      case "overview":
        html = renderOverview();
        break;
      case "module-1":
        html = renderModule1();
        break;
      case "module-2":
        html = renderModule2();
        break;
      case "module-3":
        html = renderModule3();
        break;
      case "module-4":
        html = renderModule4();
        break;
      case "module-5":
        html = renderModule5();
        break;
      case "qa":
        html = renderQA();
        break;
      case "resources":
        html = renderResources();
        break;
    }
    els.mainContent.innerHTML = `<div class="stage-enter">${html}</div>`;

    if (updateHash !== false) {
      const targetHash = `#${section.id}`;
      if (window.location.hash !== targetHash) {
        try {
          history.replaceState(null, "", `${window.location.pathname}${window.location.search}${targetHash}`);
        } catch (_) {
          window.location.hash = targetHash;
        }
      }
    }

    if (IS_FACILITATOR) {
      const switchLink = document.getElementById("switch-to-participant");
      if (switchLink) {
        switchLink.setAttribute("href", buildParticipantUrl(section.id));
      }
    }

    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openMobileSidebar() {
    els.sidebar.classList.add("open");
    els.sidebarBackdrop.hidden = false;
    els.menuToggle.setAttribute("aria-expanded", "true");
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarBackdrop.hidden = true;
    els.menuToggle.setAttribute("aria-expanded", "false");
  }

  function configureModeUI() {
    if (IS_FACILITATOR) {
      els.facilitatorBanner.hidden = false;
      if (els.timerWidget) els.timerWidget.hidden = false;
      const participantUrl = buildParticipantUrl(null);
      els.footerActions.innerHTML = `
        <a href="${escapeHtml(participantUrl)}" class="footer-switch-link" id="switch-to-participant">
          Exit Facilitator View
        </a>
      `;
    } else {
      els.facilitatorBanner.hidden = true;
      if (els.timerWidget) els.timerWidget.hidden = true;
      els.footerActions.innerHTML = "";
    }
  }

  /* ------------------------------------------------------------------------
     Event Delegation
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Sidebar & Mobile Drawer
    els.menuToggle.addEventListener("click", openMobileSidebar);
    els.sidebarClose.addEventListener("click", closeMobileSidebar);
    els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);
    if (els.themeToggle) {
      els.themeToggle.addEventListener("click", () => {
        applyTheme(state.theme === "dark" ? "light" : "dark");
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMobileSidebar();
    });

    // Timer Controls (Facilitator View only)
    if (IS_FACILITATOR) {
      els.timerToggle.addEventListener("click", toggleTimer);
      els.timerReset.addEventListener("click", resetTimer);
      els.timerPresets.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-preset-seconds]");
        if (!btn) return;
        setTimerPreset(
          Number(btn.getAttribute("data-preset-seconds")),
          false,
          Number(btn.getAttribute("data-preset-index"))
        );
      });
    }

    // Sidebar Navigation
    els.sidebarNav.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-nav-section]");
      if (!btn) return;
      navigateTo(btn.getAttribute("data-nav-section"));
    });

    // Main Content Delegated Clicks
    els.mainContent.addEventListener("click", (e) => {
      // Section links / agenda rows / pager buttons
      const navTarget = e.target.closest("[data-nav-section]");
      if (navTarget) {
        navigateTo(navTarget.getAttribute("data-nav-section"));
        return;
      }

      // Module 4 pipeline smooth scroll
      const scrollTarget = e.target.closest("[data-scroll-target]");
      if (scrollTarget) {
        const targetEl = document.getElementById(scrollTarget.getAttribute("data-scroll-target"));
        if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      // Module 1 warm-up poll interactive highlight
      const warmupBtn = e.target.closest("[data-warmup-choice]");
      if (warmupBtn) {
        const pick = warmupBtn.getAttribute("data-warmup-choice");
        state.warmupChoice = state.warmupChoice === pick ? null : pick;
        els.mainContent.querySelectorAll("[data-warmup-choice]").forEach((btn) => {
          const active = btn.getAttribute("data-warmup-choice") === state.warmupChoice;
          btn.classList.toggle("selected", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
        if (state.warmupChoice) {
          showToast(`Selected Poll Option ${state.warmupChoice}`);
        }
        return;
      }

      // One-click Copy Prompt / Link
      const copyBtn = e.target.closest("[data-copy-text]");
      if (copyBtn) {
        copyToClipboard(
          copyBtn.getAttribute("data-copy-text"),
          copyBtn.getAttribute("data-copy-label"),
          copyBtn
        );
        return;
      }

      // Copy Sandbox Data
      const copySandbox = e.target.closest("[data-copy-sandbox]");
      if (copySandbox) {
        const key = copySandbox.getAttribute("data-copy-sandbox");
        const file = DATA.sandboxFiles[key];
        if (file) copyToClipboard(file.content, file.title, copySandbox);
        return;
      }

      // Download Sandbox Data
      const dlSandbox = e.target.closest("[data-download-sandbox]");
      if (dlSandbox) {
        const key = dlSandbox.getAttribute("data-download-sandbox");
        const file = DATA.sandboxFiles[key];
        if (file) downloadFile(file.filename, file.content, file.mimeType);
        return;
      }

      // Module 4 inline sub-timer buttons (Facilitator View only)
      const subTimer = e.target.closest("[data-start-subtimer]");
      if (subTimer && IS_FACILITATOR) {
        const sec = Number(subTimer.getAttribute("data-start-subtimer"));
        const pIdx = Number(subTimer.getAttribute("data-preset-index"));
        setTimerPreset(sec, true, Number.isNaN(pIdx) ? undefined : pIdx);
        showToast(`Started ${Math.round(sec / 60)}-minute timer`);
        return;
      }

      // Module 3 Quiz: Select Green/Amber/Red
      const triageBtn = e.target.closest("[data-triage-scenario]");
      if (triageBtn) {
        const id = Number(triageBtn.getAttribute("data-triage-scenario"));
        const choice = triageBtn.getAttribute("data-choice");
        if (choice !== "green" && choice !== "amber" && choice !== "red") return;
        state.quizSelections[id] = choice;
        rerenderModule3Quiz(`[data-triage-scenario="${id}"][data-choice="${choice}"]`);
        return;
      }

      // Module 3 Quiz: Check single scenario
      const checkBtn = e.target.closest("[data-check-scenario]");
      if (checkBtn) {
        const id = Number(checkBtn.getAttribute("data-check-scenario"));
        if (!state.quizSelections[id]) {
          showToast("Select Green, Amber, or Red first.");
          return;
        }
        state.quizRevealed[id] = true;
        rerenderModule3Quiz(`[data-check-scenario="${id}"]`);
        return;
      }

      // Module 3 Quiz: Check All
      if (e.target.id === "quiz-check-all") {
        DATA.module3Scenarios.forEach((s) => {
          state.quizRevealed[s.id] = true;
        });
        rerenderModule3Quiz("#quiz-check-all");
        return;
      }

      // Module 3 Quiz: Reset
      if (e.target.id === "quiz-reset") {
        state.quizSelections = {};
        state.quizRevealed = {};
        rerenderModule3Quiz("#quiz-reset");
        showToast("Quiz reset");
        return;
      }

      // Module 5 Prompt Builder: Presets
      const presetBtn = e.target.closest("[data-builder-preset]");
      if (presetBtn) {
        const presetId = presetBtn.getAttribute("data-builder-preset");
        const preset = DATA.module5BuilderPresets.find((p) => p.id === presetId);
        if (preset) {
          state.promptBuilder = {
            role: preset.role,
            context: preset.context,
            task: preset.task,
            format: preset.format
          };
          saveStorage(STORAGE_KEYS.promptBuilder, state.promptBuilder);
          syncBuilderDOM();
          showToast(`Loaded ${preset.label}`);
        }
        return;
      }

      // Module 5 Prompt Builder: Clear
      if (e.target.id === "builder-clear") {
        state.promptBuilder = { role: "", context: "", task: "", format: "" };
        saveStorage(STORAGE_KEYS.promptBuilder, state.promptBuilder);
        syncBuilderDOM();
        showToast("Prompt builder cleared");
        return;
      }

      // Module 5 Prompt Builder: Copy Assembled
      if (e.target.id === "builder-copy-btn") {
        const text = assemblePrompt();
        if (!text) {
          showToast("Enter at least one field before copying.");
          return;
        }
        copyToClipboard(text, "Assembled Prompt", e.target);
      }
    });

    // Main Content Delegated Change (Checklists)
    els.mainContent.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-check-id]");
      if (!cb) return;
      const id = cb.getAttribute("data-check-id");
      const group = cb.getAttribute("data-check-group");
      state.checklists[id] = cb.checked;
      saveStorage(STORAGE_KEYS.checklists, state.checklists);

      const li = cb.closest(".checklist-item");
      if (li) li.classList.toggle("checked", cb.checked);

      const items = DATA.checklists[group];
      if (items) {
        const done = items.filter((item) => Boolean(state.checklists[item.id])).length;
        const pct = items.length ? Math.round((done / items.length) * 100) : 0;
        const allDone = done === items.length && items.length > 0;
        const badge = els.mainContent.querySelector(`[data-progress-for="${group}"]`);
        if (badge) {
          badge.textContent = `${done} / ${items.length} completed`;
          badge.classList.toggle("all-done", allDone);
        }
        const bar = els.mainContent.querySelector(`[data-bar-for="${group}"]`);
        if (bar) {
          bar.style.width = `${pct}%`;
          bar.classList.toggle("all-done", allDone);
        }
      }
    });

    // Main Content Delegated Input (Module 5 Prompt Builder)
    els.mainContent.addEventListener("input", (e) => {
      const fieldEl = e.target.closest("[data-builder-field]");
      if (!fieldEl) return;
      const field = fieldEl.getAttribute("data-builder-field");
      state.promptBuilder[field] = fieldEl.value;
      saveStorage(STORAGE_KEYS.promptBuilder, state.promptBuilder);
      updateBuilderPreview();
    });

    // Hash changes
    window.addEventListener("hashchange", () => {
      const hashId = window.location.hash.replace(/^#/, "");
      if (hashId && hashId !== state.currentSectionId) {
        navigateTo(hashId, false);
      }
    });

    // Keep timer synced when returning from a backgrounded tab, and clean up on unload
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        syncTimerTick();
      }
    });

    window.addEventListener("beforeunload", () => {
      if (state.timerInterval) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
      }
      if (toastTimeout) {
        clearTimeout(toastTimeout);
        toastTimeout = null;
      }
    });
  }

  function syncBuilderDOM() {
    ["role", "context", "task", "format"].forEach((field) => {
      const el = document.getElementById(`pb-${field}`);
      if (el) el.value = state.promptBuilder[field];
    });
    updateBuilderPreview();
  }

  function updateBuilderPreview() {
    const preview = document.getElementById("builder-preview");
    if (!preview) return;
    const text = assemblePrompt();
    preview.textContent = text || "Fill in one or more fields above to build your structured prompt...";
    const stats = document.getElementById("builder-stats");
    if (stats) stats.textContent = getBuilderStatsText();
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  function init() {
    applyTheme(state.theme);
    configureModeUI();
    bindEvents();
    const initialHash = window.location.hash.replace(/^#/, "");
    const validInitial = DATA.sections.some((s) => s.id === initialHash) ? initialHash : "overview";
    navigateTo(validInitial, false);
  }

  init();
})();
