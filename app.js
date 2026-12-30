(() => {
  const STORE = "Unvague-demo-v1";
  const roles = {
    client: { name: "Maya Chen", title: "Independent founder", icon: "✳", nav: [["home","⌂","Overview"],["brief","▤","Create / update brief"],["matches","◇","Find freelancers"],["requests","↙","Requests"],["projects","▦","Your projects"],["timeline","◷","Timeline"],["messages","◌","Messages"]] },
    freelancer: { name: "Alex Rivera", title: "Product designer", icon: "◈", nav: [["description","◎","Description"],["requests","↙","Client requests"],["roadmap","↗","Roadmap"],["messages","◌","Messages"],["portfolio","▣","Portfolio"],["submit","↑","Submit project"]] },
    admin: { name: "Jordan Lee", title: "Workspace admin", icon: "⌘", nav: [["admin","▦","Overview"],["verification","✓","Freelancer requests"]] }
  };
  const starter = {
    role: null,
    theme: "dark",
    language: "en",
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
      description: "Design and build a calm weekly planning app with an accessible, responsive interface.",
      startedAt: "2027-01-05",
      completedAt: "",
      paid: true,
      progress: 42,
      stages: [
        { name: "Project initiation", progress: 100, deadline: "2027-01-12" },
        { name: "Frontend development", progress: 68, deadline: "2027-01-28" },
        { name: "API integration", progress: 35, deadline: "2027-02-12" },
        { name: "Testing & final delivery", progress: 0, deadline: "2027-03-18" }
      ]
    },
    requests: [],
    chatRequests: [{ id: "chat-sample", client: "Maya Chen", freelancer: "Alex Rivera", project: "Fieldnotes — a calmer planning app", clientAccepted: true, freelancerAccepted: true, status: "Accepted" }],
    verifications: [],
    timeEntries: [{ name: "Alex Rivera", role: "Freelancer", hours: 3.5, date:new Date().toISOString().slice(0,10) }, { name: "Maya Chen", role: "Client", hours: 1.25, date:new Date().toISOString().slice(0,10) }],
    brief: null,
    messages: [{ from: "Maya Chen", text: "Excited to get started. Could we keep the first release focused on the weekly planner?", time: "10:42" }],
    reviews: [{ name: "Maya Chen", project: "Fieldnotes", rating: 5, text: "Thoughtful collaboration and a clear handoff." }],
    name: null,
    portfolio: { role: "Product designer", bio: "I turn complex workflows into calm, useful digital products.", skills: "Product design, prototyping, React, accessibility", project: "Fieldnotes — a calmer planning app" }
  };
  const freelancerCatalog = [
    { id:"alex-rivera", name:"Alex Rivera", title:"Product designer & frontend developer", location:"Ahmedabad, India", rating:4.9, rate:38, skills:["Product design","Figma","React","Accessibility","Prototyping"] },
    { id:"riya-shah", name:"Riya Shah", title:"Brand and web designer", location:"Mumbai, India", rating:4.8, rate:32, skills:["Brand design","Web design","Figma","Webflow","Illustration","E-commerce"] },
    { id:"kabir-patel", name:"Kabir Patel", title:"Full-stack developer", location:"Pune, India", rating:4.7, rate:28, skills:["React","Node.js","API integration","E-commerce","Accessibility"] }
  ];
  let state = loadState();
  state.names = state.names || {};
  let selectedRole = state.role || "client";
  if (state.role && state.name && !state.names[state.role]) state.names[state.role] = state.name;
  state.role = null;
  let selectedProject = state.selectedProject || state.project.id;
  let selectedConversation = "Maya Chen";
  let attachedFiles = [];
  let recognition;
  let recording = false;
  let analyzing = false;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null");
      if (!saved) {
        const fresh = structuredClone(starter);
        fresh.projects = [fresh.project];
        return fresh;
      }
      const merged = { ...structuredClone(starter), ...saved, project: { ...structuredClone(starter.project), ...(saved.project || {}) } };
      merged.theme = saved.theme || "dark";
      merged.projects = Array.isArray(saved.projects) ? saved.projects : [merged.project];
      merged.projects = merged.projects.map(project => ({ ...structuredClone(starter.project), ...project }));
      if (!merged.projects.length) merged.projects = [merged.project];
      merged.selectedProject = saved.selectedProject || merged.project.id;
      merged.project = merged.projects.find(project => project.id === merged.selectedProject) || merged.projects[0];
      const savedRequests = Array.isArray(saved.requests) ? saved.requests : structuredClone(starter.requests);
      merged.requests = savedRequests
        .filter(request => !(request.id === "request-1" && request.title === starter.project.name && merged.project.paid))
        .map(request => {
          const legacyPaid = request.title === merged.project.name && merged.project.paid;
          return {
            ...request,
            type:request.type || "project",
            freelancer:request.freelancer || merged.project.freelancer,
            description:request.description || merged.project.description,
            paymentStatus:request.paymentStatus || (legacyPaid ? "Paid" : "Not paid"),
            status:legacyPaid && request.status === "Accepted" ? "Confirmed" : request.status
          };
        });
      merged.chatRequests = Array.isArray(saved.chatRequests) ? saved.chatRequests : structuredClone(starter.chatRequests);
      merged.verifications = Array.isArray(saved.verifications) ? saved.verifications : [];
      merged.timeEntries = Array.isArray(saved.timeEntries) ? saved.timeEntries : structuredClone(starter.timeEntries);
      return merged;
    } catch (error) {
      console.error("Could not load the saved Unvague demo data.", error);
      return structuredClone(starter);
    }
  }
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); }
    catch (error) { toast("Your browser could not save this change. Check available storage and try again."); console.error(error); }
  }
  function renderPreservingEdits() {
    const values = Array.from(document.querySelectorAll("#app input:not([type=file]):not([data-language]), #app textarea, #app select:not([data-language])"))
      .filter(field => field.id)
      .map(field => ({ id:field.id, value:field.value, checked:field.checked }));
    render();
    values.forEach(saved => {
      const field = document.getElementById(saved.id);
      if (!field) return;
      field.value = saved.value;
      if ("checked" in field) field.checked = saved.checked;
    });
  }
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
  const tr = value => window.UnvagueI18n.translate(value, state.language);
  const initials = value => String(value || "BR").split(/\s+/).slice(0,2).map(part => part[0] || "").join("").toUpperCase();
  const fmtDate = value => value ? new Intl.DateTimeFormat(({ en:"en-US", hi:"hi-IN", gu:"gu-IN", mr:"mr-IN" })[state.language] || "en-US", { month:"short", day:"numeric" }).format(new Date(`${value}T12:00:00`)) : tr("Not set");
  function toast(message) {
    let region = document.querySelector(".toast-region");
    if (!region) { region = document.createElement("div"); region.className = "toast-region"; document.body.append(region); }
    const item = document.createElement("div");
    item.className = "toast";
    item.textContent = tr(message);
    region.append(item);
    setTimeout(() => item.remove(), 3400);
  }
  function setRoute(route) { state.route = route; persist(); render(); window.scrollTo({ top:0, behavior:"smooth" }); }
  function setRole(role) {
    if (state.role && state.name) state.names[state.role] = state.name;
    state.role = role;
    const selectedFreelancer = role === "freelancer" ? freelancerCatalog.find(item => item.id === state.selectedFreelancerId) : null;
    const hasSelectedRequest = selectedFreelancer && (
      state.requests.some(request => request.freelancer === selectedFreelancer.name && request.status === "Pending") ||
      state.chatRequests.some(request => request.freelancer === selectedFreelancer.name && request.status === "Pending")
    );
    if (hasSelectedRequest) state.names.freelancer = selectedFreelancer.name;
    state.name = hasSelectedRequest ? selectedFreelancer.name : state.names[role] || null;
    selectedRole = role;
    state.route = role === "admin" ? "admin" : role === "freelancer" ? "description" : "home";
    persist(); render();
  }
  function person() {
    const currentRole = state.role || "client";
    const selectedFreelancer = currentRole === "freelancer" ? freelancerCatalog.find(item => item.name === (state.names.freelancer || state.name)) : null;
    return { ...roles[currentRole], ...(selectedFreelancer ? { title:selectedFreelancer.title } : {}), name:state.name || state.names[currentRole] || selectedFreelancer?.name || roles[currentRole].name };
  }
  function allProjects() { return state.projects || [state.project]; }
  function visibleProjects() {
    if (state.role === "client") return allProjects().filter(project => project.client === person().name);
    if (state.role === "freelancer") return allProjects().filter(project => project.freelancer === person().name);
    return allProjects();
  }
  function projectById(id) { return allProjects().find(project => project.id === id); }
  function notificationItems() {
    const name = person().name;
    const requests = state.requests.filter(request => state.role === "admin" || request.client === name || request.freelancer === name)
      .map(request => ({ title:tr("Project request"), status:tr(request.status), detail:request.title, date:request.updatedAt || request.createdAt || "" }));
    const projects = allProjects().filter(project => state.role === "admin" || project.client === name || project.freelancer === name)
      .map(project => ({ title:tr("Project status"), status:tr(project.status), detail:project.name, date:project.updatedAt || project.startedAt || "" }));
    const chats = (state.chatRequests || []).filter(request => state.role === "admin" || request.client === name || request.freelancer === name)
      .map(request => ({ title:tr("Chat request"), status:tr(request.status), detail:request.project, date:request.updatedAt || request.createdAt || "" }));
    const verifications = state.role === "admin" ? state.verifications.map(application => ({ title:tr("Verification request"), status:tr(application.status), detail:application.name, date:application.updatedAt || application.submittedAt || "" })) : [];
    return [...requests,...projects,...chats,...verifications].sort((a,b) => String(b.date).localeCompare(String(a.date))).slice(0,8);
  }
  function notificationPanel() {
    const items = notificationItems();
    return `<div class="notification-popover" id="notification-popover" hidden><div class="popover-heading"><strong>${tr("Notifications")}</strong><span>${items.length}</span></div>${items.length ? items.map(item => `<div class="notification-item"><span class="notification-dot"></span><span><strong>${esc(item.title)} · ${esc(item.status)}</strong><small>${esc(item.detail)}${item.date ? ` · ${esc(fmtDate(item.date.slice(0,10)))}` : ""}</small></span></div>`).join("") : `<div class="empty-state">${tr("No notifications yet.")}</div>`}</div>`;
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
<<<<<<< HEAD
    return `<header class="topbar"><button class="brand" data-route="home" aria-label="Unvague home"><span class="brand-mark">u.</span> unvague</button><div class="top-actions"><button class="icon-button mobile-menu" data-action="mobile-menu" aria-label="Toggle navigation">☰</button><div class="control-wrap notification-wrap"><button class="top-button notification-trigger" data-action="notifications" aria-haspopup="true" aria-expanded="false" aria-label="${tr("Notifications")}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"></path></svg><span class="notification-label">${tr("Notifications")}</span><span class="notification-count">${notificationItems().length}</span></button>${notificationPanel()}</div>${globalControls()}<button class="avatar" data-action="logout" aria-label="Switch role or sign out" title="Switch role or sign out"><span class="avatar-photo" aria-hidden="true">✦</span><span>${esc(initials(who.name))}</span></button></div></header>`;
=======
    return `<header class="topbar"><button class="brand" data-route="home" aria-label="Unvague home"><span class="brand-mark">b.</span> Unvague</button><div class="top-actions"><button class="icon-button mobile-menu" data-action="mobile-menu" aria-label="Toggle navigation">☰</button><div class="control-wrap notification-wrap"><button class="top-button notification-trigger" data-action="notifications" aria-haspopup="true" aria-expanded="false" aria-label="${tr("Notifications")}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"></path></svg><span class="notification-label">${tr("Notifications")}</span><span class="notification-count">${notificationItems().length}</span></button>${notificationPanel()}</div>${globalControls()}<button class="avatar" data-action="logout" aria-label="Switch role or sign out" title="Switch role or sign out"><span class="avatar-photo" aria-hidden="true">✦</span><span>${esc(initials(who.name))}</span></button></div></header>`;
>>>>>>> d47db7c73db2b4550f9bcaabdf561e332ec27556
  }
  function globalControls() {
    return `<div class="global-controls"><div class="control-wrap"><button class="top-button theme-trigger" data-action="theme-menu" aria-haspopup="true" aria-expanded="false"><span aria-hidden="true">◐</span> ${tr("Change mode")} <span aria-hidden="true">⌄</span></button><div class="control-popover" id="theme-popover" hidden><p class="eyebrow">${tr("Choose a mode")}</p><button class="theme-option ${state.theme === "dark" ? "selected" : ""}" data-theme="dark"><span>◐</span> ${tr("Dark mode")} ${state.theme === "dark" ? "<span>✓</span>" : ""}</button><button class="theme-option ${state.theme === "light" ? "selected" : ""}" data-theme="light"><span>☼</span> ${tr("Light mode")} ${state.theme === "light" ? "<span>✓</span>" : ""}</button></div></div><label class="sr-only" for="language-select">Language</label><select class="language-select" id="language-select" data-language aria-label="Language"><option value="en" ${state.language === "en" ? "selected" : ""}>English</option><option value="hi" ${state.language === "hi" ? "selected" : ""}>हिन्दी</option><option value="gu" ${state.language === "gu" ? "selected" : ""}>ગુજરાતી</option><option value="mr" ${state.language === "mr" ? "selected" : ""}>मराठी</option></select></div>`;
  }
  function rails() {
    const who = person();
    const info = roles[state.role];
    const nav = info.nav.map(row => navItem(...row)).join("");
    const right = state.role === "admin" ? "" : `<p class="rail-label">YOUR SPACE</p><button class="right-link" data-route="settings"><span class="avatar">${esc(initials(who.name))}</span> &nbsp; Profile & settings</button>${state.role === "freelancer" ? `<button class="right-link" data-route="portfolio">▣ &nbsp; Portfolio</button><button class="right-link" data-route="requests">↙ &nbsp; Client requests</button>` : `<button class="right-link" data-route="projects">▦ &nbsp; Your projects</button>`}`;
    return `<aside class="left-rail" id="left-rail"><p class="rail-label">${esc(state.role.toUpperCase())} WORKSPACE</p><nav class="nav-list">${nav}</nav><div class="rail-divider"></div><div class="rail-flight" aria-label="Client idea to Unvague plan to freelancer"><div class="rail-flight-track"><span class="rail-flight-bird">➤</span></div><div class="rail-flight-labels"><span>${tr("Client")}</span><span>Unvague</span><span>${tr("Plan")}</span><span>${tr("Maker")}</span></div></div><div class="rail-card"><strong>${tr("One clear brief changes everything.")}</strong><p>${tr("Keep the plan honest, editable, and easy to share.")}</p></div></aside><main class="workspace-main">${view()}</main><aside class="right-rail"><div class="right-profile"><span class="avatar">${esc(initials(who.name))}</span><div><div class="profile-name">${esc(who.name)}</div><div class="profile-role">${esc(tr(who.title))}</div></div></div>${right}<div class="demo-note"><strong>${tr("Demo workspace")}</strong><br>${tr("Changes stay in this browser. No real accounts, uploads, payments, or messages are sent.")}</div></aside>`;
  }
  function pageHeader(eyebrow, heading, subtitle, action = "") {
    return `<div class="section-heading"><div><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(heading)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>${action}</div>`;
  }
  function composer() {
    const samples = state.role === "client" ? `<div class="sample-ideas"><span>${tr("Need inspiration?")}</span><button type="button" class="sample-prompt" data-sample-idea="online-store">${tr("Online store")}</button><button type="button" class="sample-prompt" data-sample-idea="mobile-app">${tr("Mobile app")}</button><button type="button" class="sample-prompt" data-sample-idea="brand-website">${tr("Brand website")}</button></div>` : "";
    return `<div class="composer"><textarea id="idea-input" placeholder="${state.role === "client" ? tr("Tell us what you have in mind. It doesn’t need to be perfect yet.") : tr("Describe your idea, project or the work you want to bring to life...")}" aria-label="${tr("Describe your project idea")}"></textarea><div class="file-list" id="file-list">${attachedFiles.map(file => `<span class="file-chip">${esc(file)}</span>`).join("")}</div><div class="composer-bottom"><div class="composer-tools"><label class="icon-button" for="file-picker" title="${tr("Choose project files")}">＋</label><input class="file-input" id="file-picker" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.ppt,.pptx,.txt,.csv,.xlsx,.zip"><button class="icon-button mic-button" data-action="voice" title="${tr("Voice input")}" aria-label="${tr("Voice input")}">${recording ? "■" : `<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21m-4 0h8"></path></svg>`}<span>${recording ? tr("Stop") : tr("Speak")}</span></button></div><button class="button" data-action="analyze">${tr("Analyze & Send")} <span>↗</span></button></div></div>${samples}<p class="voice-note" id="voice-note">${tr("A first thought is enough. Drafts stay here; browser voice services may process spoken input.")}</p>`;
  }
  function homeView() {
    const brief = state.brief;
    return `<section class="home-view"><p class="eyebrow home-topline">${state.role === "client" ? tr("CLIENT WORKSPACE") : tr("FREELANCER WORKSPACE")} &nbsp;·&nbsp; ${tr("A BETTER START")}</p><h1>${tr("What are you building")}<br>${tr("today?")}</h1><p class="subheading">${state.role === "client" ? tr("Turn your idea into a clear brief, then find the right person to build it.") : tr("Your next project starts with a clearer idea.")}</p>${composer()}${brief ? `<div class="analysis-panel"><p class="eyebrow">${tr("YOUR LATEST DRAFT")} · ${completeness(brief)}% ${tr("COMPLETE")}</p><h3>${esc(brief.title)}</h3><p>${esc(brief.summary)}</p><div class="analysis-tags"><span class="tag">${esc(tr(brief.category))}</span><span class="tag soft">${esc(brief.skills)}</span></div><button class="button small" data-route="brief">${tr("Open & edit full brief")}</button></div>` : ""}</section>`;
  }
  function completeness(brief) {
    const fields = [brief.title, brief.summary, brief.category, brief.skills, brief.deliverables, brief.deadline, brief.budget, brief.timelineWeeks, brief.hasReferences, brief.contentReady, brief.scopeLevel];
    return Math.round(fields.filter(item => item !== undefined && item !== null && String(item).trim() !== "").length / fields.length * 100);
  }
  function updateBriefScore(form) {
    const data = Object.fromEntries(new FormData(form));
    const ring = form.parentElement.querySelector(".completeness-ring");
    if (ring) ring.textContent = `${completeness({ ...state.brief, ...data })}%`;
  }
  function briefView() {
    if (!state.brief) return `${pageHeader("PROJECT BRIEF", "Start with the idea", "Write a few lines on your overview page and we’ll shape a draft together.")}<div class="panel empty-state">No brief yet. Start with a thought — it doesn’t need to be polished.<br><br><button class="button small" data-route="home">Write an idea</button></div>`;
    const b = state.brief; const pct = completeness(b);
    return `${pageHeader("PROJECT BRIEF", "Let’s make the scope clear.", "Your original idea stays visible while you fill in the missing pieces.")}<div class="completeness"><div class="completeness-ring">${pct}%</div><div><strong>${tr("Brief completeness")}</strong><div class="row-meta">${tr("Completeness is based on 11 project details.")}</div></div></div><div class="original-idea"><p class="eyebrow">${tr("YOUR IDEA — AS WRITTEN")}</p><p>${esc(b.summary)}</p></div><form id="brief-form"><div class="brief-card"><h3>${tr("Project overview")}</h3><div class="form-grid"><div class="field full"><label for="brief-title">${tr("Project name")}</label><input id="brief-title" name="title" value="${esc(b.title)}" required></div><div class="field full"><label for="brief-summary">${tr("What are you building?")}</label><textarea id="brief-summary" name="summary">${esc(b.summary)}</textarea></div><div class="field"><label for="brief-category">${tr("Project category")}</label><input id="brief-category" name="category" value="${esc(b.category)}"></div><div class="field"><label for="brief-skills">${tr("Skills / requirements")}</label><input id="brief-skills" name="skills" value="${esc(b.skills)}"></div><div class="field full"><label for="brief-deliverables">${tr("Expected deliverables")}</label><textarea id="brief-deliverables" name="deliverables" placeholder="${tr("List the main things you want delivered")}">${esc(b.deliverables)}</textarea></div><div class="field"><label for="brief-deadline">${tr("Target deadline")}</label><input id="brief-deadline" type="date" name="deadline" value="${esc(b.deadline)}"></div><div class="field"><label for="brief-budget">${tr("Budget")} (USD)</label><input id="brief-budget" type="number" inputmode="decimal" min="1" step="any" name="budget" value="${esc(b.budget)}" required></div><div class="field"><label for="brief-weeks">${tr("Estimated duration (weeks)")}</label><input id="brief-weeks" type="number" inputmode="numeric" min="1" step="1" name="timelineWeeks" value="${esc(b.timelineWeeks || "")}"></div><fieldset class="field choice-field"><legend>${tr("Do you have examples or references?")}</legend><label for="references-yes"><input id="references-yes" type="radio" name="hasReferences" value="Yes" ${b.hasReferences === "Yes" ? "checked" : ""}> ${tr("Yes")}</label><label for="references-no"><input id="references-no" type="radio" name="hasReferences" value="No" ${b.hasReferences === "No" ? "checked" : ""}> ${tr("No")}</label></fieldset><fieldset class="field choice-field"><legend>${tr("Are your text, images, or content ready?")}</legend><label for="content-yes"><input id="content-yes" type="radio" name="contentReady" value="Yes" ${b.contentReady === "Yes" ? "checked" : ""}> ${tr("Yes")}</label><label for="content-no"><input id="content-no" type="radio" name="contentReady" value="No" ${b.contentReady === "No" ? "checked" : ""}> ${tr("No")}</label></fieldset><div class="field"><label for="brief-scope">${tr("How clear is your scope?")}</label><select id="brief-scope" name="scopeLevel"><option value="">${tr("Choose one")}</option><option value="Rough idea" ${b.scopeLevel === "Rough idea" ? "selected" : ""}>${tr("Rough idea")}</option><option value="Some details" ${b.scopeLevel === "Some details" ? "selected" : ""}>${tr("Some details")}</option><option value="Mostly clear" ${b.scopeLevel === "Mostly clear" ? "selected" : ""}>${tr("Mostly clear")}</option></select></div></div></div><div class="notice">${tr("This demo uses local rules to organize your idea. It does not send your brief to an AI service.")}</div><div class="field-actions"><button class="button" type="submit">${tr("Submit brief & find matches")}</button><button class="button light" type="button" data-route="home">${tr("Back to overview")}</button></div></form>`;
  }
  function stageRows(project = state.project) {
    return `<div class="timeline">${project.stages.map((stage, index) => `<div class="stage-row ${stage.progress >= 100 ? "done" : ""}"><div class="stage-dot">${stage.progress >= 100 ? "✓" : index + 1}</div><div><div class="stage-title">${esc(tr(stage.name))}</div><div class="stage-meta">${tr("Target")} ${fmtDate(stage.deadline)} · ${tr(stage.progress >= 100 ? "Complete" : stage.progress ? "In progress" : "Not started")}</div><div class="progress"><span style="width:${Math.max(0,Math.min(100,Number(stage.progress)||0))}%"></span></div></div><div class="stage-percent">${Math.max(0,Math.min(100,Number(stage.progress)||0))}%</div></div>`).join("")}</div>`;
  }
  function overviewView() {
    const p = state.project;
    if (state.role === "client") return `${pageHeader("YOUR WORKSPACE", "A clearer start, a better finish.", "Create a brief from your idea, then keep your project moving.", `<button class="button small" data-route="home">＋ New idea</button>`)}<div class="stats-grid"><div class="stat-card"><div class="micro-label">YOUR PROJECTS</div><div class="stat-value">1</div><div class="stat-label">In this demo workspace</div></div><div class="stat-card"><div class="micro-label">IN PROGRESS</div><div class="stat-value">${p.progress}%</div><div class="stat-label">Shared project progress</div></div><div class="stat-card"><div class="micro-label">NEXT MILESTONE</div><div class="stat-value" style="font-size:18px">${esc(tr(p.stages.find(s => s.progress < 100)?.name || "Complete"))}</div><div class="stat-label">${fmtDate(p.stages.find(s => s.progress < 100)?.deadline)}</div></div><div class="stat-card"><div class="micro-label">BRIEF STATUS</div><div class="stat-value" style="font-size:18px">${state.brief ? `${completeness(state.brief)}% ready` : tr("Not started")}</div><div class="stat-label">Review details before sharing</div></div></div><div class="content-grid"><section class="panel"><p class="eyebrow">PROJECT IN MOTION</p><h3>${esc(p.name)}</h3><p>Your freelancer shares stage progress here. Internal work files are not shown in the client view.</p>${stageRows()}<button class="button light small" data-route="timeline">See full timeline</button></section><section class="panel"><p class="eyebrow">RECENT ACTIVITY</p><h3>Small steps, made visible.</h3><div class="list-row"><div><div class="row-title">Frontend development updated</div><div class="row-meta">Progress shared with you</div></div><span class="status live">${p.progress}%</span></div><div class="list-row"><div><div class="row-title">${state.brief ? "Brief draft saved" : "Create your first brief"}</div><div class="row-meta">${state.brief ? "Saved in this browser" : "Start with one sentence"}</div></div><button class="quiet-button" data-route="${state.brief ? "brief" : "home"}">${state.brief ? "Open" : "Start"}</button></div></section></div>`;
    if (state.role === "admin") return adminView();
    return `${pageHeader("YOUR WORKSPACE", "Good work, in clear steps.", "The shared project plan is in one place. Keep the next action visible.")}<div class="stats-grid"><div class="stat-card"><div class="micro-label">ACTIVE PROJECT</div><div class="stat-value">01</div><div class="stat-label">Current demo workspace</div></div><div class="stat-card"><div class="micro-label">PROGRESS</div><div class="stat-value">${p.progress}%</div><div class="stat-label">Across this project</div></div><div class="stat-card"><div class="micro-label">DUE NEXT</div><div class="stat-value" style="font-size:18px">${fmtDate(p.deadline)}</div><div class="stat-label">Target delivery</div></div><div class="stat-card"><div class="micro-label">REQUESTS</div><div class="stat-value">${state.requests.filter(r => r.status === "Pending").length}</div><div class="stat-label">Awaiting your decision</div></div></div><div class="content-grid"><section class="panel"><p class="eyebrow">CURRENT PROJECT</p><h3>${esc(p.name)}</h3><p>Client · ${esc(p.client)} &nbsp; / &nbsp; Target ${fmtDate(p.deadline)}</p>${stageRows()}<button class="button light small" data-route="roadmap">Edit project roadmap</button></section><section class="panel"><p class="eyebrow">UP NEXT</p><h3>Keep the work moving.</h3><div class="list-row"><div><div class="row-title">Review incoming requests</div><div class="row-meta">Make sure the scope feels clear</div></div><button class="quiet-button" data-route="requests">Open</button></div><div class="list-row"><div><div class="row-title">Share a project update</div><div class="row-meta">Your progress is visible to the client</div></div><button class="quiet-button" data-route="roadmap">Update</button></div></section></div>`;
  }
  function roadmapView() {
    const active = visibleProjects().filter(project => project.paid && project.status !== "Completed");
    const p = active.find(project => project.id === selectedProject) || active[0] || state.project;
    const activeIds = new Set(active.map(project => project.id));
    const selectedIds = (state.timelineProjectIds || [p.id]).filter(id => activeIds.has(id));
    const picker = `<details class="project-picker" ${state.timelinePickerOpen ? "open" : ""}><summary>${tr("Active projects")} · ${selectedIds.length} ${tr("selected")} ⌄</summary><div class="project-picker-options">${active.map(project => `<label><input type="checkbox" data-timeline-project value="${esc(project.id)}" ${selectedIds.includes(project.id) ? "checked" : ""}> ${esc(project.name)}</label>`).join("") || tr("No active projects yet.")}</div></details>`;
    const visible = selectedIds.map(projectById).filter(Boolean);
    const cards = visible.length ? visible.map(project => `<section class="panel timeline-project"><div class="section-heading"><div><p class="eyebrow">${esc(tr(project.status).toUpperCase())}</p><h3>${esc(project.name)}</h3><p>${tr("Client")} ${esc(project.client)} · ${project.progress}% ${tr("complete")} · ${tr("Due")} ${fmtDate(project.deadline)}</p></div>${state.role === "freelancer" ? `<button class="button small" data-action="select-project" data-project-id="${esc(project.id)}" data-route="submit">${tr("Submit work")} ↗</button>` : ""}</div>${stageRows(project)}</section>`).join("") : `<div class="empty-state">${tr("Select one or more active projects to view their timelines.")}</div>`;
    const editor = state.role === "freelancer" && active.length ? `<form id="stage-form" class="panel"><p class="eyebrow">${tr("UPDATE PROGRESS")}</p><h3>${tr("Keep the timeline current")}</h3><div class="form-grid"><div class="field"><label for="stage-project">${tr("Project")}</label><select id="stage-project" name="projectId">${active.map(project => `<option value="${esc(project.id)}" ${project.id === p.id ? "selected" : ""}>${esc(project.name)}</option>`).join("")}</select></div><div class="field"><label for="stage-select">${tr("Project stage")}</label><select id="stage-select">${p.stages.map((stage,index) => `<option value="${index}">${esc(stage.name)}</option>`).join("")}</select></div><div class="field"><label for="stage-progress">${tr("Completion · %")}</label><input id="stage-progress" type="number" min="0" max="100" value="${p.stages[1]?.progress ?? 0}"></div><div class="field"><label for="stage-deadline">${tr("Target date")}</label><input id="stage-deadline" type="date" value="${esc(p.stages[1]?.deadline || p.deadline)}"></div><div class="field"><label for="stage-name">${tr("Stage name")}</label><input id="stage-name" placeholder="${tr("Optional rename")}"></div></div><div class="field-actions"><button class="button small">${tr("Save stage update")}</button><button class="button light small" type="button" data-action="add-stage">${tr("＋ Add a stage")}</button></div></form>` : "";
    return `${pageHeader("SHARED PROJECT PLAN", "Project timelines", "Choose active projects to compare their individual milestones.")}${picker}${cards}${editor}`;
  }
  function projectsView() {
    const visible = visibleProjects();
    const cards = visible.map(project => `<article class="project-card project-detail-card" data-route="project-details" data-project-id="${esc(project.id)}"><span class="status ${project.status === "Completed" ? "approved" : project.status === "Awaiting approval" ? "awaiting" : "live"}">${esc(tr(project.status))}</span><h3>${esc(project.name)}</h3><p>${esc(project.description || project.name)}</p><div class="project-meta"><span>${state.role === "client" ? tr("Freelancer") : tr("Client")} · ${esc(state.role === "client" ? project.freelancer : project.client)}</span><span>${project.progress}% ${tr("complete")}</span></div><div class="project-meta"><span>${tr("Paid")} · ${project.paid ? tr("Yes") : tr("No")}</span><span>${tr("Duration")} · ${fmtDate(project.startedAt)} – ${project.completedAt ? fmtDate(project.completedAt) : tr("Ongoing")}</span></div></article>`).join("");
    const hasMatchingProject = state.brief && allProjects().some(project => project.name === state.brief.title);
    const draft = state.role === "client" && !hasMatchingProject ? `<article class="project-card" data-route="${state.brief ? "brief" : "home"}"><span class="status pending">${state.brief ? tr("Draft brief") : tr("Start here")}</span><h3>${esc(state.brief?.title || tr("Your next good idea"))}</h3><p>${esc(state.brief?.summary || tr("Turn a rough thought into a structured, editable brief."))}</p><div class="project-meta"><span>${state.brief ? `${completeness(state.brief)}% ${tr("complete")}` : tr("No brief yet")}</span><span>${tr("Open brief")} →</span></div></article>` : "";
    return `${pageHeader("PROJECTS", "Your projects", "Open a project to see its scope, team, payment status, and dates.", state.role === "client" ? `<button class="button small" data-route="home">＋ ${tr("New idea")}</button>` : "")}<div class="project-grid">${cards}${draft}</div>`;
  }
  function projectDetailsView() {
    const project = visibleProjects().find(item => item.id === selectedProject) || visibleProjects()[0];
    if (!project) return `${pageHeader("PROJECT DETAILS", "No project selected", "Your accepted and paid projects will appear here.")}<div class="panel empty-state">${tr("No projects match this workspace yet.")}</div>`;
    const started = project.startedAt ? fmtDate(project.startedAt) : tr("Not set");
    const ended = project.completedAt ? fmtDate(project.completedAt) : tr("Ongoing");
    const days = project.startedAt && project.completedAt ? Math.max(1, Math.round((new Date(project.completedAt) - new Date(project.startedAt)) / 86400000)) : null;
    const alreadyReviewed = state.reviews.some(review => review.project === project.name);
    return `${pageHeader("PROJECT DETAILS", project.name, project.description || tr("Project overview"))}<div class="stats-grid"><div class="stat-card"><div class="micro-label">${tr("Freelancer")}</div><div class="stat-value" style="font-size:18px">${esc(project.freelancer)}</div></div><div class="stat-card"><div class="micro-label">${tr("Project amount")}</div><div class="stat-value" style="font-size:18px">$${esc(project.budget)}</div><div class="stat-label">${tr("Payment")} · ${project.paid ? tr("Paid") : tr("Pending")}</div></div><div class="stat-card"><div class="micro-label">${tr("Start date")}</div><div class="stat-value" style="font-size:18px">${started}</div></div><div class="stat-card"><div class="micro-label">${tr("Completion date")}</div><div class="stat-value" style="font-size:18px">${ended}</div><div class="stat-label">${days ? `${days} ${tr("days total")}` : tr("Duration in progress")}</div></div></div><div class="panel"><div class="section-heading"><div><p class="eyebrow">${tr("PROJECT IN MOTION")}</p><h3>${esc(project.name)}</h3><p>${tr("Skills:")} ${esc(project.skills || tr("To be confirmed"))}</p></div><span class="status live">${esc(tr(project.status))}</span></div>${stageRows(project)}${state.role === "client" && project.status === "Awaiting approval" ? `<div class="field-actions"><button class="button" data-action="approve-project" data-project-id="${esc(project.id)}">${tr("Approve final delivery")}</button><button class="button light" data-action="request-changes" data-project-id="${esc(project.id)}">${tr("Request changes")}</button></div>` : ""}</div>${state.role === "client" && project.paid && !alreadyReviewed ? `<form id="review-form" class="panel"><h3>${tr("Rate this freelancer")}</h3><p>${tr("Share feedback for this project.")}</p><input type="hidden" name="projectId" value="${esc(project.id)}"><div class="form-grid"><div class="field"><label for="review-rating">${tr("Rating")}</label><select id="review-rating" name="rating"><option value="5">5 ★</option><option value="4">4 ★</option><option value="3">3 ★</option><option value="2">2 ★</option><option value="1">1 ★</option></select></div><div class="field full"><label for="review-text">${tr("Your feedback")}</label><textarea id="review-text" name="text" required></textarea></div></div><div class="field-actions"><button class="button small">${tr("Save review")}</button></div></form>` : alreadyReviewed ? `<div class="notice">${tr("You’ve already rated this freelancer for the project.")}</div>` : ""}`;
  }
  function requestsView() {
    const incoming = state.requests.filter(request => state.role === "freelancer" ? request.freelancer === person().name : request.client === person().name);
    const projects = incoming.map(request => `<div class="admin-request"><div><span class="status ${request.status.toLowerCase().replace(/\s/g,"-")}">${esc(tr(request.status))}</span><h3 style="margin:11px 0 5px">${esc(request.title)}</h3><p>${esc(request.description || request.title)}</p><p>${state.role === "freelancer" ? tr("Client") : tr("Freelancer")} · ${esc(state.role === "freelancer" ? request.client : request.freelancer)} · ${tr("Budget")} $${esc(request.budget)} · ${tr("Target")} ${fmtDate(request.deadline)}</p><p><strong>${tr("Skills:")}</strong> ${esc(request.skills)}</p></div><div class="inline-actions">${state.role === "freelancer" && request.status === "Pending" ? `<button class="button small" data-request="${esc(request.id)}" data-choice="accepted">${tr("Accept request")}</button><button class="button light small" data-request="${esc(request.id)}" data-choice="declined">${tr("Decline")}</button>` : state.role === "client" && request.status === "Accepted" && request.paymentStatus !== "Paid" ? `<label class="field payment-field">${tr("Payment method")}<select id="payment-method-${esc(request.id)}"><option value="UPI">UPI</option><option value="Razorpay">Razorpay</option><option value="NEFT">NEFT</option></select></label><button class="button small" data-action="pay-project" data-request-id="${esc(request.id)}">${tr("Confirm demo payment")}</button>` : `<span class="row-meta">${request.paymentStatus === "Paid" ? tr("Payment demo completed") : request.status === "Accepted" ? tr("Waiting for client payment") : ""}</span>`}</div></div>`).join("");
    const chats = (state.chatRequests || []).filter(request => state.role === "freelancer" ? request.freelancer === person().name : request.client === person().name).map(request => `<div class="admin-request"><div><span class="status ${request.status.toLowerCase()}">${esc(tr(request.status))}</span><h3>${tr("Message request")} · ${esc(request.project)}</h3><p>${state.role === "freelancer" ? tr("From client") : tr("To freelancer")} · ${esc(state.role === "freelancer" ? request.client : request.freelancer)}</p></div><div class="inline-actions">${state.role === "freelancer" && request.status === "Pending" ? `<button class="button small" data-action="chat-decision" data-chat-id="${esc(request.id)}" data-choice="accepted">${tr("Accept chat")}</button><button class="button light small" data-action="chat-decision" data-chat-id="${esc(request.id)}" data-choice="declined">${tr("Decline")}</button>` : request.status === "Accepted" ? `<button class="button small" data-route="messages">${tr("Open messages")}</button>` : ""}</div></div>`).join("");
    return `${pageHeader("INCOMING WORK", "Client requests", "Review project requests and message requests here.")}<div class="panel"><h3>${tr("Project requests")}</h3>${projects || `<div class="empty-state">${tr("No client requests at the moment.")}</div>`}</div><div class="panel"><h3>${tr("Chat requests")}</h3>${chats || `<div class="empty-state">${tr("No message requests yet.")}</div>`}</div>`;
  }
  function messagesView() {
    const myName = person().name;
    const chats = (state.chatRequests || []).filter(request => request.status === "Accepted" && (request.client === myName || request.freelancer === myName));
    const activeChat = chats.find(request => request.client === selectedConversation || request.freelancer === selectedConversation) || chats[0];
    const otherName = activeChat ? (activeChat.client === myName ? activeChat.freelancer : activeChat.client) : "";
    const active = activeChat ? state.messages.filter(message => message.conversation === otherName || (!message.conversation && activeChat.project === starter.project.name)) : [];
    return `${pageHeader("MESSAGES", "A good handoff starts with a conversation.", "Messages unlock only after both sides accept the chat request.")}<div class="message-layout"><div class="conversation-list"><p class="eyebrow">${tr("CONVERSATIONS")}</p>${chats.map(chat => { const name = chat.client === myName ? chat.freelancer : chat.client; return `<button class="conversation ${name === otherName ? "active" : ""}" data-conversation="${esc(name)}"><strong>${esc(name)}</strong><br><small>${esc(chat.project)}</small></button>`; }).join("") || `<div class="empty-state">${tr("No accepted chat requests yet.")}</div>`}</div><section class="chat-panel">${activeChat ? `<div class="chat-messages">${active.map(message => `<div class="bubble ${message.from === myName ? "mine" : ""}">${esc(message.text)}<time>${esc(message.time || "Just now")}</time></div>`).join("")}${active.length ? "" : `<div class="empty-state">${tr("No messages in this thread yet.")}</div>`}</div><form id="message-form" class="message-entry"><input name="message" placeholder="${tr("Write a message...")}" aria-label="${tr("Write a message")}" required><button class="button small">${tr("Send")}</button></form>` : `<div class="empty-state">${tr("Once both people accept the request, the conversation will appear here.")}</div>`}</section></div>`;
  }
  function otherConversationName() {
    const myName = person().name;
    const chat = state.chatRequests.find(request => request.status === "Accepted" && (request.client === selectedConversation || request.freelancer === selectedConversation)) || state.chatRequests.find(request => request.status === "Accepted" && (request.client === myName || request.freelancer === myName));
    return chat ? (chat.client === myName ? chat.freelancer : chat.client) : "";
  }
  function matchesView() {
    if (!state.brief) return `${pageHeader("FREELANCER MATCHES", "Build your brief first", "A clearer scope helps us suggest the right people.")}<div class="panel empty-state"><button class="button" data-route="home">${tr("Start with an idea")}</button></div>`;
    const briefText = `${state.brief.skills || ""} ${state.brief.summary || ""} ${state.brief.category || ""}`.toLowerCase();
    const matchSkills = freelancer => freelancer.skills.filter(skill => {
      const key = skill.toLowerCase();
      if (key === "web design") return /\b(web|website|site|shop|store)\b/.test(briefText);
      if (key === "product design") return /\b(app|product|platform|dashboard)\b/.test(briefText);
      if (key === "figma") return /\b(figma|design|ui|interface)\b/.test(briefText);
      if (key === "e-commerce") return /\b(e-?commerce|shop|store|checkout)\b/.test(briefText);
      if (key === "api integration") return /\b(api|integration|backend)\b/.test(briefText);
      return briefText.includes(key);
    });
    const sort = state.matchSort || "match";
    const candidates = freelancerCatalog.map(freelancer => ({ ...freelancer, matched:matchSkills(freelancer) })).sort((a,b) => {
      if (sort === "price") return a.rate - b.rate;
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "location") return a.location.localeCompare(b.location);
      return b.matched.length - a.matched.length || b.rating - a.rating;
    });
    const selected = state.selectedFreelancerId || candidates[0]?.id;
    const cards = candidates.map(freelancer => `<article class="freelancer-card ${selected === freelancer.id ? "selected" : ""}"><div class="freelancer-card-head"><span class="avatar">${esc(initials(freelancer.name))}</span><div><h3>${esc(freelancer.name)}</h3><p>${esc(freelancer.title)}</p></div><span class="rating-badge">★ ${freelancer.rating.toFixed(1)}</span></div><p class="freelancer-location">⌖ ${esc(freelancer.location)} · $${freelancer.rate}${tr("/hour")}</p><div class="skill-chips">${freelancer.skills.map(skill => `<span class="skill-chip ${freelancer.matched.includes(skill) ? "matched" : ""}">${freelancer.matched.includes(skill) ? "✓ " : ""}${esc(tr(skill))}</span>`).join("")}</div><div class="freelancer-actions"><button class="button light small" data-action="select-freelancer" data-freelancer-id="${freelancer.id}">${selected === freelancer.id ? tr("Selected") : tr("Select freelancer")}</button><button class="quiet-button" data-action="request-chat" data-freelancer-id="${freelancer.id}">${tr("Request chat")}</button><button class="button small" data-action="create-project-request" data-freelancer-id="${freelancer.id}">${tr("Send project request")}</button></div></article>`).join("");
    return `${pageHeader("SUGGESTED FREELANCERS", "Find the right maker", "Matches are based on the skills and needs in your submitted brief.", `<label class="sort-control">${tr("Sort by")}<select id="match-sort"><option value="match" ${sort === "match" ? "selected" : ""}>${tr("Best match")}</option><option value="price" ${sort === "price" ? "selected" : ""}>${tr("Price: low to high")}</option><option value="location" ${sort === "location" ? "selected" : ""}>${tr("Location")}</option><option value="rating" ${sort === "rating" ? "selected" : ""}>${tr("Rating")}</option></select></label>`)}<div class="match-brief-summary"><strong>${esc(state.brief.title)}</strong><span>${tr("Brief completeness")} · ${completeness(state.brief)}%</span><button class="quiet-button" data-route="brief">${tr("Edit brief")}</button></div><div class="freelancer-grid">${cards}</div><div class="notice">${tr("Profiles, prices, and matching are sample data for this local demo.")}</div>`;
  }
  function ratingsView() {
    const avg = state.reviews.length ? (state.reviews.reduce((sum,r) => sum + Number(r.rating),0) / state.reviews.length).toFixed(1) : "—";
    return `${pageHeader("FEEDBACK", "Good work deserves to be seen.", "Ratings are saved locally in this browser demo.")}<div class="stats-grid"><div class="stat-card"><div class="micro-label">AVERAGE RATING</div><div class="stat-value">${avg} ★</div><div class="stat-label">Across visible reviews</div></div><div class="stat-card"><div class="micro-label">TOTAL REVIEWS</div><div class="stat-value">${state.reviews.length}</div><div class="stat-label">Saved in this browser</div></div></div><div class="panel"><p class="eyebrow">CLIENT NOTES</p>${state.reviews.map(r => `<div class="list-row"><div><div class="row-title">${"★".repeat(Number(r.rating))} &nbsp; ${esc(r.name)}</div><div class="row-meta">${esc(r.project)}</div><p style="margin:8px 0 0">${esc(r.text)}</p></div></div>`).join("")}</div>${state.role === "client" ? `<form id="review-form" class="panel"><h3>Leave a review</h3><div class="form-grid"><div class="field"><label for="review-rating">Rating</label><select id="review-rating" name="rating"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select></div><div class="field full"><label for="review-text">Your feedback</label><textarea id="review-text" name="text" required></textarea></div></div><div class="field-actions"><button class="button small">Save review</button></div></form>` : ""}`;
  }
  function profileView() {
    const profile = person();
    const freelancer = state.role === "freelancer";
    const suggestedSkills = freelancerCatalog.find(item => item.name === profile.name)?.skills.join(", ") || state.portfolio.skills;
    return `${pageHeader("PROFILE SETTINGS", "A little context goes a long way.", "Your profile stays in this browser. This demo does not create an account.")}<form id="profile-form" class="panel"><div class="form-grid"><div class="field"><label for="profile-name">Full name</label><input id="profile-name" name="name" value="${esc(profile.name)}" required></div><div class="field"><label for="profile-email">Email</label><input id="profile-email" type="email" name="email" value="${esc(profile.email || "hello@example.com")}"></div><div class="field"><label for="profile-title">Professional role</label><input id="profile-title" name="title" value="${esc(profile.title)}"></div>${freelancer ? `<div class="field"><label for="profile-skills">Skills</label><input id="profile-skills" name="skills" value="${esc(suggestedSkills)}"></div><div class="field full"><label for="profile-bio">Short introduction</label><textarea id="profile-bio" name="bio">${esc(state.portfolio.bio)}</textarea></div>` : `<div class="field"><label for="profile-company">Company / studio</label><input id="profile-company" name="company" value="${esc(state.company || "")}"></div><div class="field"><label for="profile-currency">Preferred currency</label><select id="profile-currency" name="currency"><option>USD</option><option>EUR</option><option>GBP</option><option>INR</option></select></div>`}</div><div class="field-actions"><button class="button">Save changes</button><button class="button light" type="button" data-action="reset-profile">Reset form</button></div></form><div class="notice">Password changes, email verification, account deletion, and sign-in are unavailable without a secure backend.</div>`;
  }
  function portfolioView() {
    const currentProfile = person();
    const candidate = freelancerCatalog.find(item => item.name === currentProfile.name);
    const p = candidate ? { ...state.portfolio, role:candidate.title, skills:candidate.skills.join(", ") } : state.portfolio;
    return `${pageHeader("PORTFOLIO BUILDER", "Show the work behind the work.", "Edit your introduction and featured project. This preview is not published to a public URL.")}<form id="portfolio-form"><div class="panel"><p class="eyebrow">PROFILE INTRODUCTION</p><div class="form-grid"><div class="field"><label for="portfolio-role">Professional role</label><input id="portfolio-role" name="role" value="${esc(p.role)}"></div><div class="field"><label for="portfolio-skills">Skills</label><input id="portfolio-skills" name="skills" value="${esc(p.skills)}"></div><div class="field full"><label for="portfolio-bio">Professional summary</label><textarea id="portfolio-bio" name="bio">${esc(p.bio)}</textarea></div><div class="field full"><label for="portfolio-project">Featured project</label><input id="portfolio-project" name="project" value="${esc(p.project)}"></div></div><div class="field-actions"><button class="button">Save portfolio</button><button class="button light" type="button" data-action="preview-portfolio">Preview card</button></div></div><div id="portfolio-preview"></div></form>`;
  }
  function submitView() {
    const active = visibleProjects().filter(project => project.paid && project.status !== "Completed");
    const project = projectById(selectedProject) || active[0] || state.project;
    return `${pageHeader("FINAL DELIVERY", "Ready to hand over?", "Choose the project and describe the completed work before submitting it.")}<div class="panel"><form id="submit-form"><div class="form-grid"><div class="field"><label for="submit-project">${tr("Project name")}</label><select id="submit-project" name="projectId">${active.map(item => `<option value="${esc(item.id)}" ${item.id === project.id ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></div><div class="field"><label for="submit-client">${tr("Client name")}</label><select id="submit-client" name="client">${[...new Set(allProjects().map(item => item.client))].map(client => `<option ${client === project.client ? "selected" : ""}>${esc(client)}</option>`).join("")}</select></div><div class="field full"><label for="completion-note">${tr("Completion note")}</label><textarea id="completion-note" name="note" placeholder="${tr("Summarize what is included in the handoff...")}" required>${esc(project.deliveryNote || "")}</textarea></div><div class="field full"><label for="completion-link">${tr("Completed project link")}</label><input id="completion-link" name="link" type="url" placeholder="https://…" value="${esc(project.deliveryLink || "")}" required></div></div><div class="field-actions"><button class="button">${tr("Submit project for approval")}</button></div></form><div class="notice">${tr("This demo records the delivery link and status in this browser only.")}</div></div>`;
  }
  function adminView() {
    const projects = allProjects();
    const selectedMonth = state.adminMonth || new Date().toISOString().slice(0,7);
    const selectedRoleFilter = state.adminRoleFilter || "All";
    const completedForMonth = projects.filter(project => project.completedAt?.slice(0,7) === selectedMonth).length;
    const today = new Date().toISOString().slice(0,10);
    const hours = state.timeEntries.filter(entry => entry.date === today && (selectedRoleFilter === "All" || entry.role === selectedRoleFilter)).reduce((sum,entry) => sum + Number(entry.hours || 0),0);
    const locale = ({en:"en-US",hi:"hi-IN",gu:"gu-IN",mr:"mr-IN"})[state.language] || "en-US";
    const monthly = Array.from({length:6}, (_,index) => {
      const date = new Date(`${selectedMonth}-01T12:00:00`);
      date.setMonth(date.getMonth() - (5-index));
      const key = date.toISOString().slice(0,7);
      const count = projects.filter(project => project.completedAt?.slice(0,7) === key).length;
      return { label:date.toLocaleDateString(locale,{month:"short"}), count };
    });
    const max = Math.max(1,...monthly.map(month => month.count));
    const bars = monthly.map(month => `<div class="bar-column"><div class="bar" style="height:${Math.max(10,month.count/max*100)}%"><span>${month.count}</span></div><small>${month.label}</small></div>`).join("");
    const clients = new Set([state.names.client || roles.client.name, ...projects.map(project => project.client), ...state.requests.map(request => request.client)]);
    const freelancers = new Set([...freelancerCatalog.map(freelancer => freelancer.name), ...projects.map(project => project.freelancer), ...state.requests.map(request => request.freelancer)].filter(Boolean));
    const active = projects.filter(project => project.status !== "Completed").length;
    const completed = projects.filter(project => project.status === "Completed").length;
    return `${pageHeader("ADMINISTRATION", "Workspace overview", "Live figures from this browser’s demo records only.")}<div class="stats-grid"><div class="stat-card"><div class="micro-label">${tr("CLIENTS")}</div><div class="stat-value">${clients.size}</div><div class="stat-label">${tr("Demo profiles")}</div></div><div class="stat-card"><div class="micro-label">${tr("FREELANCERS")}</div><div class="stat-value">${freelancers.size}</div><div class="stat-label">${tr("Suggested profiles")}</div></div><div class="stat-card"><div class="micro-label">${tr("ACTIVE PROJECTS")}</div><div class="stat-value">${active}</div><div class="stat-label">${tr("Paid and in progress")}</div></div><div class="stat-card"><div class="micro-label">${tr("COMPLETED PROJECTS")}</div><div class="stat-value">${completed}</div><div class="stat-label">${tr("Across demo records")}</div></div></div><div class="content-grid"><section class="panel"><div class="section-heading"><div><p class="eyebrow">${tr("COMPLETED PROJECTS BY MONTH")}</p><h3>${tr("Monthly completion trend")}</h3></div><label class="sort-control">${tr("Month")}<input type="month" id="admin-month" value="${esc(selectedMonth)}"></label></div><div class="admin-chart">${bars}</div><div class="row-meta">${tr("Completed in selected month")}: <strong>${completedForMonth}</strong></div></section><section class="panel"><p class="eyebrow">${tr("TODAY’S LOGGED HOURS")}</p><h3>${hours.toFixed(1)} ${tr("hours")}</h3><label class="field">${tr("Show hours for")}<select id="admin-role-filter"><option ${selectedRoleFilter === "All" ? "selected" : ""}>All</option><option ${selectedRoleFilter === "Client" ? "selected" : ""}>Client</option><option ${selectedRoleFilter === "Freelancer" ? "selected" : ""}>Freelancer</option></select></label><div class="list-row"><span>${tr("Projects awaiting response")}</span><strong>${state.requests.filter(request => request.status === "Pending").length}</strong></div><div class="list-row"><span>${tr("Verification requests")}</span><strong>${state.verifications.filter(item => item.status === "Pending review").length}</strong></div></section></div><div class="panel"><p class="eyebrow">${tr("PROJECT STATUS")}</p>${projects.map(project => `<div class="list-row"><span>${esc(project.name)}</span><span class="status ${project.status === "Completed" ? "approved" : "live"}">${esc(tr(project.status))}</span></div>`).join("")}</div>`;
  }
  function verificationView() {
    const applications = state.verifications;
    return `${pageHeader("VERIFICATION", "Freelancer verification", "Review demo applications. No document images or identity numbers are stored.")}<div class="panel">${applications.map((application,index) => `<div class="admin-request"><div><span class="status ${application.status === "Verified" ? "approved" : application.status === "Rejected" ? "declined" : "pending"}">${esc(tr(application.status))}</span><h3>${esc(application.name)}</h3><p>${tr("Profile")} · ${esc(application.role)} · ${tr("Submitted")} ${esc(fmtDate(application.submittedAt?.slice(0,10)))}</p><p>${tr("Documents selected in local demo")}: ${application.resumeSelected ? tr("Resume") : ""}${application.resumeSelected && application.identitySelected ? " · " : ""}${application.identitySelected ? tr("Identity document") : ""}</p></div><div class="inline-actions">${application.status === "Pending review" ? `<button class="button small" data-action="verify-decision" data-index="${index}" data-choice="approved">${tr("Approve demo")}</button><button class="button light small" data-action="verify-decision" data-index="${index}" data-choice="rejected">${tr("Reject")}</button>` : ""}</div></div>`).join("") || `<div class="empty-state">${tr("No verification applications yet.")}</div>`}<div class="notice">${tr("This demo cannot inspect uploaded files. Real verification requires private, access-controlled storage and a secure review service.")}</div></div>`;
  }
  function descriptionView() {
    const who = person();
    const suggestedSkills = freelancerCatalog.find(item => item.name === who.name)?.skills.join(", ") || state.portfolio.skills;
    const freelancerReviews = state.reviews.filter(review => review.freelancer === who.name || allProjects().some(project => project.name === review.project && project.freelancer === who.name));
    const verification = state.verifications.find(application => application.name === who.name);
    const average = freelancerReviews.length ? (freelancerReviews.reduce((sum,review) => sum + Number(review.rating),0)/freelancerReviews.length).toFixed(1) : tr("No ratings yet");
    return `${pageHeader("FREELANCER PROFILE", "Your professional description", "Your profile is the first thing clients see in a match.")}<div class="panel"><div class="right-profile"><span class="avatar" style="width:58px;height:58px;font-size:16px">${esc(initials(who.name))}</span><div><h3 style="margin:0">${esc(who.name)}</h3><div class="profile-role">${esc(who.title)}</div></div><span class="status ${verification?.status === "Verified" ? "approved" : "pending"}">${esc(tr(verification?.status || "Not verified"))}</span></div><div class="rail-divider"></div><div class="content-grid"><div><p class="eyebrow">${tr("ABOUT")}</p><p>${esc(state.portfolio.bio)}</p><p><strong>${tr("Skills")}</strong><br>${esc(suggestedSkills)}</p><button class="button light small" data-route="settings">${tr("Edit profile")}</button></div><div><p class="eyebrow">${tr("WORKSPACE SNAPSHOT")}</p><p>${tr("Active projects")} · ${allProjects().filter(project => project.freelancer === who.name && project.status !== "Completed").length}<br>${tr("Completed in demo")} · ${allProjects().filter(project => project.freelancer === who.name && project.status === "Completed").length}<br>${tr("Client rating")} · ${average}</p></div></div></div><form id="verification-form" class="panel"><p class="eyebrow">${tr("VERIFICATION")}</p><h3>${tr("Request a verified profile")}</h3><p>${tr("Select a resume and an identity-document sample for this demo. Only document types are recorded; file contents are never uploaded or stored.")}</p><div class="form-grid"><div class="field"><label for="resume-file">${tr("Resume (demo only)")}</label><input id="resume-file" type="file" accept=".pdf,.doc,.docx"></div><div class="field"><label for="identity-file">${tr("Identity document (demo only)")}</label><input id="identity-file" type="file" accept=".pdf,.jpg,.jpeg,.png"></div></div><div class="notice">${tr("Never select a real Aadhaar or identity document here. This local demo is not a secure verification service.")}</div><button class="button small" ${verification?.status === "Pending review" ? "disabled" : ""}>${tr("Submit demo verification request")}</button></form>`;
  }
  function view() {
    const route = state.route;
    if (route === "home") return state.role === "freelancer" ? descriptionView() : homeView();
    if (route === "brief") return briefView();
    if (route === "timeline" || route === "roadmap") return roadmapView();
    if (route === "projects") return projectsView();
    if (route === "project-details") return projectDetailsView();
    if (route === "matches") return matchesView();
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
    const options = [
      ["client","✳","Sign in as a client","Bring an idea and shape a clear brief."],
      ["freelancer","↗","Sign in as a freelancer","Review requests and keep delivery on track."],
      ["admin","⌘","Sign in as an admin","See a workspace-level overview."]
    ];
<<<<<<< HEAD
    return `<div class="landing-page"><header class="landing-nav"><a class="brand" href="#" data-action="landing-home"><span class="brand-mark">u.</span> unvague</a><nav class="landing-links" aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#why-unvague">Explore</a></nav><div class="landing-controls">${globalControls()}</div><a class="button dark small nav-cta" href="#role-options">Get started <span>↗</span></a></header><main><section class="landing-hero"><div class="landing-copy"><p class="eyebrow landing-kicker"><span class="live-dot"></span> A GOOD IDEA, MADE BUILDABLE</p><h1><span class="word-accent">From an idea</span><br><span class="headline-underline">to real work.</span></h1><p class="landing-lede">Turn the half-formed thought into a plan everyone understands — then make it real, together.</p><div class="landing-actions"><a class="button dark" href="#role-options">Get started <span>↗</span></a><a class="text-link" href="#how-it-works">How it works <span>↓</span></a></div><div class="role-entry" id="role-options"><p class="micro-label">CHOOSE YOUR DEMO WORKSPACE</p><div class="role-cards">${options.map(([id,icon,label,detail]) => `<button class="role-option landing-role" data-enter-role="${id}"><span class="role-glyph">${icon}</span><span><strong>${label}</strong><small>${detail}</small></span><span class="role-arrow">↗</span></button>`).join("")}</div><p class="login-footnote">Demo sign-in — no password or account needed.</p></div></div><div class="landing-scene" role="img" aria-label="An idea moving through Unvague AI into a clear project plan and freelancer"><div class="scene-grain"></div><div class="scene-heading"><span>THE BRIEF, IN MOTION</span><span>01 — 04</span></div><svg class="flight-path" viewBox="0 0 640 520" aria-hidden="true"><path class="path-shadow" d="M75 332 C145 52 235 95 310 256 S457 447 557 152"/><path class="path-stroke" d="M75 332 C145 52 235 95 310 256 S457 447 557 152"/></svg><div class="orbit orbit-outer"></div><div class="orbit orbit-inner"></div><div class="orbit-track"><div class="orbit-node node-idea"><span class="node-icon">“</span><span class="node-name">VAGUE IDEA</span><strong>“a shop, maybe?”</strong><i>rough notes · a sketch</i></div><div class="orbit-node node-ai"><span class="node-icon">✳</span><span class="node-name">UNVAGUE AI</span><strong>Make it make sense.</strong><i>organizing the details</i></div><div class="orbit-node node-plan"><span class="node-icon">▤</span><span class="node-name">PROJECT PLAN</span><strong>Clear steps. Real scope.</strong><i>pages · budget · timing</i></div><div class="orbit-node node-maker"><span class="node-icon">↗</span><span class="node-name">THE RIGHT MAKER</span><strong>Ready to build.</strong><i>client + freelancer</i></div></div><div class="orbit-center"><div class="center-spark">✳</div><div class="typing-brand" id="typed-brand" aria-label="Unvague"></div><div class="center-caption">FROM FIRST THOUGHT<br>TO FINISHED WORK</div></div><div class="scene-foot"><span>IDEA → CLARITY → MOMENTUM</span><span class="scene-foot-mark">U<span>.</span></span></div><div class="scene-orbit-label label-top">THOUGHT, MEET STRUCTURE</div><div class="scene-orbit-label label-bottom">BUILT BETTER, TOGETHER</div></div></section><section class="how-section" id="how-it-works"><div class="section-intro" data-reveal><p class="eyebrow">THE GOOD KIND OF SIMPLE</p><h2>Less guessing.<br><span>More making.</span></h2><p>Everybody starts with the same clear picture. That’s the whole point.</p></div><div class="how-steps"><article class="how-step" data-reveal><span class="step-index">01</span><span class="step-symbol">✎</span><h3>Say the rough thing</h3><p>Drop in an idea, a note, or a few messy sentences. A perfect brief is not the price of entry.</p></article><article class="how-step" data-reveal><span class="step-index">02</span><span class="step-symbol">✳</span><h3>Shape the clear thing</h3><p>Turn what you know into scope, deliverables and next questions. Keep every detail editable.</p></article><article class="how-step" data-reveal><span class="step-index">03</span><span class="step-symbol">↗</span><h3>Make the real thing</h3><p>Client and freelancer move through the same plan, with progress that’s easy to follow.</p></article></div></section><section class="closing-section" id="why-unvague" data-reveal><div><p class="eyebrow">GOOD WORK STARTS HERE</p><h2>Clarity is a creative tool.</h2><p>Pick a demo workspace and see how a thoughtful start changes the work.</p></div><a class="button" href="#role-options">Choose your workspace <span>↑</span></a></section></main><footer class="landing-footer"><a class="brand" href="#"><span class="brand-mark">u.</span> unvague</a><span>Ideas are human. Clarity helps.</span><span>INTERACTIVE DEMO · 2026</span></footer></div>`;
=======
    return `<div class="landing-page"><header class="landing-nav"><a class="brand" href="#" data-action="landing-home"><span class="brand-mark">b.</span> Unvague</a><nav class="landing-links" aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#why-Unvague">Explore</a></nav><div class="landing-controls">${globalControls()}</div><a class="button dark small nav-cta" href="#role-options">Get started <span>↗</span></a></header><main><section class="landing-hero"><div class="landing-copy"><p class="eyebrow landing-kicker"><span class="live-dot"></span> A GOOD IDEA, MADE BUILDABLE</p><h1><span class="word-accent">From an idea</span><br><span class="headline-underline">to real work.</span></h1><p class="landing-lede">Turn the half-formed thought into a plan everyone understands — then make it real, together.</p><div class="landing-actions"><a class="button dark" href="#role-options">Get started <span>↗</span></a><a class="text-link" href="#how-it-works">How it works <span>↓</span></a></div><div class="role-entry" id="role-options"><p class="micro-label">CHOOSE YOUR DEMO WORKSPACE</p><div class="role-cards">${options.map(([id,icon,label,detail]) => `<button class="role-option landing-role" data-enter-role="${id}"><span class="role-glyph">${icon}</span><span><strong>${label}</strong><small>${detail}</small></span><span class="role-arrow">↗</span></button>`).join("")}</div><p class="login-footnote">Demo sign-in — no password or account needed.</p></div></div><div class="landing-scene" role="img" aria-label="An idea moving through Unvague AI into a clear project plan and freelancer"><div class="scene-grain"></div><div class="scene-heading"><span>THE BRIEF, IN MOTION</span><span>01 — 04</span></div><svg class="flight-path" viewBox="0 0 640 520" aria-hidden="true"><path class="path-shadow" d="M75 332 C145 52 235 95 310 256 S457 447 557 152"/><path class="path-stroke" d="M75 332 C145 52 235 95 310 256 S457 447 557 152"/></svg><div class="orbit orbit-outer"></div><div class="orbit orbit-inner"></div><div class="orbit-track"><div class="orbit-node node-idea"><span class="node-icon">“</span><span class="node-name">VAGUE IDEA</span><strong>“a shop, maybe?”</strong><i>rough notes · a sketch</i></div><div class="orbit-node node-ai"><span class="node-icon">✳</span><span class="node-name">UNVAGUE AI</span><strong>Make it make sense.</strong><i>organizing the details</i></div><div class="orbit-node node-plan"><span class="node-icon">▤</span><span class="node-name">PROJECT PLAN</span><strong>Clear steps. Real scope.</strong><i>pages · budget · timing</i></div><div class="orbit-node node-maker"><span class="node-icon">↗</span><span class="node-name">THE RIGHT MAKER</span><strong>Ready to build.</strong><i>client + freelancer</i></div></div><div class="orbit-center"><div class="center-spark">✳</div><div class="typing-brand" id="typed-brand" aria-label="Unvague"></div><div class="center-caption">FROM FIRST THOUGHT<br>TO FINISHED WORK</div></div><div class="scene-foot"><span>IDEA → CLARITY → MOMENTUM</span><span class="scene-foot-mark">BR<span>.</span></span></div><div class="scene-orbit-label label-top">THOUGHT, MEET STRUCTURE</div><div class="scene-orbit-label label-bottom">BUILT BETTER, TOGETHER</div></div></section><section class="how-section" id="how-it-works"><div class="section-intro" data-reveal><p class="eyebrow">THE GOOD KIND OF SIMPLE</p><h2>Less guessing.<br><span>More making.</span></h2><p>Everybody starts with the same clear picture. That’s the whole point.</p></div><div class="how-steps"><article class="how-step" data-reveal><span class="step-index">01</span><span class="step-symbol">✎</span><h3>Say the rough thing</h3><p>Drop in an idea, a note, or a few messy sentences. A perfect brief is not the price of entry.</p></article><article class="how-step" data-reveal><span class="step-index">02</span><span class="step-symbol">✳</span><h3>Shape the clear thing</h3><p>Turn what you know into scope, deliverables and next questions. Keep every detail editable.</p></article><article class="how-step" data-reveal><span class="step-index">03</span><span class="step-symbol">↗</span><h3>Make the real thing</h3><p>Client and freelancer move through the same plan, with progress that’s easy to follow.</p></article></div></section><section class="closing-section" id="why-Unvague" data-reveal><div><p class="eyebrow">GOOD WORK STARTS HERE</p><h2>Clarity is a creative tool.</h2><p>Pick a demo workspace and see how a thoughtful start changes the work.</p></div><a class="button" href="#role-options">Choose your workspace <span>↑</span></a></section></main><footer class="landing-footer"><a class="brand" href="#"><span class="brand-mark">b.</span> Unvague</a><span>Ideas are human. Clarity helps.</span><span>INTERACTIVE DEMO · 2026</span></footer></div>`;
>>>>>>> d47db7c73db2b4550f9bcaabdf561e332ec27556
  }
  function render() {
    document.body.classList.toggle("dark-mode", state.theme === "dark");
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = state.theme === "dark" ? "#101714" : "#f5f4ee";
    const app = document.getElementById("app");
    document.documentElement.lang = state.language || "en";
    app.innerHTML = state.role
      ? `<div class="app-shell">${header()}<div class="workspace">${rails()}</div></div>`
      : loginView();
    window.UnvagueI18n.apply(app, state.language);
    const projectPicker = app.querySelector(".project-picker");
    if (projectPicker) projectPicker.addEventListener("toggle", () => { state.timelinePickerOpen = projectPicker.open; });
    if (!state.role) animateBrand();
    revealOnScroll(app);
  }
  function revealOnScroll(root) {
    const items = root.querySelectorAll("[data-reveal]");
    if (!items.length) return;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach(item => item.classList.add("revealed"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    items.forEach(item => observer.observe(item));
  }
  function animateBrand() {
    const target = document.getElementById("typed-brand");
    if (!target) return;
    const word = "Unvague";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      target.textContent = word;
      return;
    }
    let position = 0;
    target.textContent = "";
    const typeNext = () => {
      if (!target.isConnected) return;
      target.textContent = word.slice(0, ++position);
      if (position < word.length) window.setTimeout(typeNext, 58);
    };
    window.setTimeout(typeNext, 180);
  }
  function draftFromIdea(idea) {
    const lower = idea.toLowerCase();
    const category = /\b(shop|store|products?|checkout|e-?commerce)\b/.test(lower) ? "E-commerce" : /\b(app|mobile|dashboard|platform)\b/.test(lower) ? "Digital product" : /\b(brand|logo|visual|design)\b/.test(lower) ? "Brand & design" : "Web project";
    const extracted = idea;
    const words = idea.trim().replace(/\s+/g, " ").split(" ").filter(Boolean);
    const title = words.slice(0,7).join(" ").replace(/[.,!?;:]$/, "") || "Untitled project";
    const known = [...new Set((lower.match(/react|figma|wordpress|shopify|webflow|mobile|accessibility|api|payments?|booking|branding|logo|dashboard/g) || []).map(x => x[0].toUpperCase() + x.slice(1)))];
    return { title, summary: extracted, category, skills: known.join(", ") || "", deliverables: "", deadline: "", budget: "", timelineWeeks: "", hasReferences: "", contentReady: "", scopeLevel: "" };
  }
  function analyze() {
    const input = document.getElementById("idea-input");
    const idea = input?.value || "";
    if (!idea.trim()) { toast("Add a few words about the project before analyzing."); input?.focus(); return; }
    if (analyzing) return;
    analyzing = true;
    const button = document.querySelector('[data-action="analyze"]');
    const composerNode = document.querySelector(".composer");
    const scan = document.createElement("section");
    scan.className = "scan-status";
    scan.id = "scan-status";
    scan.setAttribute("aria-live", "polite");
    scan.innerHTML = `<span class="scan-spinner" aria-hidden="true"></span><div><strong>${tr("Reading your idea…")}</strong><p>${esc(idea)}</p><span class="scan-progress"><i></i></span></div>`;
    composerNode?.after(scan);
    if (button) { button.disabled = true; button.setAttribute("aria-busy", "true"); button.textContent = tr("Scanning…"); }
    if (input) input.readOnly = true;
    window.setTimeout(() => {
      state.brief = draftFromIdea(idea);
      state.route = "brief";
      analyzing = false;
      persist();
      render();
      window.scrollTo({ top:0, behavior:"smooth" });
    }, 1650);
  }
  function createProjectRequest(freelancerId) {
    if (state.role !== "client" || !state.brief) { toast("Create and submit a brief before requesting a project."); return; }
    const freelancer = freelancerCatalog.find(item => item.id === freelancerId);
    if (!freelancer) { toast("That freelancer profile is not available."); return; }
    const budget = Number(state.brief.budget);
    if (!Number.isFinite(budget) || budget <= 0) { toast("Add a project budget to the brief before sending a request."); setRoute("brief"); return; }
    const request = {
      id:`request-${Date.now()}`, type:"project", title:state.brief.title, description:state.brief.summary,
      client:person().name, freelancer:freelancer.name, budget,
      deadline:state.brief.deadline || "", skills:state.brief.skills || state.brief.category,
      status:"Pending", paymentStatus:"Not paid", createdAt:new Date().toISOString()
    };
    state.requests.unshift(request);
    state.selectedFreelancerId = freelancer.id;
    persist();
    toast("Project request sent in this browser demo.");
    setRoute("projects");
  }
  function requestChat(freelancerId) {
    if (state.role !== "client") return;
    const freelancer = freelancerCatalog.find(item => item.id === freelancerId);
    if (!freelancer) { toast("That freelancer profile is not available."); return; }
    const existing = state.chatRequests.find(request => request.client === person().name && request.freelancer === freelancer.name && request.project === (state.brief?.title || "Project discussion"));
    if (existing) { toast(`Chat request is ${existing.status.toLowerCase()}.`); return; }
    const request = { id:`chat-${Date.now()}`, client:person().name, freelancer:freelancer.name, project:state.brief?.title || "Project discussion", clientAccepted:true, freelancerAccepted:false, status:"Pending", createdAt:new Date().toISOString() };
    state.chatRequests.unshift(request);
    persist();
    render();
    toast("Chat request sent. Messages unlock after the freelancer accepts.");
  }
  function completeDemoPayment(request) {
    const method = document.getElementById(`payment-method-${request.id}`)?.value;
    if (!method) { toast("Choose a payment option before continuing."); return; }
    request.paymentStatus = "Paid";
    request.paymentMethod = method;
    request.status = "Confirmed";
    request.updatedAt = new Date().toISOString();
    const project = {
      id:`project-${request.id}`, name:request.title, description:request.description, client:request.client,
      freelancer:request.freelancer, status:"In progress", budget:request.budget, deadline:request.deadline,
      startedAt:new Date().toISOString().slice(0,10), completedAt:"", paid:true, progress:0, skills:request.skills,
      stages:[
        { name:"Project kickoff", progress:0, deadline:request.deadline },
        { name:"Build and review", progress:0, deadline:request.deadline },
        { name:"Final handoff", progress:0, deadline:request.deadline }
      ]
    };
    state.projects.push(project);
    state.project = project;
    state.selectedProject = project.id;
    selectedProject = project.id;
    request.projectId = project.id;
    persist();
    render();
    toast("Demo payment recorded. No money was moved; the project is now active in this browser.");
  }
  function setProjectStatus(projectId, status) {
    const project = projectById(projectId) || state.project;
    project.status = status;
    project.completedAt = status === "Completed" ? new Date().toISOString().slice(0,10) : "";
    if (status === "Completed") project.progress = 100;
    state.project = project;
    state.selectedProject = project.id;
    selectedProject = project.id;
    persist();
    render();
  }
  function updateStage(form) {
    const project = projectById(document.getElementById("stage-project")?.value) || state.project;
    const stageIndex = Number(document.getElementById("stage-select").value);
    const stage = project.stages[stageIndex];
    if (!stage) return;
    const progress = Math.max(0, Math.min(100, Number(document.getElementById("stage-progress").value)));
    if (!Number.isFinite(progress)) { toast("Enter a valid progress value from 0 to 100."); return; }
    const rename = document.getElementById("stage-name").value.trim();
    if (rename) stage.name = rename;
    stage.progress = progress;
    stage.deadline = document.getElementById("stage-deadline").value || stage.deadline;
    project.progress = Math.round(project.stages.reduce((sum, item) => sum + (Number(item.progress) || 0),0) / project.stages.length);
    state.project = project;
    state.selectedProject = project.id;
    selectedProject = project.id;
    project.updatedAt = new Date().toISOString();
    persist(); render(); toast("Project timeline updated in this browser.");
  }
  document.addEventListener("click", event => {
    const target = event.target.closest("button, [data-route], .project-card");
    if (!target) {
      document.querySelectorAll(".control-wrap.open").forEach(menu => menu.classList.remove("open"));
      return;
    }
    if (target.dataset.enterRole) { setRole(target.dataset.enterRole); return; }
    if (target.dataset.pickRole) { selectedRole = target.dataset.pickRole; render(); return; }
    if (target.dataset.projectId) {
      const selected = projectById(target.dataset.projectId);
      if (selected) {
        selectedProject = selected.id;
        state.selectedProject = selected.id;
        state.project = selected;
        persist();
      }
    }
    if (target.dataset.route) { setRoute(target.dataset.route); return; }
    if (target.dataset.theme) { state.theme = target.dataset.theme; persist(); renderPreservingEdits(); return; }
    if (target.dataset.request) {
      const request = state.requests.find(item => item.id === target.dataset.request);
      if (!request) return;
      if (target.dataset.choice === "accepted") {
        request.status = "Accepted";
        request.updatedAt = new Date().toISOString();
        persist(); render(); toast("Request accepted. The client can now complete the demo payment.");
      } else if (target.dataset.choice === "declined") {
        request.status = "Declined"; request.updatedAt = new Date().toISOString();
        persist(); render(); toast("Request marked declined in this browser demo.");
      }
      return;
    }
    if (target.dataset.action === "pay-project") {
      const request = state.requests.find(item => item.id === target.dataset.requestId);
      if (request?.status === "Accepted") completeDemoPayment(request);
      return;
    }
    if (target.dataset.action === "chat-decision") {
      const chat = state.chatRequests.find(item => item.id === target.dataset.chatId);
      if (!chat) return;
      chat.freelancerAccepted = target.dataset.choice === "accepted";
      chat.status = target.dataset.choice === "accepted" ? "Accepted" : "Declined";
      chat.updatedAt = new Date().toISOString();
      if (chat.status === "Accepted") selectedConversation = chat.client === person().name ? chat.freelancer : chat.client;
      persist(); render(); toast(chat.status === "Accepted" ? "Chat accepted. The message thread is now available." : "Chat request declined.");
      return;
    }
    if (target.dataset.conversation) { selectedConversation = target.dataset.conversation; render(); return; }
    if (target.dataset.sampleIdea) {
      const ideas = {
        "online-store":"I want to launch an online shop for handmade home goods, with product pages, secure checkout, and a simple way to manage orders.",
        "mobile-app":"I need a mobile app for local fitness classes with schedules, booking, payments, and clear accessibility support.",
        "brand-website":"I’m starting a small coffee brand and need a visual identity and a responsive website to tell our story."
      };
      const input = document.getElementById("idea-input");
      if (input) { input.value = ideas[target.dataset.sampleIdea] || ""; input.focus(); }
      return;
    }
    const action = target.dataset.action;
    if (action === "enter") { setRole(selectedRole); return; }
    if (action === "theme-menu") {
      const wrapper = target.closest(".control-wrap");
      const open = wrapper.classList.toggle("open");
      target.setAttribute("aria-expanded", String(open));
      wrapper.querySelector(".control-popover").hidden = !open;
      return;
    }
    if (action === "landing-home") { event.preventDefault(); window.scrollTo({ top:0, behavior:"smooth" }); return; }
    if (action === "logout") {
      if (state.role && state.name) state.names[state.role] = state.name;
      state.name = null; state.role = null; state.route = "home"; persist(); render(); return;
    }
    if (action === "mobile-menu") { document.getElementById("left-rail")?.classList.toggle("open"); return; }
    if (action === "analyze") { analyze(); return; }
    if (action === "voice") { toggleVoice(); return; }
    if (action === "notifications") {
      const wrapper = target.closest(".notification-wrap");
      const open = wrapper.classList.toggle("open");
      target.setAttribute("aria-expanded", String(open));
      wrapper.querySelector(".notification-popover").hidden = !open;
      return;
    }
    if (action === "select-freelancer") { state.selectedFreelancerId = target.dataset.freelancerId; persist(); render(); return; }
    if (action === "request-chat") { requestChat(target.dataset.freelancerId); return; }
    if (action === "create-project-request") { createProjectRequest(target.dataset.freelancerId); return; }
    if (action === "currency") { toast("Demo currency: USD. Change it in profile settings."); return; }
    if (action === "add-stage") {
      state.project.stages.push({ name:"New project stage", progress:0, deadline:state.project.deadline }); persist(); render(); toast("Stage added. Select it in the progress form to edit."); return;
    }
    if (action === "approve-project") { setProjectStatus(target.dataset.projectId, "Completed"); toast("Delivery marked approved in this browser."); return; }
    if (action === "request-changes") { setProjectStatus(target.dataset.projectId, "In progress"); toast("Project returned to in progress in this browser."); return; }
    if (action === "verify-decision") {
      const application = state.verifications[Number(target.dataset.index)];
      if (!application) return;
      application.status = target.dataset.choice === "approved" ? "Verified" : "Rejected";
      application.updatedAt = new Date().toISOString();
      persist(); render(); toast(`Demo verification marked ${application.status.toLowerCase()}.`); return;
    }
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
    recognition.lang = ({ en:"en-US", hi:"hi-IN", gu:"gu-IN", mr:"mr-IN" })[state.language] || "en-US";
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
    const briefForm = event.target.closest("#brief-form");
    if (briefForm) updateBriefScore(briefForm);
    if (event.target.matches("[data-language]")) {
      state.language = event.target.value;
      persist(); renderPreservingEdits();
      return;
    }
    if (event.target.id === "file-picker") {
      const files = Array.from(event.target.files || []);
      attachedFiles = files.map(file => `${file.name} · ${(file.size / 1024).toFixed(0)} KB`);
      const list = document.getElementById("file-list");
      if (list) list.innerHTML = attachedFiles.map(file => `<span class="file-chip">${esc(file)}</span>`).join("");
      if (files.length) toast("File names are shown for preview only. No files are uploaded or saved.");
    }
    if (event.target.id === "match-sort") { state.matchSort = event.target.value; persist(); render(); }
    if (event.target.id === "admin-month") { state.adminMonth = event.target.value; persist(); render(); }
    if (event.target.id === "admin-role-filter") { state.adminRoleFilter = event.target.value; persist(); render(); }
    if (event.target.matches("[data-timeline-project]")) {
      state.timelineProjectIds = Array.from(document.querySelectorAll("[data-timeline-project]:checked")).map(input => input.value);
      persist(); render();
    }
    if (event.target.id === "stage-project") {
      const project = projectById(event.target.value);
      if (!project) return;
      state.project = project; state.selectedProject = project.id; selectedProject = project.id;
      persist(); render();
    }
    if (event.target.id === "stage-select") {
      const stage = state.project.stages[Number(event.target.value)];
      if (!stage) return;
      document.getElementById("stage-progress").value = stage.progress;
      document.getElementById("stage-deadline").value = stage.deadline || "";
      document.getElementById("stage-name").value = stage.name;
    }
  });
  document.addEventListener("input", event => {
    const form = event.target.closest("#brief-form");
    if (form) updateBriefScore(form);
  });
  document.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.target;
    if (form.id === "brief-form") {
      const data = Object.fromEntries(new FormData(form));
      state.brief = { ...state.brief, ...data, budget:String(data.budget || ""), timelineWeeks:String(data.timelineWeeks || "") };
      state.route = "matches";
      persist(); render(); toast(`${tr("Brief saved in this browser")} · ${completeness(state.brief)}% ${tr("complete")}.`);
    } else if (form.id === "stage-form") updateStage(form);
    else if (form.id === "message-form") {
      const text = new FormData(form).get("message").toString().trim();
      if (!text) return;
      state.messages.push({ from:person().name, conversation:otherConversationName(), text, time:new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) });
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
        const data = Object.fromEntries(new FormData(form));
        const project = projectById(data.projectId);
        if (!project || project.freelancer !== person().name) { toast("Select a project assigned to your freelancer profile."); return; }
        project.status = "Awaiting approval";
        project.client = data.client;
        project.deliveryNote = data.note.trim();
        project.deliveryLink = data.link.trim();
        project.updatedAt = new Date().toISOString();
        persist(); render(); toast("Delivery marked as awaiting client approval in this browser.");
      } else toast("Only the assigned freelancer can submit the project.");
    } else if (form.id === "review-form") {
      const data = Object.fromEntries(new FormData(form));
      const reviewer = state.names.client || roles.client.name;
      const project = projectById(data.projectId) || state.project;
      if (state.reviews.some(review => review.project === project.name && review.name === reviewer)) { toast("A review already exists for this project."); return; }
      state.reviews.push({ name:reviewer, project:project.name, freelancer:project.freelancer, rating:Number(data.rating), text:data.text.trim() });
      persist(); render(); toast("Review saved in this browser.");
    } else if (form.id === "verification-form") {
      const resumeSelected = Boolean(document.getElementById("resume-file")?.files?.length);
      const identitySelected = Boolean(document.getElementById("identity-file")?.files?.length);
      if (!resumeSelected || !identitySelected) { toast("Select both demo document samples to submit a verification request."); return; }
      const applicant = person();
      const existing = state.verifications.find(application => application.name === applicant.name);
      const application = existing || { name:applicant.name, role:applicant.title };
      application.resumeSelected = true;
      application.identitySelected = true;
      application.status = "Pending review";
      application.submittedAt = new Date().toISOString();
      if (!existing) state.verifications.unshift(application);
      persist(); render(); toast("Demo request submitted. No document file or identity number was uploaded.");
    }
  });
  render();
})();
