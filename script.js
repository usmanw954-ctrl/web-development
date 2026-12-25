/* ---------- 1. Contact form validation ---------- */
(function () {
  const form = document.getElementById("contactForm");
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const messageInput = document.getElementById("message");
  const formStatus = document.getElementById("formStatus");

  function showError(input, errorId, message) {
    document.getElementById(errorId).textContent = message;
    input.classList.add("invalid");
  }
  function clearError(input, errorId) {
    document.getElementById(errorId).textContent = "";
    input.classList.remove("invalid");
  }
  function validateName() {
    const value = nameInput.value.trim();
    if (value === "") { showError(nameInput, "nameError", "Please enter your name."); return false; }
    if (value.length < 2) { showError(nameInput, "nameError", "Name must be at least 2 characters."); return false; }
    clearError(nameInput, "nameError"); return true;
  }
  function validateEmail() {
    const value = emailInput.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (value === "") { showError(emailInput, "emailError", "Please enter your email address."); return false; }
    if (!emailPattern.test(value)) { showError(emailInput, "emailError", "Please enter a valid email address."); return false; }
    clearError(emailInput, "emailError"); return true;
  }
  function validateMessage() {
    const value = messageInput.value.trim();
    if (value === "") { showError(messageInput, "messageError", "Please write a message."); return false; }
    if (value.length < 10) { showError(messageInput, "messageError", "Message must be at least 10 characters."); return false; }
    clearError(messageInput, "messageError"); return true;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const a = validateName();
    const b = validateEmail();
    const c = validateMessage();
    if (a && b && c) {
      formStatus.classList.remove("error");
      formStatus.textContent = "Thank you, " + nameInput.value.trim() + "! Your message looks great. This demo form does not send emails yet, so you can also email me at Usmanw954@gmail.com.";
      form.reset();
    } else {
      formStatus.classList.add("error");
      formStatus.textContent = "Please fill in the required fields marked in red.";
      const firstBad = form.querySelector(".invalid");
      if (firstBad) firstBad.focus();
    }
  });
  nameInput.addEventListener("blur", validateName);
  emailInput.addEventListener("blur", validateEmail);
  messageInput.addEventListener("blur", validateMessage);
  form.addEventListener("input", function () {
    formStatus.textContent = "";
    formStatus.classList.remove("error");
  });
})();

/* ---------- 2. 3D effects ---------- */
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Starfield inside the hero: stars fly toward the viewer */
  const canvas = document.getElementById("starfield");
  const ctx = canvas.getContext("2d");
  let stars = [];
  let w = 0, h = 0;
  function resizeCanvas() {
    w = canvas.width = canvas.offsetWidth;
    h = canvas.height = canvas.offsetHeight;
  }
  function makeStar() { return { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }; }
  function drawStars() {
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      if (!reduceMotion) {
        s.z -= 0.003;
        if (s.z <= 0.05) Object.assign(s, makeStar(), { z: 1 });
      }
      const px = (s.x / s.z) * (w / 2) + w / 2;
      const py = (s.y / s.z) * (h / 2) + h / 2;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.4, (1 - s.z) * 2.4), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, " + (1 - s.z * 0.6).toFixed(2) + ")";
      ctx.fill();
    }
    if (!reduceMotion) requestAnimationFrame(drawStars);
  }
  resizeCanvas();
  stars = Array.from({ length: 170 }, makeStar);
  drawStars();
  window.addEventListener("resize", function () {
    resizeCanvas();
    if (reduceMotion) drawStars(); /* no animation loop, so redraw once after the canvas is cleared */
  });

  /* Card tilt toward the mouse */
  document.querySelectorAll(".tilt").forEach(function (card) {
    card.addEventListener("mousemove", function (e) {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform =
        "perspective(900px) rotateX(" + (-y * 14).toFixed(2) + "deg) rotateY(" + (x * 14).toFixed(2) + "deg) translateZ(12px)";
    });
    card.addEventListener("mouseleave", function () { card.style.transform = ""; });
  });

  /* Hero cube leans toward the mouse */
  document.addEventListener("mousemove", function (e) {
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    document.documentElement.style.setProperty("--tilt-x", (-y * 24).toFixed(2) + "deg");
    document.documentElement.style.setProperty("--tilt-y", (x * 24).toFixed(2) + "deg");
  });

  /* Scroll reveal */
  const revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) { revealObserver.observe(el); });
})();

/* ---------- 3. React Task Manager (reminders & due dates) ---------- */
const { useState, useEffect } = React;

const STORAGE_KEY = "react-task-manager-tasks";
const PRIORITY_LABELS = { high: "High", medium: "Medium", low: "Low" };
const UPCOMING_DAYS = 2;
const FILTERS = [
  ["all", "All"],
  ["pending", "Pending"],
  ["completed", "Completed"],
  ["today", "Due today"],
  ["upcoming", "Upcoming"],
  ["overdue", "Overdue"],
];

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function daysUntil(dueKey) {
  const parts = dueKey.split("-").map(Number);
  const due = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due - today) / 86400000);
}

function getStatus(task) {
  if (task.completed) return "done";
  if (!task.dueDate) return "none";
  const diff = daysUntil(task.dueDate);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff <= UPCOMING_DAYS) return "upcoming";
  return "later";
}

function statusText(task) {
  const status = getStatus(task);
  if (status === "done") return "Completed";
  if (status === "none") return "No due date";
  const diff = daysUntil(task.dueDate);
  if (status === "overdue") return "Overdue by " + -diff + (diff === -1 ? " day" : " days");
  if (status === "today") return "Due today";
  if (status === "upcoming") return "Due in " + diff + (diff === 1 ? " day" : " days");
  return "In " + diff + " days";
}

function matchesFilter(task, filter) {
  const status = getStatus(task);
  switch (filter) {
    case "pending": return !task.completed;
    case "completed": return task.completed;
    case "today": return status === "today";
    case "upcoming": return status === "upcoming";
    case "overdue": return status === "overdue";
    default: return true;
  }
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const list = saved ? JSON.parse(saved) : [];
    return list.map(function (t) { return Object.assign({ priority: "medium", dueDate: "" }, t); });
  } catch (e) {
    return [];
  }
}

/* Sample tasks with dates relative to today, to test every reminder state */
function makeSampleTasks() {
  const base = Date.now();
  const offset = function (days) {
    const d = new Date();
    return toDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
  };
  return [
    { id: base + 1, title: "Submit overdue report (sample)", completed: false, priority: "high", dueDate: offset(-2) },
    { id: base + 2, title: "Fix contact form bug (sample)", completed: false, priority: "high", dueDate: offset(0) },
    { id: base + 3, title: "Practice JavaScript (sample)", completed: false, priority: "medium", dueDate: offset(1) },
    { id: base + 4, title: "Update GitHub README (sample)", completed: false, priority: "low", dueDate: offset(2) },
    { id: base + 5, title: "Plan Week 6 tasks (sample)", completed: false, priority: "medium", dueDate: offset(10) },
    { id: base + 6, title: "Set up project folder (sample)", completed: true, priority: "low", dueDate: offset(-1) },
  ];
}

function Dashboard({ tasks }) {
  const total = tasks.length;
  const completed = tasks.filter(function (t) { return t.completed; }).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  const overdue = tasks.filter(function (t) { return getStatus(t) === "overdue"; });
  const dueToday = tasks.filter(function (t) { return getStatus(t) === "today"; });
  const upcoming = tasks.filter(function (t) { return getStatus(t) === "upcoming"; });
  const reminders = overdue.concat(dueToday, upcoming);

  let alertText = "No reminders right now. Nice work!";
  if (overdue.length || dueToday.length) {
    alertText = overdue.length + " overdue and " + dueToday.length + " due today. Please take care of these first.";
  }

  return (
    <div className="tm-dashboard">
      <h3 className="tm-dash-title">Dashboard</h3>
      <div className="tm-stats">
        <div className="tm-stat"><span className="tm-stat-num">{total}</span><span>Total</span></div>
        <div className="tm-stat done"><span className="tm-stat-num">{completed}</span><span>Completed</span></div>
        <div className="tm-stat pending"><span className="tm-stat-num">{pending}</span><span>Pending</span></div>
        <div className="tm-stat overdue"><span className="tm-stat-num">{overdue.length}</span><span>Overdue</span></div>
      </div>
      <div className="tm-progress-label"><span>Progress</span><span>{percent}%</span></div>
      <div className="tm-progress"><div className="tm-progress-bar" style={{ width: percent + "%" }}></div></div>

      <div className={reminders.length ? "tm-alert" : "tm-alert calm"}>{alertText}</div>

      {reminders.length > 0 && (
        <>
          <h4 className="tm-reminder-title">Reminders ({reminders.length})</h4>
          <ul className="tm-reminder-list">
            {reminders.map(function (t) {
              const s = getStatus(t);
              return (
                <li key={t.id} className={"tm-reminder-item " + s}>
                  <span className="tm-title">{t.title}</span>
                  <span className={"tm-badge " + s}>{statusText(t)}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function TaskManager() {
  const [tasks, setTasks] = useState(loadTasks);
  const [text, setText] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editPriority, setEditPriority] = useState("medium");
  const [editDue, setEditDue] = useState("");

  useEffect(function () {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch (e) {}
  }, [tasks]);

  function addTask(e) {
    e.preventDefault();
    const title = text.trim();
    if (title === "") { setError("Please enter a task."); return; }
    setTasks([...tasks, { id: Date.now(), title: title, completed: false, priority: priority, dueDate: dueDate }]);
    setText(""); setDueDate(""); setError("");
  }
  function deleteTask(id) { setTasks(tasks.filter(function (t) { return t.id !== id; })); }
  function toggleTask(id) {
    setTasks(tasks.map(function (t) { return t.id === id ? Object.assign({}, t, { completed: !t.completed }) : t; }));
  }
  function startEdit(task) {
    setEditingId(task.id);
    setEditText(task.title);
    setEditPriority(task.priority);
    setEditDue(task.dueDate || "");
  }
  function saveEdit(id) {
    const title = editText.trim();
    if (title === "") { setError("Task name cannot be empty. Type a name, or press Cancel."); return; }
    setTasks(tasks.map(function (t) {
      return t.id === id ? Object.assign({}, t, { title: title, priority: editPriority, dueDate: editDue }) : t;
    }));
    setEditingId(null);
    setError("");
  }
  function cancelEdit() { setEditingId(null); }
  function loadSamples() {
    const alreadyLoaded = tasks.some(function (t) { return /\(sample\)$/.test(t.title); });
    if (alreadyLoaded) { setError("Sample tasks are already loaded."); return; }
    setTasks([...tasks, ...makeSampleTasks()]);
    setFilter("all");
    setError("");
  }

  const visibleTasks = tasks.filter(function (t) { return matchesFilter(t, filter); });
  let emptyMessage = "No tasks match this filter.";
  if (tasks.length === 0) emptyMessage = "No tasks yet. Add your first task above or load sample tasks.";

  return (
    <div className="tm-app">
      <Dashboard tasks={tasks} />

      <form className="tm-form" onSubmit={addTask}>
        <input className="tm-input" type="text" value={text} placeholder="Add a new task..."
          onChange={function (e) { setText(e.target.value); }} />
        <input className="tm-date" type="date" value={dueDate} aria-label="Due date"
          onChange={function (e) { setDueDate(e.target.value); }} />
        <select className="tm-priority" value={priority} aria-label="Task priority"
          onChange={function (e) { setPriority(e.target.value); }}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button type="submit" className="tm-btn primary">Add</button>
      </form>
      {error && <p className="tm-error">{error}</p>}

      <div className="tm-actions">
        <button className="tm-btn ghost" onClick={loadSamples}>Load sample tasks</button>
      </div>

      <div className="tm-filters">
        {FILTERS.map(function (pair) {
          return (
            <button key={pair[0]}
              className={filter === pair[0] ? "tm-filter active" : "tm-filter"}
              onClick={function () { setFilter(pair[0]); }}>
              {pair[1]}
            </button>
          );
        })}
      </div>

      {visibleTasks.length === 0 ? (
        <p className="tm-empty">{emptyMessage}</p>
      ) : (
        <ul className="tm-list">
          {visibleTasks.map(function (task) {
            const status = getStatus(task);

            if (editingId === task.id) {
              return (
                <li key={task.id} className="tm-task">
                  <input className="tm-edit" value={editText} autoFocus
                    onChange={function (e) { setEditText(e.target.value); }}
                    onKeyDown={function (e) {
                      if (e.key === "Enter") saveEdit(task.id);
                      if (e.key === "Escape") cancelEdit();
                    }} />
                  <input className="tm-date" type="date" value={editDue} aria-label="Edit due date"
                    onChange={function (e) { setEditDue(e.target.value); }} />
                  <select className="tm-priority" value={editPriority} aria-label="Edit priority"
                    onChange={function (e) { setEditPriority(e.target.value); }}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <button className="tm-btn primary" onClick={function () { saveEdit(task.id); }}>Save</button>
                  <button className="tm-btn" onClick={cancelEdit}>Cancel</button>
                </li>
              );
            }

            return (
              <li key={task.id} className={"tm-task status-" + status + (task.completed ? " done" : "")}>
                <input type="checkbox" checked={task.completed} aria-label="Mark as completed"
                  onChange={function () { toggleTask(task.id); }} />
                <div className="tm-main">
                  <span className="tm-title">{task.title}</span>
                  {task.dueDate && <span className="tm-due">{task.dueDate} &middot; {statusText(task)}</span>}
                </div>
                {!task.completed && status === "overdue" && <span className="tm-badge overdue">Overdue</span>}
                {!task.completed && status === "today" && <span className="tm-badge today">Due today</span>}
                {!task.completed && status === "upcoming" && <span className="tm-badge upcoming">Reminder</span>}
                <span className={"tm-badge " + task.priority}>{PRIORITY_LABELS[task.priority]}</span>
                <span className={task.completed ? "tm-badge done" : "tm-badge"}>
                  {task.completed ? "Completed" : "Pending"}
                </span>
                <button className="tm-btn" onClick={function () { startEdit(task); }}>Edit</button>
                <button className="tm-btn danger" onClick={function () { deleteTask(task.id); }}>Delete</button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<TaskManager />);

/* ---------- 4. Website feedback system ---------- */
(function () {
  const KEY = "portfolio-feedback";
  const form = document.getElementById("feedbackForm");
  const nameInput = document.getElementById("fbName");
  const ratingInput = document.getElementById("fbRating");
  const commentInput = document.getElementById("fbComment");
  const statusText = document.getElementById("fbStatus");
  const list = document.getElementById("fbList");
  const empty = document.getElementById("fbEmpty");

  /* Shown on the first visit only; can be deleted */
  const samples = [
    { id: 1, name: "Sample Visitor 1", rating: 5, comment: "Clean design and the 3D effects look great.", sample: true },
    { id: 2, name: "Sample Visitor 2", rating: 4, comment: "The task manager is useful and easy to use.", sample: true }
  ];

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
  }
  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === null) return samples.slice();
      const data = JSON.parse(saved);
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return samples.slice();
    }
  }

  let items = load();
  save();

  /* textContent keeps visitor input from being run as HTML */
  function addElement(parent, tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  function render() {
    list.textContent = "";
    empty.hidden = items.length > 0;
    items.forEach(function (item) {
      const card = addElement(list, "li", "feedback-card", "");
      addElement(card, "h4", "", item.name);
      const stars = addElement(card, "span", "feedback-stars", "\u2605".repeat(item.rating) + "\u2606".repeat(5 - item.rating));
      stars.setAttribute("role", "img");
      stars.setAttribute("aria-label", item.rating + " out of 5 stars");
      addElement(card, "p", "", item.comment);
      addElement(card, "span", "feedback-meta", item.sample ? "Sample feedback" : "Submitted on " + item.date);
      const button = addElement(card, "button", "tm-btn danger", "Delete");
      button.type = "button";
      button.addEventListener("click", function () {
        items = items.filter(function (other) { return other.id !== item.id; });
        save();
        render();
      });
    });
  }

  function check(input, message) {
    document.getElementById(input.id + "Error").textContent = message;
    input.classList.toggle("invalid", message !== "");
    return message === "";
  }
  function validateName() {
    const value = nameInput.value.trim();
    return check(nameInput, value === "" ? "Please enter your name." : value.length < 2 ? "Name must be at least 2 characters." : "");
  }
  function validateRating() {
    return check(ratingInput, ratingInput.value === "" ? "Please select a rating." : "");
  }
  function validateComment() {
    const value = commentInput.value.trim();
    return check(commentInput, value === "" ? "Please write a comment." : value.length < 10 ? "Comment must be at least 10 characters." : "");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const a = validateName();
    const b = validateRating();
    const c = validateComment();
    if (!(a && b && c)) {
      statusText.classList.add("error");
      statusText.textContent = "Please fill in the required fields marked in red.";
      const firstBad = form.querySelector(".invalid");
      if (firstBad) firstBad.focus();
      return;
    }
    items.unshift({
      id: Date.now(),
      name: nameInput.value.trim(),
      rating: Number(ratingInput.value),
      comment: commentInput.value.trim(),
      date: new Date().toLocaleDateString()
    });
    save();
    render();
    form.reset();
    statusText.classList.remove("error");
    statusText.textContent = "Thank you for your feedback!";
  });
  nameInput.addEventListener("blur", validateName);
  ratingInput.addEventListener("change", validateRating);
  commentInput.addEventListener("blur", validateComment);
  form.addEventListener("input", function () {
    statusText.textContent = "";
    statusText.classList.remove("error");
  });

  render();
})();
