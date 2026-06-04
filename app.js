const BRANCHES = [
  { id: "vrutky", name: "Vrútky" },
  { id: "kosice", name: "Košice" }
];

const SECTIONS = [
  { id: "week", title: "Čo treba spraviť najbližší týždeň", adminOnly: true },
  { id: "buy", title: "Čo treba kúpiť" },
  { id: "repair", title: "Čo treba opraviť" },
  { id: "todo", title: "Čo treba urobiť" },
  { id: "notes", title: "Poznámky / dôležité odkazy" }
];

const PRIORITIES = [
  { id: "low", title: "Nízka" },
  { id: "normal", title: "Normálna" },
  { id: "important", title: "Dôležitá" },
  { id: "urgent", title: "Urgentná" }
];

const STATUSES = [
  { id: "new", title: "Nové" },
  { id: "progress", title: "Rieši sa" },
  { id: "done", title: "Hotové" }
];

const TAGS = ["kurz", "kancelária", "nákup", "oprava", "dokumenty", "študenti", "lektori"];
const STORAGE_KEY = "zamas-zapisnik-state-v1";

const now = new Date();
const daysAgo = (days) => new Date(now.getTime() - days * 86400000).toISOString();
const dayLabel = (iso) => new Intl.DateTimeFormat("sk-SK", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
const simpleDate = (iso) => new Intl.DateTimeFormat("sk-SK", { dateStyle: "medium" }).format(new Date(iso));

const seedState = {
  currentUserId: "eva",
  activeBranch: "vrutky",
  activeSection: "week",
  users: [
    { id: "eva", name: "Eva Wedra", email: "eva@zamas.sk", role: "admin", branches: ["vrutky", "kosice"], notifications: ["vrutky", "kosice"], active: true },
    { id: "zuzka", name: "Zuzka", email: "zuzka@zamas.sk", role: "user", branches: ["vrutky"], notifications: ["vrutky"], active: true },
    { id: "ema", name: "Ema", email: "ema@zamas.sk", role: "user", branches: ["vrutky", "kosice"], notifications: ["vrutky"], active: true },
    { id: "maria", name: "Mária", email: "maria@zamas.sk", role: "user", branches: ["kosice"], notifications: ["kosice"], active: true }
  ],
  tasks: [
    {
      id: "t1",
      branch: "vrutky",
      section: "week",
      title: "Pripraviť miestnosť pred víkendovým kurzom",
      description: "Skontrolovať lehátka, čisté uteráky, dezinfekciu a menovky pre študentov.",
      assignee: "ema",
      author: "eva",
      status: "progress",
      priority: "urgent",
      tags: ["kurz", "študenti"],
      createdAt: daysAgo(1),
      completedAt: null,
      recurring: true,
      photo: "",
      comments: [{ author: "zuzka", text: "Uteráky sú vyprané, treba už len dezinfekciu.", at: daysAgo(0.4) }]
    },
    {
      id: "t2",
      branch: "vrutky",
      section: "buy",
      title: "Kúpiť papierové utierky",
      description: "Doplniť aspoň dve balenia do kancelárie.",
      assignee: "zuzka",
      author: "zuzka",
      status: "new",
      priority: "important",
      tags: ["nákup", "kancelária"],
      createdAt: daysAgo(0.8),
      completedAt: null,
      recurring: false,
      photo: "",
      comments: []
    },
    {
      id: "t3",
      branch: "kosice",
      section: "repair",
      title: "Opraviť uvoľnenú kľučku na učebni",
      description: "Dvere sa zle zatvárajú, treba preveriť pred ďalším kurzom.",
      assignee: "maria",
      author: "eva",
      status: "new",
      priority: "important",
      tags: ["oprava", "kurz"],
      createdAt: daysAgo(2),
      completedAt: null,
      recurring: false,
      photo: "",
      comments: []
    },
    {
      id: "t4",
      branch: "vrutky",
      section: "notes",
      title: "Odkaz na nový formulár pre študentov",
      description: "Pridať link do interných materiálov a skontrolovať, či ho majú lektori.",
      assignee: "eva",
      author: "eva",
      status: "done",
      priority: "normal",
      tags: ["dokumenty", "lektori"],
      createdAt: daysAgo(4),
      completedAt: daysAgo(3),
      recurring: false,
      photo: "",
      comments: []
    }
  ],
  notifications: [
    { id: "n1", branch: "vrutky", userId: "eva", text: "Zuzka pridala komentár k úlohe Pripraviť miestnosť.", at: daysAgo(0.4), read: false, taskId: "t1" },
    { id: "n2", branch: "vrutky", userId: "ema", text: "Eva ti priradila úlohu Pripraviť miestnosť pred kurzom.", at: daysAgo(1), read: false, taskId: "t1" }
  ],
  invites: []
};

let state = loadState();
let deferredInstallPrompt = null;

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : structuredClone(seedState);
  } catch {
    return structuredClone(seedState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function currentUser() {
  return state.users.find((user) => user.id === state.currentUserId) || state.users[0];
}

function canAccessBranch(user, branch) {
  return user.role === "admin" || user.branches.includes(branch);
}

function availableBranches() {
  const user = currentUser();
  return BRANCHES.filter((branch) => canAccessBranch(user, branch.id));
}

function branchName(id) {
  return BRANCHES.find((branch) => branch.id === id)?.name || id;
}

function userName(id) {
  return state.users.find((user) => user.id === id)?.name || "Nepriradené";
}

function sectionTitle(id) {
  return SECTIONS.find((section) => section.id === id)?.title || id;
}

function priorityTitle(id) {
  return PRIORITIES.find((priority) => priority.id === id)?.title || id;
}

function statusTitle(id) {
  return STATUSES.find((status) => status.id === id)?.title || id;
}

function openTasks() {
  return state.tasks.filter((task) => !isArchived(task));
}

function isArchived(task) {
  if (task.status !== "done" || !task.completedAt) return false;
  return Date.now() - new Date(task.completedAt).getTime() > 2 * 86400000;
}

function visibleTasks(includeArchive = false) {
  const user = currentUser();
  return state.tasks.filter((task) => canAccessBranch(user, task.branch) && (includeArchive || !isArchived(task)));
}

function filteredTasks() {
  const query = document.querySelector("#searchInput").value.trim().toLowerCase();
  const priority = document.querySelector("#priorityFilter").value;
  return visibleTasks()
    .filter((task) => task.branch === state.activeBranch && task.section === state.activeSection)
    .filter((task) => priority === "all" || task.priority === priority)
    .filter((task) => {
      if (!query) return true;
      const haystack = [task.title, task.description, task.tags.join(" "), userName(task.assignee), userName(task.author)].join(" ").toLowerCase();
      return haystack.includes(query);
    })
    .sort(sortTasks);
}

function sortTasks(a, b) {
  const weight = { urgent: 4, important: 3, normal: 2, low: 1 };
  if (a.status === "done" && b.status !== "done") return 1;
  if (b.status === "done" && a.status !== "done") return -1;
  return weight[b.priority] - weight[a.priority] || new Date(b.createdAt) - new Date(a.createdAt);
}

function render() {
  ensureBranchAccess();
  renderUsersSelect();
  renderBranchTabs();
  renderAdminVisibility();
  renderSections();
  renderToday();
  renderTasks();
  renderNotificationBadge();
  saveState();
}

function ensureBranchAccess() {
  const allowed = availableBranches();
  if (!allowed.some((branch) => branch.id === state.activeBranch)) {
    state.activeBranch = allowed[0]?.id || "vrutky";
  }
}

function renderUsersSelect() {
  const select = document.querySelector("#currentUser");
  select.innerHTML = state.users
    .filter((user) => user.active)
    .map((user) => `<option value="${user.id}" ${user.id === state.currentUserId ? "selected" : ""}>${user.name} · ${user.role === "admin" ? "admin" : "používateľ"}</option>`)
    .join("");
}

function renderBranchTabs() {
  const tabs = document.querySelector("#branchTabs");
  tabs.innerHTML = availableBranches()
    .map((branch) => `<button type="button" class="${branch.id === state.activeBranch ? "active" : ""}" data-branch="${branch.id}">${branch.name}</button>`)
    .join("");
}

function renderAdminVisibility() {
  document.querySelectorAll(".admin-only").forEach((element) => {
    element.hidden = currentUser().role !== "admin";
  });
}

function renderSections() {
  const grid = document.querySelector("#sectionGrid");
  const tasks = visibleTasks().filter((task) => task.branch === state.activeBranch);
  grid.innerHTML = SECTIONS.map((section) => {
    const count = tasks.filter((task) => task.section === section.id && task.status !== "done").length;
    return `
      <button type="button" class="section-card ${section.id === state.activeSection ? "active" : ""}" data-section="${section.id}">
        <strong>${section.title}</strong>
        <span>${count} otvorené</span>
      </button>
    `;
  }).join("");
}

function renderToday() {
  const list = document.querySelector("#todayList");
  const tasks = visibleTasks()
    .filter((task) => task.branch === state.activeBranch && task.status !== "done")
    .filter((task) => ["urgent", "important"].includes(task.priority) || task.section === "week")
    .sort(sortTasks)
    .slice(0, 5);

  if (!tasks.length) {
    list.innerHTML = `<div class="empty-state">Na dnes tu nie je nič urgentné. Pekný pokojný prehľad.</div>`;
    return;
  }

  list.innerHTML = tasks.map((task) => `
    <article class="today-item priority-${task.priority}">
      <span class="priority-dot"></span>
      <div>
        <strong>${escapeHtml(task.title)}</strong>
        <div class="muted">${sectionTitle(task.section)} · ${userName(task.assignee)}</div>
      </div>
      <button class="mini-button" type="button" data-focus-task="${task.id}">Otvoriť</button>
    </article>
  `).join("");
}

function renderTasks() {
  document.querySelector("#activeBranchLabel").textContent = branchName(state.activeBranch);
  document.querySelector("#activeSectionTitle").textContent = sectionTitle(state.activeSection);
  const list = document.querySelector("#taskList");
  const tasks = filteredTasks();

  if (!tasks.length) {
    list.innerHTML = `<div class="empty-state">V tejto sekcii zatiaľ nič nie je.</div>`;
    return;
  }

  list.innerHTML = tasks.map(renderTaskCard).join("");
}

function renderTaskCard(task) {
  const done = task.status === "done";
  const archived = isArchived(task);
  const canFinish = currentUser().role === "admin" || task.assignee === currentUser().id;
  const canEdit = currentUser().role === "admin" || task.author === currentUser().id;
  return `
    <article class="task-card ${done ? "done" : ""} ${archived ? "archived" : ""}" data-task-card="${task.id}">
      <header>
        <div>
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
          <div class="task-meta">
            <span class="badge status-${task.status}">${statusTitle(task.status)}</span>
            <span class="badge priority-${task.priority}">${priorityTitle(task.priority)}</span>
            <span class="badge">${branchName(task.branch)}</span>
            <span class="badge">${userName(task.assignee)}</span>
          </div>
        </div>
        <small class="muted">${simpleDate(task.createdAt)}</small>
      </header>
      <p class="task-description">${escapeHtml(task.description || "Bez popisu")}</p>
      <div class="tags">${task.tags.map((tag) => `<span class="chip">${escapeHtml(tag)}</span>`).join("")}</div>
      ${task.photo ? `<img class="task-photo" src="${task.photo}" alt="Fotka k úlohe ${escapeHtml(task.title)}">` : ""}
      <div class="task-actions">
        ${canFinish && !done ? `<button class="mini-button" type="button" data-done="${task.id}">Hotovo</button>` : ""}
        <button class="mini-button" type="button" data-comment="${task.id}">Komentovať</button>
        <button class="mini-button" type="button" data-status="${task.id}">Zmeniť stav</button>
        ${canEdit ? `<button class="mini-button" type="button" data-edit="${task.id}">Upraviť</button>` : ""}
      </div>
    </article>
  `;
}

function renderNotificationBadge() {
  const unread = notificationsForCurrentUser().filter((item) => !item.read).length;
  document.querySelector("#notificationBadge").textContent = unread;
  if ("setAppBadge" in navigator) {
    unread ? navigator.setAppBadge(unread).catch(() => {}) : navigator.clearAppBadge().catch(() => {});
  }
}

function notificationsForCurrentUser() {
  const user = currentUser();
  return state.notifications
    .filter((item) => (item.userId === user.id || user.role === "admin") && canAccessBranch(user, item.branch))
    .sort((a, b) => new Date(b.at) - new Date(a.at));
}

function openDrawer(title, kicker, content) {
  document.querySelector("#drawerTitle").textContent = title;
  document.querySelector("#drawerKicker").textContent = kicker;
  document.querySelector("#drawerContent").innerHTML = content;
  const drawer = document.querySelector("#drawer");
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  const drawer = document.querySelector("#drawer");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
}

function openTaskForm(taskId = null) {
  const task = taskId ? state.tasks.find((item) => item.id === taskId) : null;
  const section = SECTIONS.find((item) => item.id === (task?.section || state.activeSection));
  if (!task && section?.adminOnly && currentUser().role !== "admin") {
    openDrawer("Sekcia iba pre admina", "Práva", `<p>Úlohy do sekcie „najbližší týždeň“ môže pridávať iba hlavný admin.</p>`);
    return;
  }

  const template = document.querySelector("#taskFormTemplate").content.cloneNode(true);
  const wrapper = document.createElement("div");
  wrapper.append(template);
  openDrawer(task ? "Upraviť úlohu" : "Nová úloha", branchName(state.activeBranch), wrapper.innerHTML);

  const form = document.querySelector("#taskForm");
  fillSelect(form.section, SECTIONS.filter((item) => currentUser().role === "admin" || !item.adminOnly), "title", task?.section || state.activeSection);
  fillSelect(form.assignee, usersForBranch(state.activeBranch), "name", task?.assignee || currentUser().id);
  fillSelect(form.priority, PRIORITIES, "title", task?.priority || "normal");
  fillSelect(form.status, STATUSES, "title", task?.status || "new");
  document.querySelector(".tag-picker").innerHTML = TAGS.map((tag) => `
    <label class="chip"><input type="checkbox" name="tags" value="${tag}" ${(task?.tags || []).includes(tag) ? "checked" : ""}> ${tag}</label>
  `).join("");

  if (task) {
    form.title.value = task.title;
    form.description.value = task.description;
    form.recurring.checked = task.recurring;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const photoFile = form.photo.files[0];
    const payload = {
      title: formData.get("title").trim(),
      description: formData.get("description").trim(),
      branch: state.activeBranch,
      section: formData.get("section"),
      assignee: formData.get("assignee"),
      priority: formData.get("priority"),
      status: formData.get("status"),
      tags: formData.getAll("tags"),
      recurring: Boolean(formData.get("recurring"))
    };
    if (photoFile) payload.photo = await fileToDataUrl(photoFile);
    saveTask(task, payload);
    closeDrawer();
    render();
  });
}

function saveTask(existingTask, payload) {
  if (existingTask) {
    const before = { ...existingTask };
    Object.assign(existingTask, payload);
    if (payload.status === "done" && before.status !== "done") existingTask.completedAt = new Date().toISOString();
    if (payload.status !== "done") existingTask.completedAt = null;
    notifyForTask(existingTask, changeText(before, existingTask));
  } else {
    const task = {
      id: crypto.randomUUID(),
      ...payload,
      author: currentUser().id,
      createdAt: new Date().toISOString(),
      completedAt: payload.status === "done" ? new Date().toISOString() : null,
      comments: [],
      photo: payload.photo || ""
    };
    state.tasks.push(task);
    notifyForTask(task, `Nová úloha: ${task.title}`);
    if (task.assignee) addNotification(task.assignee, task.branch, `Bola ti priradená úloha: ${task.title}`, task.id);
  }
}

function changeText(before, after) {
  if (before.priority !== after.priority) return `Zmena priority: ${after.title}`;
  if (before.status !== after.status) return `Zmena stavu: ${after.title} je ${statusTitle(after.status).toLowerCase()}`;
  if (before.assignee !== after.assignee) return `Zmena priradenia: ${after.title}`;
  return `Upravená úloha: ${after.title}`;
}

function usersForBranch(branch) {
  return state.users.filter((user) => user.active && canAccessBranch(user, branch));
}

function fillSelect(select, items, labelKey, selectedId) {
  select.innerHTML = items.map((item) => `<option value="${item.id}" ${item.id === selectedId ? "selected" : ""}>${item[labelKey]}</option>`).join("");
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function openComments(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  const comments = task.comments.length
    ? task.comments.map((comment) => `
      <article class="comment">
        <div class="comment-head"><strong>${userName(comment.author)}</strong><small>${dayLabel(comment.at)}</small></div>
        <p>${escapeHtml(comment.text)}</p>
      </article>
    `).join("")
    : `<div class="empty-state">Zatiaľ bez komentárov.</div>`;
  openDrawer("Komentáre", task.title, `
    <div class="comments">${comments}</div>
    <form class="comment-form" id="commentForm">
      <label>Nový komentár<textarea name="comment" rows="3" required></textarea></label>
      <button class="primary-button" type="submit">Pridať komentár</button>
    </form>
  `);
  document.querySelector("#commentForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = new FormData(event.target).get("comment").trim();
    task.comments.push({ author: currentUser().id, text, at: new Date().toISOString() });
    notifyForTask(task, `Nový komentár k úlohe: ${task.title}`);
    closeDrawer();
    render();
  });
}

function markDone(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  task.status = "done";
  task.completedAt = new Date().toISOString();
  notifyForTask(task, `Úloha označená ako hotová: ${task.title}`);
  render();
}

function cycleStatus(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  const index = STATUSES.findIndex((status) => status.id === task.status);
  task.status = STATUSES[(index + 1) % STATUSES.length].id;
  task.completedAt = task.status === "done" ? new Date().toISOString() : null;
  notifyForTask(task, `Zmena stavu: ${task.title} je ${statusTitle(task.status).toLowerCase()}`);
  render();
}

function notifyForTask(task, text) {
  const recipients = new Set(["eva", task.assignee]);
  state.users
    .filter((user) => user.active && user.notifications.includes(task.branch))
    .forEach((user) => recipients.add(user.id));
  recipients.forEach((userId) => addNotification(userId, task.branch, text, task.id));
}

function addNotification(userId, branch, text, taskId) {
  state.notifications.push({
    id: crypto.randomUUID(),
    branch,
    userId,
    text,
    at: new Date().toISOString(),
    read: false,
    taskId
  });
}

function openNotifications() {
  const items = notificationsForCurrentUser();
  openDrawer("Notifikačné centrum", currentUser().name, `
    <div class="notification-list">
      ${items.length ? items.map((item) => `
        <article class="comment">
          <div class="comment-head"><strong>${branchName(item.branch)}</strong><small>${dayLabel(item.at)}</small></div>
          <p>${escapeHtml(item.text)}</p>
          <button class="mini-button" type="button" data-focus-task="${item.taskId}">Otvoriť úlohu</button>
        </article>
      `).join("") : `<div class="empty-state">Žiadne notifikácie.</div>`}
    </div>
    <button class="soft-button" id="markNotificationsRead" type="button">Označiť ako prečítané</button>
  `);
  document.querySelector("#markNotificationsRead")?.addEventListener("click", () => {
    items.forEach((item) => item.read = true);
    closeDrawer();
    render();
  });
}

function openArchive() {
  const accessible = availableBranches();
  openDrawer("Archív", "Hotové úlohy po 2 dňoch", `
    <form class="filters-form" id="archiveFilters">
      <div class="archive-filters">
        <label>Pobočka<select name="branch">
          <option value="all">Všetky povolené</option>
          ${accessible.map((branch) => `<option value="${branch.id}">${branch.name}</option>`).join("")}
        </select></label>
        <label>Sekcia<select name="section">
          <option value="all">Všetky sekcie</option>
          ${SECTIONS.map((section) => `<option value="${section.id}">${section.title}</option>`).join("")}
        </select></label>
        <label>Používateľ<select name="user">
          <option value="all">Všetci</option>
          ${state.users.map((user) => `<option value="${user.id}">${user.name}</option>`).join("")}
        </select></label>
        <label>Stav<select name="status">
          <option value="all">Všetky stavy</option>
          ${STATUSES.map((status) => `<option value="${status.id}">${status.title}</option>`).join("")}
        </select></label>
      </div>
    </form>
    <div class="archive-list" id="archiveList"></div>
  `);
  const form = document.querySelector("#archiveFilters");
  const draw = () => {
    const data = new FormData(form);
    const tasks = visibleTasks(true)
      .filter(isArchived)
      .filter((task) => data.get("branch") === "all" || task.branch === data.get("branch"))
      .filter((task) => data.get("section") === "all" || task.section === data.get("section"))
      .filter((task) => data.get("user") === "all" || task.assignee === data.get("user"))
      .filter((task) => data.get("status") === "all" || task.status === data.get("status"));
    document.querySelector("#archiveList").innerHTML = tasks.length
      ? tasks.map(renderTaskCard).join("")
      : `<div class="empty-state">Archív je pre tieto filtre prázdny.</div>`;
  };
  form.addEventListener("change", draw);
  draw();
}

function openRecurring() {
  const tasks = visibleTasks(true).filter((task) => task.branch === state.activeBranch && task.recurring);
  openDrawer("Opakované úlohy", branchName(state.activeBranch), `
    <div class="recurring-list">
      ${tasks.length ? tasks.map((task) => `
        <article class="comment">
          <div class="comment-head"><strong>${escapeHtml(task.title)}</strong><small>${sectionTitle(task.section)}</small></div>
          <p>${escapeHtml(task.description)}</p>
          <button class="mini-button" type="button" data-clone-recurring="${task.id}">Vytvoriť dnešnú kópiu</button>
        </article>
      `).join("") : `<div class="empty-state">V tejto pobočke zatiaľ nie sú opakované úlohy.</div>`}
    </div>
  `);
}

function cloneRecurring(taskId) {
  const source = state.tasks.find((task) => task.id === taskId);
  const copy = {
    ...structuredClone(source),
    id: crypto.randomUUID(),
    status: "new",
    createdAt: new Date().toISOString(),
    completedAt: null,
    comments: [],
    title: `${source.title} · dnes`
  };
  state.tasks.push(copy);
  notifyForTask(copy, `Vytvorená opakovaná úloha: ${copy.title}`);
  closeDrawer();
  render();
}

function openUsers() {
  if (currentUser().role !== "admin") return;
  openDrawer("Používatelia", "Správa prístupov", `
    <form class="invite-form" id="inviteForm">
      <label>Meno<input name="name" required></label>
      <label>E-mail<input name="email" type="email" required></label>
      <fieldset>
        <legend>Prístup do pobočiek</legend>
        <label class="chip"><input type="checkbox" name="branches" value="vrutky" checked> Vrútky</label>
        <label class="chip"><input type="checkbox" name="branches" value="kosice"> Košice</label>
      </fieldset>
      <button class="primary-button" type="submit">Poslať pozvánku</button>
    </form>
    <div class="notification-list" id="usersList"></div>
  `);
  drawUsers();
  document.querySelector("#inviteForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    const user = {
      id: crypto.randomUUID(),
      name: data.get("name"),
      email: data.get("email"),
      role: "user",
      branches: data.getAll("branches"),
      notifications: data.getAll("branches"),
      active: true
    };
    state.users.push(user);
    state.invites.push({ email: user.email, at: new Date().toISOString() });
    drawUsers();
    render();
  });
}

function drawUsers() {
  const list = document.querySelector("#usersList");
  if (!list) return;
  list.innerHTML = state.users.map((user) => `
    <article class="user-row">
      <div>
        <strong>${escapeHtml(user.name)}</strong>
        <small class="muted">${escapeHtml(user.email)} · ${user.role === "admin" ? "hlavný admin" : branchList(user.branches)}</small>
      </div>
      ${user.role !== "admin" ? `<button class="mini-button" type="button" data-toggle-user="${user.id}">${user.active ? "Zrušiť prístup" : "Obnoviť"}</button>` : ""}
    </article>
  `).join("");
}

function branchList(ids) {
  return ids.map(branchName).join(", ");
}

function focusTask(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task || !canAccessBranch(currentUser(), task.branch)) return;
  state.activeBranch = task.branch;
  state.activeSection = task.section;
  closeDrawer();
  render();
  requestAnimationFrame(() => {
    document.querySelector(`[data-task-card="${taskId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.dataset.branch) {
    state.activeBranch = target.dataset.branch;
    render();
  }
  if (target.dataset.section) {
    state.activeSection = target.dataset.section;
    render();
  }
  if (target.id === "newTaskButton") openTaskForm();
  if (target.id === "closeDrawer") closeDrawer();
  if (target.id === "notificationButton") openNotifications();
  if (target.id === "archiveButton") openArchive();
  if (target.id === "recurringButton") openRecurring();
  if (target.id === "usersButton") openUsers();
  if (target.dataset.comment) openComments(target.dataset.comment);
  if (target.dataset.done) markDone(target.dataset.done);
  if (target.dataset.status) cycleStatus(target.dataset.status);
  if (target.dataset.edit) openTaskForm(target.dataset.edit);
  if (target.dataset.focusTask) focusTask(target.dataset.focusTask);
  if (target.dataset.cloneRecurring) cloneRecurring(target.dataset.cloneRecurring);
  if (target.dataset.toggleUser) {
    const user = state.users.find((item) => item.id === target.dataset.toggleUser);
    user.active = !user.active;
    drawUsers();
    render();
  }
});

document.querySelector("#currentUser").addEventListener("change", (event) => {
  state.currentUserId = event.target.value;
  render();
});

document.querySelector("#searchInput").addEventListener("input", renderTasks);
document.querySelector("#priorityFilter").addEventListener("change", renderTasks);
document.querySelector("#drawer").addEventListener("click", (event) => {
  if (event.target.id === "drawer") closeDrawer();
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.querySelector("#installButton").hidden = false;
});

document.querySelector("#installButton").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.querySelector("#installButton").hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

if (location.hash === "#notifications") {
  setTimeout(openNotifications, 200);
}

render();
