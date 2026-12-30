(() => {
  const STORE = "briefready-demo-v1";
  const roles = {
    client: { name: "Maya Chen", title: "Independent founder", icon: "✳", nav: [["home","⌂","Overview"],["brief","▤","Create / update brief"],["projects","▦","Your projects"],["timeline","◷","Timeline"],["messages","◌","Messages"],["ratings","☆","Ratings"]] },
    freelancer: { name: "Alex Rivera", title: "Product designer", icon: "◈", nav: [["home","⌂","Overview"],["description","◎","Description"],["roadmap","↗","Roadmap"],["messages","◌","Messages"],["ratings","☆","Ratings"],["portfolio","▣","Portfolio"],["requests","↙","Client requests"],["submit","↑","Submit project"]] },
    admin: { name: "Jordan Lee", title: "Workspace admin", icon: "⌘", nav: [["admin","▦","Overview"],["verification","✓","Freelancer requests"]] }
  };
  const starter = {
    role: null,
    theme: "light",
    route: "home",
    names: {},
    project: {
      id: "sample-project",
      name: "Fieldnotes — a calmer planning app",
      client: "Maya Chen",
      freelancer: "Alex Rivera",
      status: "In progress",
      budget: 2400,
      deadline: "2027-03-18",
      progress: 42,
      stages: [
        { name: "Project initiation", progress: 100, deadline: "2027-01-12" },
        { name: "Frontend development", progress: 68, deadline: "2027-01-28" },
        { name: "API integration", progress: 35, deadline: "2027-02-12" },
        { name: "Testing & final delivery", progress: 0, deadline: "2027-03-18" }
      ]
    },
    requests: [{ id: "request-1", title: "Fieldnotes — a calmer planning app", client: "Maya Chen", budget: 2400, deadline: "2027-03-18", skills: "Product design, React, accessibility", status: "Pending" }],
    brief: null,
    messages: [{ from: "Maya Chen", text: "Excited to get started. Could we keep the first release focused on the weekly planner?", time: "10:42" }],
    reviews: [{ name: "Maya Chen", project: "Fieldnotes", rating: 5, text: "Thoughtful collaboration and a clear handoff." }],
    name: null,
    portfolio: { role: "Product designer", bio: "I turn complex workflows into calm, useful digital products.", skills: "Product design, prototyping, React, accessibility", project: "Fieldnotes — a calmer planning app" }
  };
  let state = loadState();
  let selectedRole = state.role || "client";
  let selectedProject = state.project.id;
  let selectedConversation = "Maya Chen";
  let attachedFiles = [];
  let recognition;
  let recording = false;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null");
      return saved ? { ...structuredClone(starter), ...saved, project: { ...structuredClone(starter.project), ...(saved.project || {}) } } : structuredClone(starter);
    } catch (error) {
      console.error("Could not load the saved BriefReady demo data.", error);
      return structuredClone(starter);
    }
  }
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); }
    catch (error) { toast("Your browser could not save this change. Check available storage and try again."); console.error(error); }
  }
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
  const initials = value => String(value || "BR").split(/\s+/).slice(0,2).map(part => part[0] || "").join("").toUpperCase();
  const fmtDate = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { month:"short", day:"numeric" }) : "Not set";
  function toast(message) {
    let region = document.querySelector(".toast-region");
    if (!region) { region = document.createElement("div"); region.className = "toast-region"; document.body.append(region); }
    const item = document.createElement("div");
    item.className = "toast"; item.textContent = message; region.append(item);
    setTimeout(() => item.remove(), 3400);
  }
  function setRoute(route) { state.route = route; persist(); render(); window.scrollTo({ top:0, behavior:"smooth" }); }
  function setRole(role) {
    if (state.role && state.name) state.names[state.role] = state.name;
    state.role = role;
    state.name = state.names[role] || null;
    selectedRole = role;
    state.route = role === "admin" ? "admin" : "home";
    persist(); render();
  }
  function person() {
    const currentRole = state.role || "client";
    return { ...roles[currentRole], name: state.names[currentRole] || state.name || roles[currentRole].name };
  }
  function titleFor(route) {
    for (const [key, item] of Object.entries(roles)) {
      const found = item.nav.find(entry => entry[0] === route);
      if (found && key === state.role) return found[2];
    }
    return route === "brief" ? "Project brief" : route === "settings" ? "Profile & settings" : "Overview";
  }
  function navItem(route, icon, label) {
    return `<button class="nav-item ${state.route === route ? "active" : ""}" data-route="${route}"><span class="nav-icon">${icon}</span>${esc(label)}</button>`;
  }
  function header() {
    const who = person();
    return `<header class="topbar"><button class="brand" data-route="home" aria-label="BriefReady home"><span class="brand-mark">b.</span> briefready</button><div class="top-actions"><button class="icon-button mobile-menu" data-action="mobile-menu" aria-label="Toggle navigation">☰</button><button class="top-button" data-action="notifications">Notifications <span aria-hidden="true">·</span></button><button class="top-button currency" data-action="currency">USD⌄</button><button class="avatar" data-action="logout" aria-label="Switch role or sign out" title="Switch role / sign out">${esc(initials(who.name))}</button></div></header>`;
  }
  function rails() {
    const who = person();
    const info = roles[state.role];
    const nav = info.nav.map(row => navItem(...row)).join("");
    const right = state.role === "admin"
      ? `<p class="rail-label">APPEARANCE</p>${themePicker()}`
      : `<p class="rail-label">YOUR SPACE</p><button class="right-link" data-route="settings"><span class="avatar">${esc(initials(who.name))}</span> &nbsp; Profile & settings</button>${state.role === "freelancer" ? `<button class="right-link" data-route="portfolio">▣ &nbsp; Portfolio</button><button class="right-link" data-route="requests">↙ &nbsp; Client requests</button>` : `<button class="right-link" data-route="projects">▦ &nbsp; Your projects</button>`}<div class="rail-divider"></div><p class="rail-label">APPEARANCE</p>${themePicker()}`;
    return `<aside class="left-rail" id="left-rail"><p class="rail-label">${esc(state.role.toUpperCase())} WORKSPACE</p><nav class="nav-list">${nav}</nav><div class="rail-divider"></div><div class="rail-card"><strong>One clear brief changes everything.</strong><p>Keep the plan honest, editable, and easy to share.</p></div></aside><main class="workspace-main">${view()}</main><aside class="right-rail"><div class="right-profile"><span class="avatar">${esc(initials(who.name))}</span><div><div class="profile-name">${esc(who.name)}</div><div class="profile-role">${esc(who.title)}</div></div></div>${right}<div class="demo-note"><strong>Demo workspace</strong><br>Changes stay in this browser. No real accounts, uploads, or messages are sent.</div><button class="right-link" data-action="logout">↪ &nbsp; Switch role / sign out</button></aside>`;
  }
  function themePicker() {
    return `<div class="theme-choice"><button data-theme="light" class="${state.theme === "light" ? "selected" : ""}">☼ Light</button><button data-theme="dark" class="${state.theme === "dark" ? "selected" : ""}">◐ Dark</button></div>`;
  }
  function pageHeader(eyebrow, heading, subtitle, action = "") {
    return `<div class="section-heading"><div><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(heading)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>${action}</div>`;
  }
  function composer() {
    return `<div class="composer"><textarea id="idea-input" placeholder="${state.role === "client" ? "Tell us what you have in mind. It doesn’t need to be perfect yet." : "Describe your idea, project or the work you want to bring to life..."}" aria-label="Describe your project idea"></textarea><div class="file-list" id="file-list"></div><div class="composer-bottom"><div class="composer-tools"><label class="icon-button" for="file-picker" title="Choose project files">＋</label><input class="file-input" id="file-picker" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.ppt,.pptx,.txt,.csv,.xlsx,.zip"><button class="icon-button" data-action="voice" title="Voice input">${recording ? "■" : "◖"}</button></div><button class="button" data-action="analyze">Analyze &amp; Send <span>↗</span></button></div></div><p class="voice-note" id="voice-note">A first thought is enough. Drafts stay here; browser voice services may process spoken input.</p>`;
  }
  function homeView() {
    const brief = state.brief;
    return `<section class="home-view"><p class="eyebrow home-topline">${state.role === "client" ? "CLIENT WORKSPACE" : "FREELANCER WORKSPACE"} &nbsp;·&nbsp; A BETTER START</p><h1>What are you building<br>today?</h1><p class="subheading">${state.role === "client" ? "Turn your idea into a clear brief, then find the right person to build it." : "Your next project starts with a clearer idea."}</p>${composer()}${brief ? `<div class="analysis-panel"><p class="eyebrow">YOUR LATEST DRAFT · ${brief.completeness}% COMPLETE</p><h3>${esc(brief.title)}</h3><p>${esc(brief.summary)}</p><div class="analysis-tags"><span class="tag">${esc(brief.category)}</span><span class="tag soft">${esc(brief.skills)}</span></div><button class="button small" data-route="brief">Open &amp; edit full brief</button></div>` : ""}</section>`;
  }
  function completeness(brief) {
    const fields = [brief.title, brief.summary, brief.category, brief.deliverables, brief.deadline, brief.budget];
    return Math.round(fields.filter(item => String(item || "").trim()).length / fields.length * 100);
  }
  function briefView() {
    if (!state.brief) return `${pageHeader("PROJECT BRIEF", "Start with the idea", "Write a few lines on your overview page and we’ll shape a draft together.")}<div class="panel empty-state">No brief yet. Start with a thought — it doesn’t need to be polished.<br><br><button class="button small" data-route="home">Write an idea</button></div>`;
    const b = state.brief; const pct = completeness(b);
    return `${pageHeader("EDITABLE PROJECT BRIEF", "Make the brief yours", "This is a locally generated starting point. Review every detail before sharing it.")}<div class="completeness"><div class="completeness-ring">${pct}%</div><div><strong>Brief completeness</strong><div class="row-meta">Based on 6 core details filled in by you.</div></div></div><form id="brief-form"><div class="brief-card"><h3>Project overview</h3><div class="form-grid"><div class="field full"><label for="brief-title">Project name</label><input id="brief-title" name="title" value="${esc(b.title)}" required></div><div class="field full"><label for="brief-summary">What are you building?</label><textarea id="brief-summary" name="summary">${esc(b.summary)}</textarea></div><div class="field"><label for="brief-category">Project category</label><input id="brief-category" name="category" value="${esc(b.category)}"></div><div class="field"><label for="brief-skills">Skills / requirements</label><input id="brief-skills" name="skills" value="${esc(b.skills)}"></div><div class="field full"><label for="brief-deliverables">Expected deliverables</label><textarea id="brief-deliverables" name="deliverables">${esc(b.deliverables)}</textarea></div><div class="field"><label for="brief-deadline">Target deadline</label><input id="brief-deadline" type="date" name="deadline" value="${esc(b.deadline)}"></div><div class="field"><label for="brief-budget">Budget (USD)</label><input id="brief-budget" name="budget" inputmode="decimal" value="${esc(b.budget)}"></div></div></div><div class="notice">This prototype does not connect to an AI service or publish your brief. The draft is created from your words and saved only in this browser.</div><div class="field-actions"><button class="button" type="submit">Save brief</button><button class="button light" type="button" data-route="home">Back to overview</button></div></form>`;
  }
  function stageRows(project = state.project) {
    return `<div class="timeline">${project.stages.map((stage, index) => `<div class="stage-row ${stage.progress >= 100 ? "done" : ""}"><div class="stage-dot">${stage.progress >= 100 ? "✓" : index + 1}</div><div><div class="stage-title">${esc(stage.name)}</div><div class="stage-meta">Target ${fmtDate(stage.deadline)} · ${stage.progress >= 100 ? "Complete" : stage.progress ? "In progress" : "Not started"}</div><div class="progress"><span style="width:${Math.max(0,Math.min(100,Number(stage.progress)||0))}%"></span></div></div><div class="stage-percent">${Math.max(0,Math.min(100,Number(stage.progress)||0))}%</div></div>`).join("")}</div>`;
  }
  function overviewView() {
    const p = state.project;
    if (state.role === "client") return `${pageHeader("YOUR WORKSPACE", "A clearer start, a better finish.", "Create a brief from your idea, then keep your project moving.", `<button class="button small" data-route="home">＋ New idea</button>`)}<div class="stats-grid"><div class="stat-card"><div class="micro-label">YOUR PROJECTS</div><div class="stat-value">1</div><div class="stat-label">In this demo workspace</div></div><div class="stat-card"><div class="micro-label">IN PROGRESS</div><div class="stat-value">${p.progress}%</div><div class="stat-label">Shared project progress</div></div><div class="stat-card"><div class="micro-label">NEXT MILESTONE</div><div class="stat-value" style="font-size:18px">${esc(p.stages.find(s => s.progress < 100)?.name || "Complete")}</div><div class="stat-label">${fmtDate(p.stages.find(s => s.progress < 100)?.deadline)}</div></div><div class="stat-card"><div class="micro-label">BRIEF STATUS</div><div class="stat-value" style="font-size:18px">${state.brief ? `${completeness(state.brief)}% ready` : "Not started"}</div><div class="stat-label">Review details before sharing</div></div></div><div class="content-grid"><section class="panel"><p class="eyebrow">PROJECT IN MOTION</p><h3>${esc(p.name)}</h3><p>Your freelancer shares stage progress here. Internal work files are not shown in the client view.</p>${stageRows()}<button class="button light small" data-route="timeline">See full timeline</button></section><section class="panel"><p class="eyebrow">RECENT ACTIVITY</p><h3>Small steps, made visible.</h3><div class="list-row"><div><div class="row-title">Frontend development updated</div><div class="row-meta">Progress shared with you</div></div><span class="status live">${p.progress}%</span></div><div class="list-row"><div><div class="row-title">${state.brief ? "Brief draft saved" : "Create your first brief"}</div><div class="row-meta">${state.brief ? "Saved in this browser" : "Start with one sentence"}</div></div><button class="quiet-button" data-route="${state.brief ? "brief" : "home"}">${state.brief ? "Open" : "Start"}</button></div></section></div>`;
    if (state.role === "admin") return adminView();
    return `${pageHeader("YOUR WORKSPACE", "Good work, in clear steps.", "The shared project plan is in one place. Keep the next action visible.")}<div class="stats-grid"><div class="stat-card"><div class="micro-label">ACTIVE PROJECT</div><div class="stat-value">01</div><div class="stat-label">Current demo workspace</div></div><div class="stat-card"><div class="micro-label">PROGRESS</div><div class="stat-value">${p.progress}%</div><div class="stat-label">Across this project</div></div><div class="stat-card"><div class="micro-label">DUE NEXT</div><div class="stat-value" style="font-size:18px">${fmtDate(p.deadline)}</div><div class="stat-label">Target delivery</div></div><div class="stat-card"><div class="micro-label">REQUESTS</div><div class="stat-value">${state.requests.filter(r => r.status === "Pending").length}</div><div class="stat-label">Awaiting your decision</div></div></div><div class="content-grid"><section class="panel"><p class="eyebrow">CURRENT PROJECT</p><h3>${esc(p.name)}</h3><p>Client · ${esc(p.client)} &nbsp; / &nbsp; Target ${fmtDate(p.deadline)}</p>${stageRows()}<button class="button light small" data-route="roadmap">Edit project roadmap</button></section><section class="panel"><p class="eyebrow">UP NEXT</p><h3>Keep the work moving.</h3><div class="list-row"><div><div class="row-title">Review incoming requests</div><div class="row-meta">Make sure the scope feels clear</div></div><button class="quiet-button" data-route="requests">Open</button></div><div class="list-row"><div><div class="row-title">Share a project update</div><div class="row-meta">Your progress is visible to the client</div></div><button class="quiet-button" data-route="roadmap">Update</button></div></section></div>`;
  }
  function roadmapView() {
    const p = state.project;
    const editor = state.role === "freelancer" ? `<form id="stage-form" class="panel"><p class="eyebrow">UPDATE PROGRESS</p><h3>Keep the timeline current</h3><div class="form-grid"><div class="field"><label for="stage-select">Project stage</label><select id="stage-select">${p.stages.map((s,i) => `<option value="${i}">${esc(s.name)}</option>`).join("")}</select></div><div class="field"><label for="stage-progress">Completion · %</label><input id="stage-progress" type="number" min="0" max="100" value="${p.stages[1]?.progress ?? 0}"></div><div class="field"><label for="stage-deadline">Target date</label><input id="stage-deadline" type="date" value="${esc(p.stages[1]?.deadline || p.deadline)}"></div><div class="field"><label for="stage-name">Stage name</label><input id="stage-name" placeholder="Optional rename"></div></div><div class="field-actions"><button class="button small">Save stage update</button><button class="button light small" type="button" data-action="add-stage">＋ Add a stage</button></div></form>` : `<div class="notice">This timeline shows approved progress only. Freelancer source files and internal uploads stay private.</div>`;
    return `${pageHeader("SHARED PROJECT PLAN", "Roadmap", "One timeline powers both the freelancer view and the client progress view.")}<div class="panel"><div class="section-heading"><div><p class="eyebrow">${esc(p.status.toUpperCase())}</p><h3>${esc(p.name)}</h3><p>Client ${esc(p.client)} · ${esc(p.progress)}% complete · Due ${fmtDate(p.deadline)}</p></div>${state.role === "freelancer" ? `<button class="button small" data-route="submit">Submit work ↗</button>` : ""}</div>${stageRows()}</div>${editor}`;
  }
  function projectsView() {
    const p = state.project;
    return `${pageHeader("PROJECTS", "Work with a little more clarity.", "The same project data powers your overview and timeline.", `<button class="button small" data-route="home">＋ Create a brief</button>`)}<div class="project-grid"><article class="project-card" data-route="timeline"><span class="status live">${esc(p.status)}</span><h3>${esc(p.name)}</h3><p>${state.role === "client" ? `Freelancer · ${esc(p.freelancer)}` : `Client · ${esc(p.client)}`}</p><div class="progress"><span style="width:${p.progress}%"></span></div><div class="project-meta"><span>${p.progress}% complete</span><span>Due ${fmtDate(p.deadline)}</span></div><div class="project-meta"><span>Budget · $${esc(p.budget)}</span><span>Updated today</span></div></article><article class="project-card" data-route="brief"><span class="status pending">${state.brief ? "Draft brief" : "Start here"}</span><h3>${esc(state.brief?.title || "Your next good idea")}</h3><p>${esc(state.brief?.summary || "Turn a rough thought into a structured, editable brief.")}</p><div class="project-meta"><span>${state.brief ? `${completeness(state.brief)}% complete` : "No brief yet"}</span><span>Open brief →</span></div></article></div>`;
  }
  function requestsView() {
    return `${pageHeader("INCOMING WORK", "Client requests", "Review the scope and decide whether this project is a fit.")}<div class="panel">${state.requests.map(req => `<div class="admin-request"><div><span class="status ${req.status.toLowerCase()}">${esc(req.status)}</span><h3 style="margin:11px 0 5px">${esc(req.title)}</h3><p>From ${esc(req.client)} · Budget $${esc(req.budget)} · Target ${fmtDate(req.deadline)}</p><p><strong>Skills:</strong> ${esc(req.skills)}</p><p><strong>Scope check:</strong> Review final deliverables and milestones with the client before starting.</p></div><div class="inline-actions">${req.status === "Pending" ? `<button class="button small" data-request="${esc(req.id)}" data-choice="accepted">Accept request</button><button class="button light small" data-request="${esc(req.id)}" data-choice="declined">Decline</button>` : ""}</div></div>`).join("") || `<div class="empty-state">No client requests at the moment.</div>`}</div>`;
  }
  function messagesView() {
    const active = state.messages.filter(m => m.from === selectedConversation || m.from === "You");
    return `${pageHeader("MESSAGES", "A good handoff starts with a conversation.", "Demo messages stay on this device and are not sent to anyone.")}<div class="message-layout"><div class="conversation-list"><p class="eyebrow">CONVERSATIONS</p><button class="conversation active" data-conversation="Maya Chen"><strong>Maya Chen</strong><br><small>Fieldnotes · project chat</small></button><button class="conversation" data-conversation="Project notes"><strong>Project notes</strong><br><small>Private demo thread</small></button></div><section class="chat-panel"><div class="chat-messages">${active.map(m => `<div class="bubble ${m.from === "You" ? "mine" : ""}">${esc(m.text)}<time>${esc(m.time || "Just now")}</time></div>`).join("")}${active.length ? "" : `<div class="empty-state">No messages in this thread yet.</div>`}</div><form id="message-form" class="message-entry"><input name="message" placeholder="Write a message..." aria-label="Write a message" required><button class="button small">Send</button></form></section></div>`;
  }
  function ratingsView() {
    const avg = state.reviews.length ? (state.reviews.reduce((sum,r) => sum + Number(r.rating),0) / state.reviews.length).toFixed(1) : "—";
    return `${pageHeader("FEEDBACK", "Good work deserves to be seen.", "Ratings are saved locally in this browser demo.")}<div class="stats-grid"><div class="stat-card"><div class="micro-label">AVERAGE RATING</div><div class="stat-value">${avg} ★</div><div class="stat-label">Across visible reviews</div></div><div class="stat-card"><div class="micro-label">TOTAL REVIEWS</div><div class="stat-value">${state.reviews.length}</div><div class="stat-label">Saved in this browser</div></div></div><div class="panel"><p class="eyebrow">CLIENT NOTES</p>${state.reviews.map(r => `<div class="list-row"><div><div class="row-title">${"★".repeat(Number(r.rating))} &nbsp; ${esc(r.name)}</div><div class="row-meta">${esc(r.project)}</div><p style="margin:8px 0 0">${esc(r.text)}</p></div></div>`).join("")}</div>${state.role === "client" ? `<form id="review-form" class="panel"><h3>Leave a review</h3><div class="form-grid"><div class="field"><label for="review-rating">Rating</label><select id="review-rating" name="rating"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select></div><div class="field full"><label for="review-text">Your feedback</label><textarea id="review-text" name="text" required></textarea></div></div><div class="field-actions"><button class="button small">Save review</button></div></form>` : ""}`;
  }
  function profileView() {
    const profile = person();
    const freelancer = state.role === "freelancer";
    return `${pageHeader("PROFILE SETTINGS", "A little context goes a long way.", "Your profile stays in this browser. This demo does not create an account.")}<form id="profile-form" class="panel"><div class="form-grid"><div class="field"><label for="profile-name">Full name</label><input id="profile-name" name="name" value="${esc(profile.name)}" required></div><div class="field"><label for="profile-email">Email</label><input id="profile-email" type="email" name="email" value="${esc(profile.email || "hello@example.com")}"></div><div class="field"><label for="profile-title">Professional role</label><input id="profile-title" name="title" value="${esc(profile.title)}"></div>${freelancer ? `<div class="field"><label for="profile-skills">Skills</label><input id="profile-skills" name="skills" value="${esc(state.portfolio.skills)}"></div><div class="field full"><label for="profile-bio">Short introduction</label><textarea id="profile-bio" name="bio">${esc(state.portfolio.bio)}</textarea></div>` : `<div class="field"><label for="profile-company">Company / studio</label><input id="profile-company" name="company" value="${esc(state.company || "")}"></div><div class="field"><label for="profile-currency">Preferred currency</label><select id="profile-currency" name="currency"><option>USD</option><option>EUR</option><option>GBP</option><option>INR</option></select></div>`}</div><div class="field-actions"><button class="button">Save changes</button><button class="button light" type="button" data-action="reset-profile">Reset form</button></div></form><div class="notice">Password changes, email verification, account deletion, and sign-in are unavailable without a secure backend.</div>`;
  }
  function portfolioView() {
    const p = state.portfolio;
    return `${pageHeader("PORTFOLIO BUILDER", "Show the work behind the work.", "Edit your introduction and featured project. This preview is not published to a public URL.")}<form id="portfolio-form"><div class="panel"><p class="eyebrow">PROFILE INTRODUCTION</p><div class="form-grid"><div class="field"><label for="portfolio-role">Professional role</label><input id="portfolio-role" name="role" value="${esc(p.role)}"></div><div class="field"><label for="portfolio-skills">Skills</label><input id="portfolio-skills" name="skills" value="${esc(p.skills)}"></div><div class="field full"><label for="portfolio-bio">Professional summary</label><textarea id="portfolio-bio" name="bio">${esc(p.bio)}</textarea></div><div class="field full"><label for="portfolio-project">Featured project</label><input id="portfolio-project" name="project" value="${esc(p.project)}"></div></div><div class="field-actions"><button class="button">Save portfolio</button><button class="button light" type="button" data-action="preview-portfolio">Preview card</button></div></div><div id="portfolio-preview"></div></form>`;
  }
  function submitView() {
    return `${pageHeader("FINAL DELIVERY", "Ready to hand over?", "Mark the project as awaiting client approval. This demo records status locally.")}<div class="panel"><h3>${esc(state.project.name)}</h3><p>Current status: <span class="status ${state.project.status === "Awaiting approval" ? "awaiting" : "live"}">${esc(state.project.status)}</span></p><form id="submit-form"><div class="field"><label for="completion-note">Completion note</label><textarea id="completion-note" placeholder="Summarize what is included in the handoff..." required></textarea></div><div class="field-actions"><button class="button">Submit for approval</button></div></form>${state.project.status === "Awaiting approval" && state.role === "client" ? `<button class="button" data-action="approve-project">Approve final delivery</button><button class="button light" data-action="request-changes">Request changes</button>` : ""}</div>`;
  }
  function adminView() {
    const requests = state.requests;
    const pending = requests.filter(r => r.status === "Pending").length;
    const active = state.project.status === "In progress" ? 1 : 0;
    const done = state.project.status === "Completed" ? 1 : 0;
    const bars = state.project.stages.map((s,i) => `<div class="bar" style="height:${Math.max(8, Number(s.progress)||0)}%"><span>${esc(s.name.split(" ")[0])}</span></div>`).join("");
    return `${pageHeader("ADMINISTRATION", "A small view of this workspace.", "These numbers reflect the local demo data only.")}<div class="stats-grid"><div class="stat-card"><div class="micro-label">CLIENTS</div><div class="stat-value">1</div><div class="stat-label">Demo profile</div></div><div class="stat-card"><div class="micro-label">FREELANCERS</div><div class="stat-value">1</div><div class="stat-label">Demo profile</div></div><div class="stat-card"><div class="micro-label">ACTIVE PROJECTS</div><div class="stat-value">${active}</div><div class="stat-label">Based on project status</div></div><div class="stat-card"><div class="micro-label">PENDING REQUESTS</div><div class="stat-value">${pending}</div><div class="stat-label">In this workspace</div></div></div><div class="content-grid"><section class="panel"><p class="eyebrow">PROJECT DISTRIBUTION</p><h3>Stage completion</h3><p>Based on the shared project timeline.</p><div class="bar-chart">${bars}</div></section><section class="panel"><p class="eyebrow">PROJECT STATUS</p><h3>${esc(state.project.name)}</h3><div class="list-row"><span>Active</span><strong>${active}</strong></div><div class="list-row"><span>Completed</span><strong>${done}</strong></div><div class="list-row"><span>Awaiting review</span><strong>${state.project.status === "Awaiting approval" ? 1 : 0}</strong></div></section></div>`;
  }
  function verificationView() {
    return `${pageHeader("VERIFICATION", "Freelancer requests", "No identity documents are collected in this demo.")}<div class="panel"><div class="empty-state">There are no real freelancer applications to review. Account verification requires a secure backend and private document storage.</div></div>`;
  }
  function descriptionView() {
    const who = person();
    return `${pageHeader("FREELANCER PROFILE", "A thoughtful profile builds trust.", "A profile snapshot based on editable demo data.")}<div class="panel"><div class="right-profile"><span class="avatar" style="width:58px;height:58px;font-size:16px">${esc(initials(who.name))}</span><div><h3 style="margin:0">${esc(who.name)}</h3><div class="profile-role">${esc(who.title)}</div></div><span class="status pending">Demo · not verified</span></div><div class="rail-divider"></div><div class="content-grid"><div><p class="eyebrow">ABOUT</p><p>${esc(state.portfolio.bio)}</p><p><strong>Skills</strong><br>${esc(state.portfolio.skills)}</p></div><div><p class="eyebrow">WORKSPACE SNAPSHOT</p><p>Active projects · 1<br>Completed in demo · 0<br>Client rating · ${state.reviews.length ? "5.0 / 5" : "No ratings yet"}</p><button class="button light small" data-route="settings">Edit profile</button></div></div></div>`;
  }
  function view() {
    const route = state.route;
    if (route === "home") return homeView();
    if (route === "brief") return briefView();
    if (route === "timeline" || route === "roadmap") return roadmapView();
    if (route === "projects") return projectsView();
    if (route === "requests") return requestsView();
    if (route === "messages") return messagesView();
    if (route === "ratings") return ratingsView();
    if (route === "settings") return profileView();
    if (route === "portfolio") return portfolioView();
    if (route === "submit") return submitView();
    if (route === "description") return descriptionView();
    if (route === "verification") return verificationView();
    if (route === "admin") return adminView();
    return homeView();
  }
  function loginView() {
    const options = [["client","✳","Client","Bring an idea and shape a clear brief."],["freelancer","◈","Freelancer","Review requests and keep delivery on track."],["admin","⌘","Admin","See a workspace-level overview."]];
    return `<div class="login-screen"><section class="login-story"><a class="brand" href="#" data-action="noop"><span class="brand-mark">b.</span> briefready</a><div class="login-copy"><p class="eyebrow" style="color:var(--yellow)">GOOD WORK STARTS WITH CLARITY</p><h1>Make the first<br>step a better one.</h1><p>BriefReady turns half-formed ideas into thoughtful project plans — so clients and freelancers can begin on the same page.</p></div><p class="micro-label" style="color:#aaa99c;z-index:1">A LOCAL, SHAREABLE PRODUCT DEMO</p></section><section class="login-form-wrap"><div class="login-form"><p class="eyebrow">WELCOME TO BRIEFREADY</p><h2 style="margin-bottom:7px">Choose a workspace</h2><p class="subheading" style="font-size:13px">No password needed for this interactive demo.</p><div class="role-pick">${options.map(([id,icon,label,detail]) => `<button class="role-option ${selectedRole === id ? "selected" : ""}" data-pick-role="${id}"><span class="role-glyph">${icon}</span><span><strong>${label}</strong><small>${detail}</small></span></button>`).join("")}</div><button class="button dark full-width" data-action="enter">Enter as ${esc(selectedRole)}</button><p class="login-footnote">This is a demo, not secure authentication. Changes are stored only in your browser. Do not enter real personal, payment, or confidential information.</p></div></section></div>`;
  }
  function render() {
    document.body.classList.toggle("dark-mode", state.theme === "dark");
    const app = document.getElementById("app");
    if (!state.role) { app.innerHTML = loginView(); return; }
    app.innerHTML = `<div class="app-shell">${header()}<div class="workspace">${rails()}</div></div>`;
  }
  function draftFromIdea(idea) {
    const lower = idea.toLowerCase();
    const category = /shop|store|product|checkout/.test(lower) ? "E-commerce" : /app|mobile|dashboard|platform/.test(lower) ? "Digital product" : /brand|logo|visual|design/.test(lower) ? "Brand & design" : "Web project";
    const extracted = idea.trim().replace(/\s+/g, " ");
    const words = extracted.split(" ").filter(Boolean);
    const title = words.slice(0,7).join(" ").replace(/[.,!?;:]$/, "") || "Untitled project";
    const known = [...new Set((lower.match(/react|figma|wordpress|shopify|webflow|mobile|accessibility|api|payments?|booking|branding|logo|dashboard/g) || []).map(x => x[0].toUpperCase() + x.slice(1)))];
    return { title, summary: extracted, category, skills: known.join(", ") || "To be confirmed with your collaborator", deliverables: "", deadline: "", budget: "", completeness: 0 };
  }
  function analyze() {
    const input = document.getElementById("idea-input");
    const idea = input?.value.trim();
    if (!idea) { toast("Add a few words about the project before analyzing."); input?.focus(); return; }
    state.brief = draftFromIdea(idea);
    state.route = "home";
    persist(); render();
    document.querySelector(".analysis-panel")?.scrollIntoView({ behavior:"smooth", block:"center" });
  }
  function updateStage(form) {
    const stageIndex = Number(document.getElementById("stage-select").value);
    const stage = state.project.stages[stageIndex];
    if (!stage) return;
    const progress = Math.max(0, Math.min(100, Number(document.getElementById("stage-progress").value)));
    if (!Number.isFinite(progress)) { toast("Enter a valid progress value from 0 to 100."); return; }
    const rename = document.getElementById("stage-name").value.trim();
    if (rename) stage.name = rename;
    stage.progress = progress;
    stage.deadline = document.getElementById("stage-deadline").value || stage.deadline;
    state.project.progress = Math.round(state.project.stages.reduce((sum, s) => sum + (Number(s.progress) || 0),0) / state.project.stages.length);
    persist(); render(); toast("Project timeline updated in this browser.");
  }
  document.addEventListener("click", event => {
    const target = event.target.closest("button, [data-route], .project-card");
    if (!target) return;
    if (target.dataset.pickRole) { selectedRole = target.dataset.pickRole; render(); return; }
    if (target.dataset.route) { setRoute(target.dataset.route); return; }
    if (target.dataset.theme) { state.theme = target.dataset.theme; persist(); render(); return; }
    if (target.dataset.request) {
      const request = state.requests.find(item => item.id === target.dataset.request);
      if (!request) return;
      if (target.dataset.choice === "accepted") {
        request.status = "Accepted";
        state.project.name = request.title; state.project.client = request.client; state.project.budget = request.budget; state.project.deadline = request.deadline; state.project.status = "In progress";
        state.messages.push({ from: request.client, text: "Thanks for accepting. Let’s align on the first milestone.", time: new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) });
        persist(); render(); toast("Request accepted. A demo project and local conversation are now available.");
      } else if (target.dataset.choice === "declined") {
        request.status = "Declined"; persist(); render(); toast("Request marked declined in this browser demo.");
      }
      return;
    }
    if (target.dataset.conversation) { selectedConversation = target.dataset.conversation; render(); return; }
    const action = target.dataset.action;
    if (action === "enter") { setRole(selectedRole); return; }
    if (action === "logout") {
      if (state.role && state.name) state.names[state.role] = state.name;
      state.name = null; state.role = null; state.route = "home"; persist(); render(); return;
    }
    if (action === "mobile-menu") { document.getElementById("left-rail")?.classList.toggle("open"); return; }
    if (action === "analyze") { analyze(); return; }
    if (action === "voice") { toggleVoice(); return; }
    if (action === "notifications") { toast("No new notifications in this demo workspace."); return; }
    if (action === "currency") { toast("Demo currency: USD. Change it in profile settings."); return; }
    if (action === "add-stage") {
      state.project.stages.push({ name:"New project stage", progress:0, deadline:state.project.deadline }); persist(); render(); toast("Stage added. Select it in the progress form to edit."); return;
    }
    if (action === "approve-project") { state.project.status = "Completed"; persist(); render(); toast("Delivery marked approved in this browser."); return; }
    if (action === "request-changes") { state.project.status = "In progress"; persist(); render(); toast("Project returned to in progress in this browser."); return; }
    if (action === "preview-portfolio") { document.getElementById("portfolio-preview").innerHTML = portfolioCard(); return; }
    if (action === "reset-profile") { state.name = null; persist(); render(); toast("Profile reset to the demo defaults."); return; }
  });
  function portfolioCard() {
    const p = state.portfolio;
    return `<div class="panel" style="margin-top:14px;border:1.5px solid var(--ink)"><p class="eyebrow">PREVIEW · NOT PUBLISHED</p><h2>${esc(p.role)}</h2><p>${esc(p.bio)}</p><p><strong>Selected skills</strong><br>${esc(p.skills)}</p><div class="notice">${esc(p.project)}</div></div>`;
  }
  function toggleVoice() {
    const note = document.getElementById("voice-note");
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) { toast("Voice input is not supported in this browser."); return; }
    if (recording) { recognition?.stop(); recording = false; if (note) note.textContent = "Voice input stopped."; render(); return; }
    recognition = new Speech();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = true;
    recording = true;
    render();
    const updatedInput = document.getElementById("idea-input");
    const noteNow = document.getElementById("voice-note");
    if (noteNow) noteNow.textContent = "Listening… speak clearly, then select the square button to stop.";
    recognition.onresult = event => {
      const transcript = Array.from(event.results).map(result => result[0].transcript).join("");
      const current = document.getElementById("idea-input");
      if (current) current.value = `${current.value} ${transcript}`.trim();
    };
    recognition.onerror = event => { recording = false; toast(`Voice input stopped: ${event.error}.`); render(); };
    recognition.onend = () => { recording = false; render(); };
    try { recognition.start(); }
    catch (error) { recording = false; console.error(error); toast("Could not start voice input. Please try again."); render(); }
  }
  document.addEventListener("change", event => {
    if (event.target.id === "file-picker") {
      const files = Array.from(event.target.files || []);
      attachedFiles = files.map(file => `${file.name} · ${(file.size / 1024).toFixed(0)} KB`);
      const list = document.getElementById("file-list");
      if (list) list.innerHTML = attachedFiles.map(file => `<span class="file-chip">${esc(file)}</span>`).join("");
      if (files.length) toast("File names are shown for preview only. No files are uploaded or saved.");
    }
    if (event.target.id === "stage-select") {
      const stage = state.project.stages[Number(event.target.value)];
      if (!stage) return;
      document.getElementById("stage-progress").value = stage.progress;
      document.getElementById("stage-deadline").value = stage.deadline || "";
      document.getElementById("stage-name").value = stage.name;
    }
  });
  document.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.target;
    if (form.id === "brief-form") {
      const data = Object.fromEntries(new FormData(form));
      state.brief = { ...state.brief, ...data, budget: data.budget.trim() };
      if (state.project.name === starter.project.name) state.project.name = data.title;
      persist(); render(); toast(`Brief saved in this browser · ${completeness(state.brief)}% complete.`);
    } else if (form.id === "stage-form") updateStage(form);
    else if (form.id === "message-form") {
      const text = new FormData(form).get("message").toString().trim();
      if (!text) return;
      state.messages.push({ from:"You", text, time:new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) });
      persist(); render();
    } else if (form.id === "profile-form") {
      const data = Object.fromEntries(new FormData(form));
      state.names[state.role] = data.name.trim();
      state.name = state.names[state.role];
      if (state.role === "freelancer") {
        state.portfolio.role = data.title; state.portfolio.bio = data.bio; state.portfolio.skills = data.skills;
      } else state.company = data.company;
      persist(); render(); toast("Profile saved in this browser.");
    } else if (form.id === "portfolio-form") {
      const data = Object.fromEntries(new FormData(form)); state.portfolio = { ...state.portfolio, ...data };
      persist(); render(); toast("Portfolio preview saved in this browser.");
    } else if (form.id === "submit-form") {
      if (state.role === "freelancer") {
        state.project.status = "Awaiting approval"; state.project.deliveryNote = document.getElementById("completion-note").value;
        persist(); render(); toast("Delivery marked as awaiting approval in this browser.");
      } else toast("Only the assigned freelancer can submit the project.");
    } else if (form.id === "review-form") {
      const data = Object.fromEntries(new FormData(form));
      const reviewer = state.names.client || roles.client.name;
      if (state.reviews.some(review => review.project === state.project.name && review.name === reviewer)) { toast("A review already exists for this project."); return; }
      state.reviews.push({ name:reviewer, project:state.project.name, rating:Number(data.rating), text:data.text.trim() });
      persist(); render(); toast("Review saved in this browser.");
    }
  });
  render();
})();
