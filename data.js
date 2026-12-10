/* ==========================================================================
   Gemini Enterprise Awareness Workshop: Single Source of Truth Data
   Faithfully extracted from the workspace Markdown files.
   ========================================================================== */

window.WORKSHOP_DATA = {
  sections: [
    {
      id: "overview",
      navLabel: "Overview & Agenda",
      title: "Gemini Enterprise Awareness: Workshop Overview",
      time: "00:00 – 02:00",
      durationLabel: "120 min",
      defaultSeconds: 120,
      timerPresets: [
        { label: "Tech Check (2m)", seconds: 120 },
        { label: "Full Session (120m)", seconds: 7200 }
      ]
    },
    {
      id: "module-1",
      navLabel: "1. What Gemini Can Do",
      title: "Module 1: What Gemini Enterprise Can Do at Work",
      time: "00:00 – 00:15",
      durationLabel: "15 min",
      defaultSeconds: 900,
      timerPresets: [
        { label: "Module 1 (15m)", seconds: 900 },
        { label: "Tech Check (2m)", seconds: 120 },
        { label: "Live Demo (3m)", seconds: 180 },
        { label: "Warm-Up Poll (3m)", seconds: 180 }
      ]
    },
    {
      id: "module-2",
      navLabel: "2. Docs & Gmail",
      title: "Module 2: Writing & Communicating Faster (Docs & Gmail)",
      time: "00:15 – 00:35",
      durationLabel: "20 min",
      defaultSeconds: 900,
      timerPresets: [
        { label: "Hands-On (15m)", seconds: 900 },
        { label: "Module 2 (20m)", seconds: 1200 },
        { label: "Demo (5m)", seconds: 300 },
        { label: "Task 1 Docs (7m)", seconds: 420 },
        { label: "Task 2 Gmail (6m)", seconds: 360 }
      ]
    },
    {
      id: "module-3",
      navLabel: "3. Data Governance",
      title: "Module 3: Data Governance: What You Can & Cannot Entrust",
      time: "00:35 – 00:55",
      durationLabel: "20 min",
      defaultSeconds: 600,
      timerPresets: [
        { label: "Data Triage (10m)", seconds: 600 },
        { label: "Module 3 (20m)", seconds: 1200 },
        { label: "Presentation (10m)", seconds: 600 },
        { label: "Vote (30s)", seconds: 30 }
      ]
    },
    {
      id: "module-4",
      navLabel: "4. Drive, Sheets & Slides",
      title: "Module 4: Organizing, Analyzing & Presenting (Drive, Sheets & Slides)",
      time: "00:55 – 01:25",
      durationLabel: "30 min",
      defaultSeconds: 420,
      timerPresets: [
        { label: "Drive (7m)", seconds: 420 },
        { label: "Sheets (8m)", seconds: 480 },
        { label: "Slides (7m)", seconds: 420 },
        { label: "Presentation (8m)", seconds: 480 },
        { label: "Full Module (30m)", seconds: 1800 }
      ]
    },
    {
      id: "module-5",
      navLabel: "5. Prompting & Learning",
      title: "Module 5: Effective Prompting & Continuous Learning",
      time: "01:25 – 01:40",
      durationLabel: "15 min",
      defaultSeconds: 360,
      timerPresets: [
        { label: "Hands-On (6m)", seconds: 360 },
        { label: "Exercise + Debrief (10m)", seconds: 600 },
        { label: "Presentation (5m)", seconds: 300 },
        { label: "Module 5 (15m)", seconds: 900 }
      ]
    },
    {
      id: "qa",
      navLabel: "Q&A & Open Discussion",
      title: "Q&A, Open Discussion & Closing",
      time: "01:40 – 02:00",
      durationLabel: "20 min",
      defaultSeconds: 1200,
      timerPresets: [
        { label: "Q&A Full (20m)", seconds: 1200 },
        { label: "Q&A Block (17m)", seconds: 1020 },
        { label: "Closing (3m)", seconds: 180 }
      ]
    },
    {
      id: "resources",
      navLabel: "Resources & Sandbox Files",
      title: "Post-Workshop Resources & Sandbox Data Hub",
      time: "Reference",
      durationLabel: "Hub",
      defaultSeconds: 900,
      timerPresets: [
        { label: "15 min", seconds: 900 },
        { label: "5 min", seconds: 300 }
      ]
    }
  ],

  agenda: [
    { time: "00:00 – 00:15", module: "1. What Gemini Enterprise Can Do at Work", format: "Presentation + Warm-up", duration: "15 min", sectionId: "module-1" },
    { time: "00:15 – 00:35", module: "2. Writing & Communicating Faster (Docs & Gmail)", format: "Presentation (5 min) + Hands-on (15 min)", duration: "20 min", sectionId: "module-2" },
    { time: "00:35 – 00:55", module: "3. Data Governance: What You Can & Cannot Entrust", format: "Presentation (10 min) + Hands-on (10 min)", duration: "20 min", sectionId: "module-3" },
    { time: "00:55 – 01:25", module: "4. Organizing, Analyzing & Presenting (Drive, Sheets & Slides)", format: "Presentation (8 min) + Hands-on (22 min)", duration: "30 min", sectionId: "module-4" },
    { time: "01:25 – 01:40", module: "5. Effective Prompting & Continuous Learning", format: "Presentation (5 min) + Hands-on (10 min)", duration: "15 min", sectionId: "module-5" },
    { time: "Subtotal", module: "Workshop Content", format: "", duration: "100 min", isTotal: true },
    { time: "01:40 – 02:00", module: "Q&A & Open Discussion", format: "Interactive Q&A", duration: "20 min", sectionId: "qa" },
    { time: "Total", module: "Full Session", format: "", duration: "120 min", isTotal: true }
  ],

  hybridTips: [
    {
      title: 'Designate a Co-Facilitator ("Remote Advocate")',
      text: "Assign one person to monitor Google Meet chat, Q&A, and raised hands so remote attendees are never overlooked during live demos or discussions."
    },
    {
      title: "Single Digital Backbone for Everyone",
      text: "Run all polls, Q&A, and exercise links through shared digital tools (Meet Polls/Q&A, a shared Workshop Hub Doc with all links) rather than physical whiteboards or paper handouts."
    },
    {
      title: "Pre-Stage Sandbox Files & Permissions",
      text: "Share the Workshop Sandbox Drive folder (view/copy access) 24 hours before the session and verify everyone can open Docs/Sheets/Slides with Gemini enabled in the first 2 minutes."
    },
    {
      title: "Audio & Screen Discipline",
      text: "Use a room microphone setup that clearly captures in-room questions, or have the facilitator repeat every in-room question before answering. Share the presenter's browser window at 125%+ zoom so Meet attendees can read small Gemini side-panel text."
    },
    {
      title: "Structured Exercise Check-Ins",
      text: 'Display a visible countdown timer on the shared screen during hands-on blocks. Use a quick "Done" reaction (thumbs-up in Meet / raised hand in room) at the halfway mark to spot anyone stuck, and offer a brief Meet breakout or chat check-in for troubleshooting without stalling the main group.'
    },
    {
      title: "Balanced Sharing",
      text: "Explicitly alternate between an in-room participant and a remote participant whenever asking for examples or debriefs."
    }
  ],

  resources: [
    {
      name: "Gemini Enterprise: AI for Every Employee and Workflow (YouTube)",
      url: "https://www.youtube.com/watch?v=G78GQTDF00Q",
      placement: "Module 1 (Presentation) & Pre-work / Follow-up",
      howToUse: "Watch as an optional 2–3 min pre-work or follow-up to see Gemini Enterprise's vision across everyday workflows."
    },
    {
      name: "Gemini Enterprise Learning Hub",
      url: "https://cloud.google.com/gemini/learning-hub?hl=fr",
      placement: "Module 5 (Presentation) & Follow-up Reading",
      howToUse: "Explore the Prompt Guide for Gemini Enterprise from Module 5, plus the FAQ, Guidebook, Business/Standard & Plus docs, demos, and webinars as your post-workshop reference."
    },
    {
      name: "Google Skills",
      url: "https://www.skills.google/",
      placement: "Follow-up / Self-Paced Practice",
      howToUse: "Continue after Module 5 with structured, hands-on AI/Gemini courses, quick AI Boost Bites, and Skill Badges at your own pace."
    }
  ],

  checklists: {
    preSessionTechCheck: [
      { id: "tech-1", text: "Signed into corporate Google Workspace account (not a personal @gmail.com profile)." },
      { id: "tech-2", text: "Opened Google Docs or Gmail and confirmed the four-pointed star Ask Gemini (✦) icon is visible in the top-right corner." },
      { id: "tech-3", text: "Confirmed access to the shared Workshop Sandbox Folder in Google Drive (or ready to copy/download sandbox files from this hub)." },
      { id: "tech-4", text: 'Signaled readiness: 👍 in Google Meet / "+1" in Meet chat (remote) or thumbs-up (in-room).' }
    ],
    module1HybridSetup: [
      { id: "m1-setup-1", text: 'Roles: Confirm Co-Facilitator ("Remote Advocate") is logged into Google Meet to monitor chat, Q&A, raised hands, and Meet Polls.' },
      { id: "m1-setup-2", text: "Browser & Zoom: Open a dedicated Chrome window logged into a clean demo account (no confidential tabs visible). Set browser zoom to 125%–150%." },
      { id: "m1-setup-3", text: "Pre-Staged Tabs: (1) Workshop Slide Deck, (2) Google Drive open to Workshop Sandbox Folder, (3) Optional YouTube video tab pre-loaded." },
      { id: "m1-setup-4", text: "Audio & Screen Share: Share only the dedicated Chrome window in Google Meet (with tab audio enabled if playing video). Verify room microphone." },
      { id: "m1-setup-5", text: "Poll Ready: Pre-draft the warm-up poll in Google Meet Polls (or keep the prompt ready to paste into Meet Chat) to launch at 00:11." }
    ],
    module3BeforePrompt: [
      { id: "m3-chk-1", text: "Is this data Red? (Export-controlled/ITAR, unannounced M&A/financials, HR/medical PII, passwords/API keys, or barred by DLP?) → If yes, STOP. Do not prompt." },
      { id: "m3-chk-2", text: "Who can see the output? (If Amber/internal-sensitive, check Doc sharing settings and email To/CC lists before sharing.)" },
      { id: "m3-chk-3", text: "Did I verify the facts? (Check every number, date, policy claim, and commitment. You own the final output.)" }
    ],
    module4PreSession: [
      { id: "m4-pre-1", text: "Workshop Sandbox Folder created in Google Drive with Viewer (or Commenter) access for all participants: Doc A, Doc B, and Budget & Readiness Tracker Sheet." },
      { id: "m4-pre-2", text: "Workshop Hub Link posted in Google Meet chat and displayed on the room screen so participants can make a personal copy (File > Make a copy) of the Sheet or open their own blank Slides deck." },
      { id: "m4-pre-3", text: "Presenter Browser zoomed to 125%+ so remote participants can clearly read the Gemini side panel." },
      { id: "m4-pre-4", text: 'Co-Facilitator ("Remote Advocate") assigned to monitor Google Meet chat, raised hands, and troubleshooting requests.' }
    ],
    closingChecklist: [
      { id: "close-1", text: "Remind participants of the Traffic-Light Data Rule (Green/Amber/Red) and Human-in-the-Loop verification before sending external or high-stakes outputs." },
      { id: "close-2", text: "Confirm both follow-up links (Gemini Enterprise Learning Hub and Google Skills) are pasted in Meet chat and linked in the Workshop Hub Doc." },
      { id: "close-3", text: "Share where to go for internal IT / license support or internal AI policy questions (insert your company's internal channel/URL)." },
      { id: "close-4", text: "Thank participants and end on time at 02:00." }
    ]
  },

  sandboxFiles: {
    module2Notes: {
      title: "Workshop Sandbox - Module 2 (Template)",
      filename: "module-2-q3-onboarding-sync-notes.txt",
      mimeType: "text/plain;charset=utf-8",
      content: `Q3 Customer Onboarding Portal Revamp: Cross-Functional Sync (Raw Notes)
Date: Tuesday, Oct 14 | Attendees: Maya (Product), Liam (IT/Platform), Sofia (Ops), David (Legal/Compliance), Priya (Comms & Training), Ben (Support Lead). Marcus (VP Ops) couldn't join and needs an update!

- Quick recap: Launch target is still Nov 18 for pilot group (approx 150 enterprise accounts), full rollout Dec 2. Wait: Liam flagged that SSO migration for legacy accounts is taking longer than expected. Might slip by 1 week if identity team doesn't clear the backlog by Oct 24.
- DECISION: Keep Nov 18 pilot date ONLY for new/cloud-native accounts (no legacy SSO dependency). Legacy accounts move to Dec 2 wave. Everyone agreed on this split.
- Sofia asked about Ops readiness: support agents haven't seen the new dashboard yet. Need a 30-min training deck + FAQ before Nov 10. Priya owns creating the quick-start guide and FAQ; Ben will schedule the two live training sessions for Support (morning & afternoon slots).
- David (Legal) raised a flag on the updated Terms & Consent checkbox in Step 2 of onboarding. Current copy says "data may be shared with partners", which needs to be narrowed to "authorized service providers only" to match our 2026 privacy standard. David will send approved redline text to Maya by Friday Oct 17. Maya needs to hand it to frontend dev (ticket #ONB-412) by Monday Oct 20.
- Budget / Vendor note: External UX agency (Northstar) sent final invoice ($14,500). Sofia to verify deliverables against SOW and approve in procurement system by Oct 22.
- Open question: Do we need an automated welcome email triggered on Day 1, or wait until Day 3 after account setup? Priya thinks Day 1 gets higher open rates; Ben says Day 1 causes confusion if IT provisioning isn't finished yet. -> Parking lot for Friday's UX review, Maya to make the final call by Oct 21.
- IT / Security check: Liam confirmed penetration test passed with zero critical findings! Only 2 low-severity UI items (session timeout banner wording), which will be patched in next Tuesday's sprint (Oct 21).
- Marketing / Comms: Priya asked if we are sending an external press release? Maya: NO press release for the Nov 18 pilot (internal customer success announcement only). Full customer newsletter goes out Dec 2.
- Misc: Someone needs to update the executive dashboard in Sheets with the revised Nov 18 / Dec 2 split dates. Sofia volunteered to update it by end of day Thursday Oct 16.
- Next sync: Tuesday Oct 21 at 10:00 AM.`
    },

    module4DocA: {
      title: "Doc A - Q3 Onboarding Portal Rollout - Initial Plan",
      filename: "Doc-A-Q3-Onboarding-Portal-Rollout-Initial-Plan.txt",
      mimeType: "text/plain;charset=utf-8",
      content: `Q3 Onboarding Portal Rollout: Initial Project Plan
Date: May 15, 2026 | Owner: HR Operations & People Enablement
Status: Approved Baseline

1. Objective & Scope
Launch a unified digital onboarding portal to standardize Day-1 through Day-90 experiences for 450 expected Q3 new hires across all 4 global regions (EMEA, North America, APAC, and LATAM).

2. Selected Vendor & Budget
- Vendor: BrightPath Learning (SaaS)
- Total Approved Budget: $60,000 ($48,000 annual enterprise license + $12,000 implementation and setup).
- Approval Threshold: Within the $65,000 departmental sign-off limit; no executive finance escalation required.

3. Timeline & Key Milestones
- June 15: Final contract signature
- July 1 – July 15: User Acceptance Testing (UAT) & standard Single Sign-On (SSO) setup
- August 15: Global Go-Live across all 4 regions

4. Resourcing, Security & Support
- Training & Change Management: Delivered 100% by the internal HR Ops team (no external contractor budget needed).
- Security: Standard SSO integration; vendor confirmed SOC 2 Type II compliance during RFP.
- Support SLA: Plan assumes 24/7 global live support for new hires and HR admins across all time zones.`
    },

    module4DocB: {
      title: "Doc B - Q3 Onboarding Portal Rollout - Updated Vendor & Risk Review",
      filename: "Doc-B-Q3-Onboarding-Portal-Rollout-Updated-Vendor-Risk-Review.txt",
      mimeType: "text/plain;charset=utf-8",
      content: `Q3 Onboarding Portal Rollout: Updated Vendor & Risk Review
Date: July 8, 2026 | Owner: Program Management Office (PMO) & IT Security
Status: Amber / Action Required

1. Revised Scope & Timeline
- Go-Live Delayed by 4 Weeks: Target launch moved from August 15 to September 15, 2026 due to SSO configuration delays and missing regional translations.
- Scope Reduction (Phase 1): Phase 1 will now launch only in EMEA and North America (320 new hires). APAC and LATAM (130 new hires) are deferred to Q4 because Japanese, Spanish, and Portuguese localization will not be ready in time.

2. Updated Budget Impact
- BrightPath License Increase: Annual license rose from $48,000 to $54,000 (+$6,000 for mandatory enterprise SSO/SCIM API add-on).
- Setup & Localization: Increased from $12,000 to $18,000.
- New Total Vendor Cost: $72,000 (+$12,000 / +20% over initial plan). Because this exceeds the $65,000 departmental limit, VP Finance sign-off is now required.

3. Key Risks & Gaps
- Security Blocker (High): BrightPath's current SOC 2 Type II certificate expires July 31, 2026. Renewal audit is still in progress; IT Security will block production launch until the renewed attestation is received.
- HR Ops Capacity Gap (Medium): Internal HR Ops capacity has dropped by 30% due to a parallel ERP migration. PMO recommends $8,000 for temporary external enablement support (currently unfunded).
- Support SLA Mismatch (Medium): Updated vendor order form only includes 08:00–18:00 EST support, leaving EMEA mornings and future APAC hours uncovered unless an upgrade tier is purchased.`
    },

    module4Csv: {
      title: "Q3 Onboarding Rollout - Budget & Readiness Tracker",
      filename: "Q3-Onboarding-Rollout-Budget-Readiness-Tracker.csv",
      mimeType: "text/csv;charset=utf-8",
      content: `Item_ID,Category,Region,Planned_Budget_USD,Actual_Spend_USD,Completion_Pct,Status,Owner
ONB-01,Software & Licensing,Global,48000,54000,100%,Completed,M. Chen
ONB-02,Software & Licensing,EMEA,4000,4000,100%,Completed,M. Chen
ONB-03,Software & Licensing,North America,4000,3800,100%,Completed,M. Chen
ONB-04,Software & Licensing,APAC,3000,0,0%,Deferred,M. Chen
ONB-05,Localization & Content,EMEA,5000,7500,80%,In Progress,S. Patel
ONB-06,Localization & Content,North America,2000,2000,100%,Completed,S. Patel
ONB-07,Localization & Content,APAC,4500,1200,25%,On Hold,S. Patel
ONB-08,Localization & Content,LATAM,4000,900,20%,On Hold,S. Patel
ONB-09,Localization & Content,Global,2500,3100,90%,In Progress,S. Patel
ONB-10,Security & IT Integration,Global,6000,9200,75%,At Risk,D. Okafor
ONB-11,Security & IT Integration,Global,3000,4500,60%,At Risk,D. Okafor
ONB-12,Security & IT Integration,EMEA,2500,2500,100%,Completed,D. Okafor
ONB-13,Security & IT Integration,North America,2000,1900,100%,Completed,D. Okafor
ONB-14,Training & Change Mgmt,EMEA,3000,2800,85%,In Progress,L. Gomez
ONB-15,Training & Change Mgmt,North America,3000,2600,90%,In Progress,L. Gomez
ONB-16,Training & Change Mgmt,Global,4000,6500,50%,At Risk,L. Gomez
ONB-17,Training & Change Mgmt,APAC,2500,0,0%,Deferred,L. Gomez
ONB-18,Training & Change Mgmt,LATAM,2000,0,0%,Deferred,L. Gomez`
    }
  },

  module3Scenarios: [
    {
      id: 1,
      shortTitle: "Summarizing a public competitor press release",
      text: "You paste a competitor's public press release into Gemini in Docs and ask for 5 bullet points summarizing their new product announcement for an internal team meeting.",
      answer: "green",
      ratingLabel: "🟢 Green: Allowed",
      rationale: "The press release is already public information, so there is no confidentiality or classification risk. You should still skim the 5 bullets to ensure Gemini didn't misstate a date or figure before sharing with your team."
    },
    {
      id: 2,
      shortTitle: "Pasting a service account password & API key to debug",
      text: "An internal automation script is failing, so you paste your service account password and API key into Gemini to ask it to spot the configuration error.",
      answer: "red",
      ratingLabel: "🔴 Red: Do Not Entrust",
      rationale: "Credentials, passwords, and API keys are strictly prohibited secrets that must never be entered into any AI prompt. Even in an enterprise boundary, pasting secrets violates security policy and risks exposing them in prompt history or shared logs. Always redact credentials first."
    },
    {
      id: 3,
      shortTitle: "Drafting a project status from team Drive plans & metrics",
      text: "You ask Gemini in Docs to draft a weekly project status update using internal project plans and delivery metrics stored in your team's shared Google Drive folder.",
      answer: "amber",
      ratingLabel: "🟡 Amber: Allowed with Care",
      rationale: "Internal project plans and metrics are allowed in Gemini Enterprise because data stays within the company and respects Drive permissions. However, you must verify every metric against the source and confirm that everyone on the receiving Doc or email is authorized to see those plans."
    },
    {
      id: 4,
      shortTitle: "Analyzing an HR spreadsheet with salaries, medical notes & IDs",
      text: "You export an HR spreadsheet containing employee names, salaries, medical leave notes, and national ID numbers, and ask Gemini in Sheets to summarize department pay trends.",
      answer: "red",
      ratingLabel: "🔴 Red: Do Not Entrust",
      rationale: "Sensitive personal identifiable information (PII), especially compensation, medical leave, and national IDs, is strictly restricted under corporate privacy and HR policies. Never upload or prompt Gemini with regulated HR or health records; use approved HR analytics tools instead."
    },
    {
      id: 5,
      shortTitle: "Translating/summarizing an export-controlled (ITAR) spec",
      text: "You open a technical specification marked as export-controlled (ITAR) and ask Gemini to translate the summary section into plain English for a colleague.",
      answer: "red",
      ratingLabel: "🔴 Red: Do Not Entrust",
      rationale: "Export-controlled, ITAR, and defense-regulated data is strictly barred from general AI tools due to legal and national-security compliance rules. Do not reference, upload, or summarize export-controlled material in Gemini Enterprise unless explicitly authorized by Compliance in a dedicated environment."
    },
    {
      id: 6,
      shortTitle: "Drafting a Gmail reply on Q3 budget reallocations & staffing",
      text: "You use Gemini in Gmail to draft a reply summarizing internal Q3 budget reallocations and staffing priorities on a cross-department email thread.",
      answer: "amber",
      ratingLabel: "🟡 Amber: Allowed with Care",
      rationale: "Internal budget and staffing discussions are business-sensitive rather than strictly prohibited, so Gemini Enterprise can help you draft the reply. Before clicking Send, verify all financial figures for accuracy and double-check the To/CC list so sensitive priorities aren't sent to the wrong audience."
    }
  ],

  module5BuilderPresets: [
    {
      id: "ex1",
      label: "Example 1: Office Move Email",
      role: "Act as an internal project coordinator.",
      context: "Our floor-2 team move is pushed back by two weeks (from May 5 to May 19) due to IT network testing. The audience is 40 employees who already packed some boxes.",
      task: "Draft a reassurance email explaining the new date, why it's happening, and that their current desks remain available.",
      format: "Keep it under 150 words, empathetic and clear tone, with a 3-bullet 'What You Need to Do' section at the end."
    },
    {
      id: "ex2",
      label: "Example 2: Executive Brief",
      role: "You are a business analyst preparing a briefing.",
      context: "My director missed a 45-minute quarterly vendor review and needs to know if we are on track before tomorrow's leadership call. Here are my rough notes: [paste non-sensitive notes].",
      task: "Extract the key decisions, open risks, and items requiring director approval.",
      format: "Use three short headings (Decisions, Risks, Needed Approvals), bullet points only, maximum 120 words, and highlight any unresolved items."
    },
    {
      id: "ex3",
      label: "Example 3: Onboarding Checklist",
      role: "Act as a welcoming team lead.",
      context: "A new non-technical marketing coordinator is joining our hybrid team next Monday. They will work mostly in Google Workspace (Docs, Gmail, Drive) and attend weekly team standups.",
      task: "Create a practical Week 1 onboarding checklist covering key people to meet, tools to set up, and first small wins.",
      format: "Present it as a day-by-day table (Day 1 to Day 5) with columns for Day, Focus Area, and Action Item. Keep each item under 12 words."
    },
    {
      id: "fallback",
      label: "Fallback: Lunch-and-Learn Update",
      role: "Act as a helpful team coordinator.",
      context: "I need to send a quick update to my cross-functional team (12 people) because the monthly team lunch-and-learn is moving from Thursday at 12:00 PM to Friday at 12:30 PM in Room B2 / Google Meet, and the topic is changing from 'Q3 Goals' to 'Tips for Organizing Shared Drive Folders.'",
      task: "Write a clear, friendly update email communicating the new time, location, and updated topic.",
      format: "Include a clear subject line, keep the email under 100 words, and bold the new date, time, and location."
    }
  ],

  module5FollowUps: [
    "Shorten this by half while keeping the key dates.",
    "Rewrite this in a more collaborative, less formal tone.",
    "Format the action items as a 3-column table: Owner, Action, Due Date.",
    "Give me 3 alternative subject lines."
  ],

  faqs: [
    {
      q: "How do I know if my data is safe in Gemini Enterprise vs. free public AI tools?",
      a: "With your corporate Gemini Enterprise / Google Workspace license, prompts and Workspace data stay within your organization's boundary, respect your existing Drive/Workspace access permissions, and are not used to train public models. Still, always follow our internal data classification rules (Green / Amber / Red from Module 3) and never paste restricted or regulated data (e.g., export-controlled data, passwords, sensitive HR/medical PII)."
    },
    {
      q: "Can Gemini see files in Google Drive that I don't have access to?",
      a: "No. Gemini respects existing Workspace and Drive permissions. It can only reference files you already have permission to view."
    },
    {
      q: "What if Gemini gives me a confident answer that turns out to be wrong?",
      a: 'AI models can still make mistakes or invent details ("hallucinate"). Always apply the Human-in-the-Loop rule: verify numbers, dates, policy claims, and external commitments against the source document before sharing.'
    },
    {
      q: "I don't have time for a long course. Where should I start after today?",
      a: "Pick one repetitive weekly task (like summarizing a meeting note or drafting a status email), bookmark the 4-part formula, and explore the Prompt Guide in the Gemini Enterprise Learning Hub or a short AI Boost Bite on Google Skills."
    },
    {
      q: "Who do I contact if Gemini isn't showing up in my Docs, Gmail, or Sheets?",
      a: "First, confirm you are signed into your corporate Google Workspace account (not a personal Gmail). If the Gemini icon still doesn't appear, contact your internal IT / Workspace support team (facilitator: insert local IT helpdesk link/email)."
    }
  ]
};
