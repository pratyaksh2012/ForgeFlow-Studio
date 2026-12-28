import type { AssetItem, Project, ProjectFile, ProjectTemplate } from '../types/ide';
import { createId, getBaseName } from './id';
import { detectLanguage } from './fileIcons';

const HERO_IMG = './src/assets/images/template_landing_hero_1798373737965.jpg';
const WORK_IMG = './src/assets/images/template_portfolio_shot_1798373736807.jpg';
const AVATAR_IMG = './src/assets/images/template_asset_avatar_1798373738350.jpg';

export const STARTER_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'html-css-js',
    name: 'HTML / CSS / JS App',
    description: 'Interactive web app with clean separation of markup, styles, and JavaScript.',
    language: 'HTML/CSS/JS',
    framework: 'Web Standard',
    runtimeMode: 'browser',
    runtimeNote: 'Executes natively inside the sandboxed browser preview.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        protected: true,
        content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pulse Taskboard</title>
  <link rel="stylesheet" href="styles/main.css" />
</head>
<body>
  <main class="shell">
    <header class="header">
      <div>
        <h1>Sprint Board</h1>
        <p class="subtitle">Track tasks locally in browser storage.</p>
      </div>
      <div class="summary" id="summary">0 completed</div>
    </header>

    <form class="composer" id="taskForm">
      <input id="taskInput" type="text" placeholder="Add a new engineering task..." autocomplete="off" required />
      <select id="prioritySelect" aria-label="Priority">
        <option value="Normal">Normal</option>
        <option value="High">High</option>
        <option value="Low">Low</option>
      </select>
      <button type="submit">Add Task</button>
    </form>

    <div class="filters" role="group" aria-label="Filter tasks">
      <button class="filter-btn active" data-filter="all">All</button>
      <button class="filter-btn" data-filter="open">Open</button>
      <button class="filter-btn" data-filter="done">Completed</button>
    </div>

    <ul class="task-list" id="taskList"></ul>
  </main>
  <script src="src/app.js"></script>
</body>
</html>
`,
      },
      {
        path: 'styles',
        isDirectory: true,
        content: '',
      },
      {
        path: 'styles/main.css',
        content: `:root {
  --bg: #0b0e14;
  --surface: #131722;
  --border: #232a3b;
  --text: #e6eaf2;
  --muted: #8b96ad;
  --accent: #3b82f6;
  --accent-hover: #60a5fa;
  --ok: #10b981;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  padding: 40px 20px;
}

.shell {
  max-width: 720px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 28px;
}

h1 {
  margin: 0;
  font-size: 28px;
  letter-spacing: -0.02em;
}

.subtitle {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 14px;
}

.summary {
  font-family: ui-monospace, monospace;
  font-size: 13px;
  color: var(--muted);
}

.composer {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}

.composer input,
.composer select {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
}

.composer input {
  flex: 1;
}

.composer button {
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 10px 18px;
  font-weight: 600;
  cursor: pointer;
}

.composer button:hover {
  background: var(--accent-hover);
}

.filters {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
}

.filter-btn {
  background: transparent;
  color: var(--muted);
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 6px 12px;
  font-size: 13px;
  cursor: pointer;
}

.filter-btn.active {
  background: var(--surface);
  color: var(--text);
  border-color: var(--border);
}

.task-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 10px;
  overflow: hidden;
  background: var(--surface);
}

.task-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
}

.task-item:last-child {
  border-bottom: none;
}

.task-item.done .task-title {
  text-decoration: line-through;
  color: var(--muted);
}

.task-title {
  flex: 1;
  font-size: 14px;
}

.task-meta {
  font-size: 12px;
  color: var(--muted);
  font-family: ui-monospace, monospace;
}

.del-btn {
  background: transparent;
  border: none;
  color: var(--muted);
  cursor: pointer;
  font-size: 13px;
}

.del-btn:hover {
  color: #ef4444;
}

.empty {
  padding: 36px 20px;
  text-align: center;
  color: var(--muted);
  font-size: 14px;
}
`,
      },
      {
        path: 'src',
        isDirectory: true,
        content: '',
      },
      {
        path: 'src/app.js',
        content: `const initialTasks = [
  { id: 1, title: 'Audit responsive spacing at 375px', priority: 'High', done: true },
  { id: 2, title: 'Implement keyboard shortcuts guide', priority: 'Normal', done: false },
  { id: 3, title: 'Verify sandboxed iframe error logging', priority: 'High', done: false },
];

let tasks = initialTasks;
let activeFilter = 'all';

const form = document.getElementById('taskForm');
const input = document.getElementById('taskInput');
const prioritySelect = document.getElementById('prioritySelect');
const list = document.getElementById('taskList');
const summary = document.getElementById('summary');
const filterBtns = document.querySelectorAll('.filter-btn');

function render() {
  const completedCount = tasks.filter((t) => t.done).length;
  summary.textContent = completedCount + ' / ' + tasks.length + ' completed';

  const visible = tasks.filter((t) => {
    if (activeFilter === 'open') return !t.done;
    if (activeFilter === 'done') return t.done;
    return true;
  });

  if (visible.length === 0) {
    list.innerHTML = '<li class="empty">No tasks match this filter.</li>';
    return;
  }

  list.innerHTML = '';
  visible.forEach((task) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = task.done;
    cb.addEventListener('change', () => {
      task.done = cb.checked;
      console.log('Toggled task:', task.title, '->', task.done);
      render();
    });

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    const meta = document.createElement('span');
    meta.className = 'task-meta';
    meta.textContent = task.priority;

    const del = document.createElement('button');
    del.className = 'del-btn';
    del.textContent = 'Remove';
    del.addEventListener('click', () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      render();
    });

    li.append(cb, title, meta, del);
    list.appendChild(li);
  });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = input.value.trim();
  if (!value) return;
  tasks.unshift({
    id: Date.now(),
    title: value,
    priority: prioritySelect.value,
    done: false,
  });
  input.value = '';
  console.log('Added task:', value);
  render();
});

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    render();
  });
});

render();
console.log('Sprint Board ready with', tasks.length, 'tasks.');
`,
      },
      {
        path: 'data',
        isDirectory: true,
        content: '',
      },
      {
        path: 'data/config.json',
        content: `{
  "appName": "Sprint Board",
  "version": "1.0.0",
  "defaultFilter": "all"
}
`,
      },
      {
        path: 'README.md',
        content: `# Sprint Board

Built with standard HTML, CSS, and JavaScript inside **FORGEFLOW**.

## Features
- Add tasks with priority levels
- Filter by All, Open, or Completed
- Instant console logging to the IDE Console tab
`,
      },
    ],
  },
  {
    id: 'landing-page',
    name: 'Product Landing Page',
    description: 'Editorial product launch page featuring responsive grid layout and local studio photography.',
    language: 'HTML/CSS/JS',
    framework: 'Responsive Web',
    runtimeMode: 'browser',
    runtimeNote: 'Executes natively inside the sandboxed browser preview.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        protected: true,
        content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Monolith Workbench</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="topbar">
    <a class="brand" href="#">Monolith</a>
    <nav class="nav">
      <a href="#features">Capabilities</a>
      <a href="#studio">Studio</a>
      <a href="#waitlist">Access</a>
    </nav>
    <a class="cta-sm" href="#waitlist">Request Access</a>
  </header>

  <section class="hero">
    <div class="hero-copy">
      <h1>Precision workstations for modern builders.</h1>
      <p>Solid concrete slabs, anodized steel framing, and integrated cable channels designed for focused engineering studios.</p>
      <div class="actions">
        <a class="btn-primary" href="#waitlist">Reserve Batch 04</a>
        <a class="btn-secondary" href="#features">Explore Specs</a>
      </div>
    </div>
    <div class="hero-media">
      <img src="${HERO_IMG}" alt="Minimalist architectural studio workstation at dusk" />
    </div>
  </section>

  <section id="features" class="features">
    <article>
      <h2>01. Thermal Stability</h2>
      <p>Cast mineral composite resists flexing and absorbs vibration from mechanical keyboards and studio monitors.</p>
    </article>
    <article>
      <h2>02. Concealed Power</h2>
      <p>Full-length rear tray keeps power bricks, hubs, and fiber runs cleanly out of sight.</p>
    </article>
    <article>
      <h2>03. Modular Mounts</h2>
      <p>Threaded steel rails accept monitor arms, task lamps, and under-desk drawers without drilling.</p>
    </article>
  </section>

  <section id="waitlist" class="waitlist">
    <h2>Reserve your build slot</h2>
    <p>Join the release list for dimensions, lead times, and regional freight estimates.</p>
    <form id="waitlistForm">
      <input type="email" id="emailInput" placeholder="name@studio.com" required />
      <button type="submit">Join List</button>
    </form>
    <p class="msg" id="formMsg"></p>
  </section>

  <footer>© 2026 Monolith Furniture Co.</footer>
  <script src="script.js"></script>
</body>
</html>
`,
      },
      {
        path: 'styles.css',
        content: `* { box-sizing: border-box; }
body {
  margin: 0;
  background: #090b10;
  color: #edf1f7;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  line-height: 1.6;
}
.topbar {
  max-width: 1180px;
  margin: 0 auto;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #1d2432;
}
.brand { color: #fff; font-weight: 700; text-decoration: none; font-size: 16px; }
.nav { display: flex; gap: 28px; }
.nav a { color: #9aa5ba; text-decoration: none; font-size: 14px; }
.nav a:hover { color: #fff; }
.cta-sm {
  background: #3b82f6; color: #fff; text-decoration: none;
  padding: 8px 14px; border-radius: 7px; font-size: 13px; font-weight: 600;
}
.hero {
  max-width: 1180px; margin: 0 auto; padding: 64px 24px;
  display: grid; grid-template-columns: 1fr 1.1fr; gap: 48px; align-items: center;
}
.hero h1 { font-size: clamp(32px, 4vw, 48px); line-height: 1.12; margin: 0 0 18px; letter-spacing: -0.02em; }
.hero p { color: #9aa5ba; font-size: 16px; margin: 0 0 28px; max-width: 460px; }
.actions { display: flex; gap: 12px; flex-wrap: wrap; }
.btn-primary {
  background: #3b82f6; color: #fff; text-decoration: none;
  padding: 12px 22px; border-radius: 8px; font-weight: 600; font-size: 14px;
}
.btn-secondary {
  border: 1px solid #283145; color: #edf1f7; text-decoration: none;
  padding: 12px 22px; border-radius: 8px; font-weight: 500; font-size: 14px;
}
.hero-media img {
  width: 100%; height: 380px; object-fit: cover; border-radius: 12px; border: 1px solid #1d2432;
}
.features {
  max-width: 1180px; margin: 0 auto; padding: 48px 24px;
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px;
  border-top: 1px solid #1d2432;
}
.features h2 { font-size: 17px; margin: 0 0 8px; }
.features p { color: #9aa5ba; font-size: 14px; margin: 0; }
.waitlist {
  max-width: 600px; margin: 40px auto 64px; padding: 36px 24px; text-align: center;
  border: 1px solid #1d2432; border-radius: 12px; background: #0f131b;
}
.waitlist h2 { margin: 0 0 8px; }
.waitlist p { color: #9aa5ba; font-size: 14px; }
.waitlist form { display: flex; gap: 10px; justify-content: center; margin-top: 20px; }
.waitlist input {
  flex: 1; max-width: 300px; padding: 10px 14px; border-radius: 8px;
  border: 1px solid #283145; background: #090b10; color: #fff; font-size: 14px;
}
.waitlist button {
  padding: 10px 20px; border-radius: 8px; border: none;
  background: #3b82f6; color: #fff; font-weight: 600; cursor: pointer;
}
.msg { min-height: 20px; color: #10b981; margin-top: 12px; font-size: 13px; }
footer { text-align: center; padding: 28px; color: #677288; font-size: 13px; border-top: 1px solid #1d2432; }
@media (max-width: 820px) {
  .hero, .features { grid-template-columns: 1fr; }
  .nav { display: none; }
}
`,
      },
      {
        path: 'script.js',
        content: `document.getElementById('waitlistForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('emailInput').value.trim();
  const msg = document.getElementById('formMsg');
  msg.textContent = 'Reserved slot inquiry for ' + email + '.';
  console.log('Waitlist inquiry:', email);
  e.target.reset();
});
`,
      },
    ],
  },
  {
    id: 'portfolio',
    name: 'Portfolio Website',
    description: 'Clean designer & engineer portfolio with project case study grid and bio header.',
    language: 'HTML/CSS/JS',
    framework: 'Editorial Web',
    runtimeMode: 'browser',
    runtimeNote: 'Executes natively inside the sandboxed browser preview.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        protected: true,
        content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Daniel Okafor — Product Engineer</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div class="page">
    <header class="intro">
      <img class="avatar" src="${AVATAR_IMG}" alt="Daniel Okafor portrait" />
      <div>
        <h1>Daniel Okafor</h1>
        <p class="role">Product Engineer &amp; Interface Architect · Toronto</p>
        <p class="bio">Building fast browser tools, design systems, and crisp developer interfaces.</p>
      </div>
    </header>

    <section class="work">
      <h2>Selected Work</h2>
      <div class="grid">
        <article class="card">
          <img src="${WORK_IMG}" alt="Anodized laptop and industrial notebook flatlay" />
          <h3>01. Cadence Design System</h3>
          <p>Token pipeline and accessible component primitives adopted by 14 product teams.</p>
        </article>
        <article class="card">
          <img src="${HERO_IMG}" alt="Architectural studio workstation" />
          <h3>02. Fieldnotes Studio</h3>
          <p>Local-first markdown publishing workspace with offline indexing and instant search.</p>
        </article>
      </div>
    </section>
  </div>
</body>
</html>
`,
      },
      {
        path: 'styles.css',
        content: `* { box-sizing: border-box; }
body { margin: 0; background: #0c0f14; color: #e9edf4; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; padding: 56px 24px; }
.page { max-width: 960px; margin: 0 auto; }
.intro { display: flex; gap: 28px; align-items: center; padding-bottom: 40px; border-bottom: 1px solid #202736; }
.avatar { width: 96px; height: 96px; border-radius: 14px; object-fit: cover; border: 1px solid #2a3347; }
h1 { margin: 0; font-size: 32px; letter-spacing: -0.02em; }
.role { margin: 4px 0 8px; color: #60a5fa; font-size: 14px; }
.bio { margin: 0; color: #9ea8bd; max-width: 540px; font-size: 15px; }
.work { margin-top: 40px; }
.work h2 { font-size: 18px; margin: 0 0 20px; }
.grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
.card { background: #12161f; border: 1px solid #202736; border-radius: 12px; overflow: hidden; }
.card img { width: 100%; height: 220px; object-fit: cover; display: block; }
.card h3 { margin: 16px 18px 6px; font-size: 16px; }
.card p { margin: 0 18px 18px; color: #9ea8bd; font-size: 14px; line-height: 1.5; }
@media (max-width: 720px) { .intro { flex-direction: column; align-items: flex-start; } .grid { grid-template-columns: 1fr; } }
`,
      },
    ],
  },
  {
    id: 'vanilla-js',
    name: 'Vanilla JS Canvas Lab',
    description: 'Interactive HTML5 Canvas particle playground using zero external libraries.',
    language: 'JavaScript',
    framework: 'Canvas 2D',
    runtimeMode: 'browser',
    runtimeNote: 'Executes natively inside the sandboxed browser preview.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        protected: true,
        content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Canvas Constellation</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <canvas id="scene"></canvas>
  <div class="hud">
    <span>Move cursor to attract nodes</span>
    <button id="resetBtn">Respawn</button>
  </div>
  <script src="main.js"></script>
</body>
</html>
`,
      },
      {
        path: 'style.css',
        content: `html, body { margin: 0; height: 100%; background: #07090d; overflow: hidden; font-family: system-ui, sans-serif; }
canvas { display: block; width: 100%; height: 100%; }
.hud { position: fixed; left: 20px; bottom: 20px; display: flex; gap: 12px; align-items: center; color: #a1abbd; font-size: 13px; background: rgba(14,17,24,0.8); padding: 8px 14px; border: 1px solid #222938; border-radius: 8px; }
button { background: #3b82f6; color: #fff; border: none; border-radius: 5px; padding: 5px 10px; cursor: pointer; font-size: 12px; }
`,
      },
      {
        path: 'main.js',
        content: `const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
let nodes = [];
const mouse = { x: -999, y: -999 };

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function spawn() {
  nodes = Array.from({ length: 58 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.7,
    vy: (Math.random() - 0.5) * 0.7,
    r: 1.5 + Math.random() * 2,
  }));
}

function tick() {
  ctx.fillStyle = 'rgba(7, 9, 13, 0.25)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    const dx = mouse.x - a.x;
    const dy = mouse.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 140 && dist > 1) {
      a.vx += (dx / dist) * 0.03;
      a.vy += (dy / dist) * 0.03;
    }
    a.x += a.vx;
    a.y += a.vy;
    a.vx *= 0.992;
    a.vy *= 0.992;
    if (a.x < 0 || a.x > canvas.width) a.vx *= -1;
    if (a.y < 0 || a.y > canvas.height) a.vy *= -1;

    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    ctx.fillStyle = '#60a5fa';
    ctx.fill();

    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 120) {
        ctx.strokeStyle = 'rgba(56, 189, 248, ' + (1 - d / 120) * 0.35 + ')';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
  requestAnimationFrame(tick);
}

window.addEventListener('resize', resize);
window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
document.getElementById('resetBtn').addEventListener('click', spawn);

resize();
spawn();
tick();
`,
      },
    ],
  },
  {
    id: 'static-site',
    name: 'Static Documentation Site',
    description: 'Clean multi-section documentation layout with sidebar index and readable typography.',
    language: 'HTML/CSS',
    framework: 'Static Site',
    runtimeMode: 'browser',
    runtimeNote: 'Executes natively inside the sandboxed browser preview.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        protected: true,
        content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>API Documentation</title>
  <link rel="stylesheet" href="docs.css" />
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <strong>Handbook</strong>
      <a href="#intro">Introduction</a>
      <a href="#auth">Authentication</a>
      <a href="#endpoints">Endpoints</a>
    </aside>
    <main class="content">
      <section id="intro">
        <h1>Introduction</h1>
        <p>Welcome to the service reference. All responses return UTF-8 encoded JSON payloads.</p>
      </section>
      <section id="auth">
        <h2>Authentication</h2>
        <p>Send a bearer token inside the Authorization request header.</p>
        <pre><code>Authorization: Bearer YOUR_TOKEN</code></pre>
      </section>
      <section id="endpoints">
        <h2>Endpoints</h2>
        <p>Retrieve workspace items with pagination parameters.</p>
        <pre><code>GET /v1/items?limit=25&amp;offset=0</code></pre>
      </section>
    </main>
  </div>
</body>
</html>
`,
      },
      {
        path: 'docs.css',
        content: `* { box-sizing: border-box; }
body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #0d1016; color: #e5eaf2; }
.layout { display: grid; grid-template-columns: 220px 1fr; min-height: 100vh; }
.sidebar { background: #11151e; border-right: 1px solid #222938; padding: 24px; display: flex; flex-direction: column; gap: 12px; }
.sidebar strong { margin-bottom: 8px; }
.sidebar a { color: #9ea8bd; text-decoration: none; font-size: 14px; }
.sidebar a:hover { color: #fff; }
.content { padding: 48px; max-width: 720px; line-height: 1.7; }
pre { background: #090b10; border: 1px solid #222938; padding: 14px 16px; border-radius: 8px; overflow-x: auto; font-family: ui-monospace, monospace; font-size: 13px; color: #7dd3fc; }
`,
      },
    ],
  },
  {
    id: 'react-starter',
    name: 'React Component Starter',
    description: 'Component-driven reactive counter & state example. Uses a lightweight browser shim — export ZIP for Vite/npm.',
    language: 'JavaScript',
    framework: 'React (Browser Shim)',
    runtimeMode: 'browser-shim',
    runtimeNote: 'Preview runs via a lightweight built-in reactive DOM shim. Export ZIP with package.json for full React + Vite builds.',
    entryFile: 'index.html',
    files: [
      {
        path: 'index.html',
        protected: true,
        content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>React Component Starter</title>
  <link rel="stylesheet" href="src/index.css" />
</head>
<body>
  <div id="root"></div>
  <script src="src/runtime.js"></script>
  <script src="src/App.js"></script>
</body>
</html>
`,
      },
      {
        path: 'package.json',
        protected: true,
        content: `{
  "name": "forgeflow-react-starter",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  }
}
`,
      },
      {
        path: 'src',
        isDirectory: true,
        content: '',
      },
      {
        path: 'src/index.css',
        content: `body { margin: 0; font-family: system-ui, sans-serif; background: #0c0f16; color: #e6eaf2; display: grid; place-items: center; min-height: 100vh; }
.card { background: #131823; border: 1px solid #242c3e; border-radius: 12px; padding: 32px; width: 340px; text-align: center; }
.count { font-size: 48px; font-weight: 700; margin: 16px 0; font-variant-numeric: tabular-nums; color: #60a5fa; }
.row { display: flex; gap: 10px; justify-content: center; }
button { background: #222a3d; color: #fff; border: 1px solid #303b54; border-radius: 8px; padding: 10px 18px; cursor: pointer; font-weight: 600; }
button.primary { background: #3b82f6; border-color: #3b82f6; }
p { color: #8c97ae; font-size: 13px; margin-top: 16px; }
`,
      },
      {
        path: 'src/runtime.js',
        content: `// Lightweight client-side reactive shim for browser preview without external CDNs.
window.MiniReact = (function () {
  let state = [];
  let cursor = 0;
  let rootEl = null;
  let rootComponent = null;

  function useState(initial) {
    const idx = cursor++;
    if (!(idx in state)) state[idx] = initial;
    function setState(next) {
      state[idx] = typeof next === 'function' ? next(state[idx]) : next;
      render();
    }
    return [state[idx], setState];
  }

  function h(type, props, ...children) {
    const el = document.createElement(type);
    if (props) {
      Object.entries(props).forEach(([k, v]) => {
        if (k.startsWith('on') && typeof v === 'function') {
          el.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'className') {
          el.className = v;
        } else {
          el.setAttribute(k, v);
        }
      });
    }
    children.flat().forEach((child) => {
      el.appendChild(typeof child === 'object' ? child : document.createTextNode(String(child)));
    });
    return el;
  }

  function render() {
    cursor = 0;
    rootEl.innerHTML = '';
    rootEl.appendChild(rootComponent());
  }

  function mount(component, container) {
    rootComponent = component;
    rootEl = container;
    render();
  }

  return { useState, h, mount };
})();
`,
      },
      {
        path: 'src/App.js',
        content: `const { useState, h, mount } = window.MiniReact;

function App() {
  const [count, setCount] = useState(0);

  return h('div', { className: 'card' },
    h('h2', { style: 'margin:0' }, 'Reactive Counter'),
    h('div', { className: 'count' }, count),
    h('div', { className: 'row' },
      h('button', { onClick: () => setCount((c) => c - 1) }, '-1'),
      h('button', { onClick: () => setCount(0) }, 'Reset'),
      h('button', { className: 'primary', onClick: () => setCount((c) => c + 1) }, '+1')
    ),
    h('p', null, 'Previewing with the built-in browser shim. Export ZIP for Vite + React.')
  );
}

mount(App, document.getElementById('root'));
`,
      },
    ],
  },
  {
    id: 'python-edu',
    name: 'Python Educational Project',
    description: 'Clean Python algorithms & data structure exercises. Requires local Python 3 runtime to execute.',
    language: 'Python',
    framework: 'Python 3',
    runtimeMode: 'external',
    runtimeNote: 'Python 3 is not bundled in this browser sandbox. Edit with full syntax highlighting, snapshot versions, and export the ZIP to run `python main.py` locally.',
    entryFile: 'main.py',
    files: [
      {
        path: 'main.py',
        protected: true,
        content: `"""Educational sorting & search exercises."""

def binary_search(items: list[int], target: int) -> int:
    low, high = 0, len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


def fibonacci(n: int) -> list[int]:
    seq = [0, 1]
    for _ in range(2, n):
        seq.append(seq[-1] + seq[-2])
    return seq[:n]


if __name__ == "__main__":
    numbers = [2, 5, 8, 12, 16, 23, 38, 56, 72]
    print("Index of 23:", binary_search(numbers, 23))
    print("First 10 Fibonacci:", fibonacci(10))
`,
      },
      {
        path: 'README.md',
        content: `# Python Exercises

**Runtime notice:** Executing Python requires a local Python 3 installation.

Run locally after exporting this project as a ZIP:

\`\`\`bash
python3 main.py
\`\`\`
`,
      },
    ],
  },
  {
    id: 'node-starter',
    name: 'Node.js CLI Project',
    description: 'Starter Node.js ESM utility script with package.json. Requires local Node.js runtime to execute.',
    language: 'JavaScript',
    framework: 'Node.js',
    runtimeMode: 'external',
    runtimeNote: 'Node.js filesystem and server APIs require a local Node.js runtime. Edit, validate JSON/JS syntax, snapshot, and export the ZIP to run `node index.js`.',
    entryFile: 'index.js',
    files: [
      {
        path: 'package.json',
        protected: true,
        content: `{
  "name": "forgeflow-node-cli",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node index.js"
  }
}
`,
      },
      {
        path: 'index.js',
        protected: true,
        content: `import http from 'node:http';

const PORT = process.env.PORT || 4000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    message: 'Hello from Node.js',
    path: req.url,
    timestamp: new Date().toISOString(),
  }));
});

server.listen(PORT, () => {
  console.log(\`Server listening at http://localhost:\${PORT}\`);
});
`,
      },
      {
        path: 'README.md',
        content: `# Node.js Server Starter

Export this project as a ZIP and run locally:

\`\`\`bash
npm start
\`\`\`
`,
      },
    ],
  },
];

export function instantiateTemplate(template: ProjectTemplate, customName?: string, folderId: string | null = null): Project {
  const now = Date.now();
  const files: ProjectFile[] = template.files.map((f) => ({
    id: createId(f.isDirectory ? 'dir' : 'file'),
    path: f.path,
    name: getBaseName(f.path),
    isDirectory: Boolean(f.isDirectory),
    content: f.content,
    language: f.isDirectory ? 'text' : detectLanguage(f.path),
    createdAt: now,
    updatedAt: now,
    protected: f.protected,
  }));

  return {
    id: createId('proj'),
    name: customName || template.name,
    description: template.description,
    folderId,
    language: template.language,
    framework: template.framework,
    runtimeMode: template.runtimeMode,
    runtimeNote: template.runtimeNote,
    templateId: (template.isCustom ? 'custom' : template.id) as Project['templateId'],
    files,
    favorite: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    entryFile: template.entryFile,
  };
}

export function createSeedProjects(): Project[] {
  const sprint = instantiateTemplate(STARTER_TEMPLATES[0], 'Sprint Board Web App');
  sprint.favorite = true;

  const landing = instantiateTemplate(STARTER_TEMPLATES[1], 'Monolith Landing Page');
  landing.updatedAt = Date.now() - 1000 * 60 * 60 * 5;
  landing.lastOpenedAt = Date.now() - 1000 * 60 * 60 * 5;

  const pyEdu = instantiateTemplate(STARTER_TEMPLATES[6], 'Python Algorithms Lab');
  pyEdu.updatedAt = Date.now() - 1000 * 60 * 60 * 24 * 2;
  pyEdu.lastOpenedAt = Date.now() - 1000 * 60 * 60 * 24 * 2;

  return [sprint, landing, pyEdu];
}

export function createSeedAssets(projectId: string): AssetItem[] {
  const now = Date.now();
  return [
    {
      id: createId('asset'),
      projectId,
      name: 'studio-hero.jpg',
      folder: 'images',
      kind: 'image',
      mimeType: 'image/jpeg',
      dataUrl: HERO_IMG,
      size: 248000,
      width: 1408,
      height: 768,
      createdAt: now,
    },
    {
      id: createId('asset'),
      projectId,
      name: 'workspace-flatlay.jpg',
      folder: 'images',
      kind: 'image',
      mimeType: 'image/jpeg',
      dataUrl: WORK_IMG,
      size: 214000,
      width: 1200,
      height: 900,
      createdAt: now,
    },
    {
      id: createId('asset'),
      projectId,
      name: 'creator-avatar.jpg',
      folder: 'icons',
      kind: 'icon',
      mimeType: 'image/jpeg',
      dataUrl: AVATAR_IMG,
      size: 132000,
      width: 1024,
      height: 1024,
      createdAt: now,
    },
  ];
}
