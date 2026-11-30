/* vars */
let access_token = null;
let raw_user_data = null;
let user_data = null;
let klas = null;
let school_id = null;
let photo = null;
let logo = null;
let succescriteria_photo = null;
let bronnen_photo = null;
let classroom_photo = null;
let instructie_photo = null;
let voorkennis_photo = null;
/* Settings Saved */
const COLOR_SETTINGS = [
  { id: "mainColor",      cssVar: "--main-color",       label: "Main color",       fallback: "#5bd2dc" },
  { id: "ChangingColor1", cssVar: "--changing-color-1", label: "Changing color 1", fallback: "#ececec" },
  { id: "ChangingColor2", cssVar: "--changing-color-2", label: "Changing color 2", fallback: "#ffffff" }
];

COLOR_SETTINGS.forEach(({ id, cssVar }) => {
  const saved = localStorage.getItem(id);
  if (saved) document.documentElement.style.setProperty(cssVar, saved);
});

const FONTS = [
  "Inter", "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", "Nunito", "Source Sans 3",
  "Work Sans", "Raleway", "Merriweather", "Lora", "Playfair Display", "PT Sans", "Ubuntu", "Quicksand",
  "DM Sans", "Fira Sans", "IBM Plex Sans", "Atkinson Hyperlegible", "Lexend", "Comic Neue",
  "Roboto Mono", "Space Grotesk"
];
const DYSLEXIC_FONT_URL = "https://cdn.jsdelivr.net/fontsource/css/opendyslexic@latest/index.css";

applyFont();

/* Functions */
async function apiFetch(url) {
  const cached = sessionStorage.getItem(url);
  if (cached) return JSON.parse(cached);

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${access_token}`,
      "X-School-Id": school_id
    }
  });

  if (!res.ok) throw new Error(`API error ${res.status} on ${url}`);

  const data = await res.json();
  try {
    sessionStorage.setItem(url, JSON.stringify(data));
  } catch (e) {
    // storage full? skip the cache
  }
  return data;
}

function applyFont() {
  const dyslexic = localStorage.getItem("dyslexicFont") === "1";
  const chosen = localStorage.getItem("fontFamily");

  let family = null;
  let href = null;
  if (dyslexic) {
    family = "OpenDyslexic";
    href = DYSLEXIC_FONT_URL;
  } else if (FONTS.includes(chosen)) {
    family = chosen;
    href = `https://fonts.googleapis.com/css2?family=${chosen.replace(/ /g, "+")}:wght@400;700&display=swap`;
  }

  const parent = document.head || document.documentElement;
  let link = document.getElementById("font-link");
  let style = document.getElementById("font-style");

  if (!family) {
    if (link) link.remove();
    if (style) style.remove();
    return;
  }

  if (!link) {
    link = document.createElement("link");
    link.id = "font-link";
    link.rel = "stylesheet";
    parent.appendChild(link);
  }
  if (!style) {
    style = document.createElement("style");
    style.id = "font-style";
    parent.appendChild(style);
  }

  link.href = href;
  style.textContent = `* { font-family: "${family}", sans-serif !important; }`;
}

function loadFontPreviews() {
  if (document.getElementById("font-preview-link")) return;
  const link = document.createElement("link");
  link.id = "font-preview-link";
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${FONTS.map(f => "family=" + f.replace(/ /g, "+")).join("&")}&display=swap`;
  (document.head || document.documentElement).appendChild(link);
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(dateString) {
  const date = new Date(dateString.replace(" ", "T"));

  return date.toLocaleDateString("nl-BE", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }) + " voor " + date.toLocaleTimeString("nl-BE", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function renderSidebarItem(item, weeknummer) {
  let weeks = "";
  for (let w = 1; w <= weeknummer; w++) {
    weeks += `
            <li>
                <button data-week="${w}" data-vakacro="${item.vakAcro}" data-richting="${item.richting}">Week ${w}</button>
            </li>
        `;
  }

  return `
    <li>
        <button id="${item.vakAcro}" data-richting="${item.richting}">
            <span class="arrow"></span>
            <span>${item.volgnummer ? item.volgnummer + ". " : ""}${item.vak_omschrijving} ${item.richting === klas ? "" : `(${item.richting})`}</span>
        </button>

        <ul class="submenu">
            ${weeks}
        </ul>
    </li>
`;
}

function renderExamens(overzichten) {
  const main = document.querySelector(".main-content");
  main.innerHTML = ``;
}

function showMainSpinner() {
  if (localStorage.getItem("spinnerOff") === "1") return;
  const main = document.querySelector(".main-content");
  main.innerHTML = `<div class="spinner"></div>`;
}

function renderTasks(items) {
  const main = document.querySelector(".main-content");

  main.innerHTML = items.length
    ? items.map(t => {
      const labdoelen = [...(t.labdoelen ?? [])]
        .sort((a, b) => Number(a.sorteer_volgorde) - Number(b.sorteer_volgorde));
      const blocks = [];

      if (labdoelen.length) {
        blocks.push(`
      <div class="succescriteria-text __BG__">
        <img src="${succescriteria_photo}" class="succescriteria_photo"><span><b>Succescriteria:</b></span>
        <ul>
          ${labdoelen.map(l => `
            <li class="labdoel-item" style="cursor: pointer; user-select: none;">
              <i>${escapeHTML(l.omschrijving.trim())}&nbsp;(${escapeHTML(l.lpd_code.trim())})</i>
            </li>`).join("")}
        </ul>
      </div>
    `);
      }

      if (t.voorkennis) {
        blocks.push(`
      <div class="voorkennis-text __BG__">
        <img src="${voorkennis_photo}" class="voorkennis_photo"><span><b>Voorkennis:</b></span>
        <ul>
          ${DOMPurify.sanitize(t.voorkennis, {
          ALLOWED_TAGS: [
            'b', 'i', 'strong',
            'a',
            'ul', 'ol', 'li',
            'p', 'br',
            'mark'
          ],
          ALLOWED_ATTR: ['href']
        })}
        </ul>
      </div>
    `);
      }

      if (t.instructie) {
        blocks.push(`
      <div class="instructie-text __BG__">
        <img src="${instructie_photo}" class="instructie_photo"><span><b>Instructie:</b></span>
        <ul>
          ${DOMPurify.sanitize(t.instructie, {
          ALLOWED_TAGS: [
            'b', 'i', 'strong',
            'a',
            'ul', 'ol', 'li',
            'p', 'br',
            'mark'
          ],
          ALLOWED_ATTR: ['href']
        })}
        </ul>
      </div>
    `);
      }

      if (t.bronnen && t.bronnen.length) {
        const sortedBronnen = [...t.bronnen]
          .sort((a, b) => Number(a.volgorde) - Number(b.volgorde));

        blocks.push(`
  <div class="bronnen-text __BG__">
    <img src="${bronnen_photo}" class="bronnen_photo"><span><b>Bronnen:</b></span>
    <ul>
      ${sortedBronnen.map(b => `<li><a href="${escapeHTML(b.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(b.label)}</a></li>`).join("")}
    </ul>
  </div>
`);
      }

      if (t.inleveracties && t.inleveracties.length) {
        const sorted = [...t.inleveracties].sort((a, b) => Number(a.volgorde) - Number(b.volgorde));
        blocks.push(`
  <div class="classroom-text __BG__">
<img src="${classroom_photo}" class="classroom_photo"><span><b>Inleveren:</b></span>
<ul>
  ${sorted.map(a => {
          const deadlineText = a.deadline ? ` Deadline: ${escapeHTML(formatDate(a.deadline))}` : "";
          if (!a.waarde) {
            return `<li><span>Inleveren in ${escapeHTML(a.type)}.${deadlineText}</span></li>`;
          } else {
            return `<li><a href="${escapeHTML(a.waarde)}" target="_blank" rel="noopener noreferrer">Lever digitaal in ${escapeHTML(a.type)}.${deadlineText}</a></li>`;
          }
        }).join("")}
</ul>
  </div>
`);
      }

      const coloredBlocks = blocks
        .map((html, i) => html.replace("__BG__", i % 2 === 0 ? "bg-grey" : "bg-white"))
        .join("");

      return `
  <div class="header-bar">
    <span>${escapeHTML(t.opdracht_code)}:&nbsp;&nbsp;${escapeHTML(t.titel)}&nbsp;&nbsp;&nbsp;&nbsp;(${escapeHTML(t.werktijd_label)})</span>
  </div>
  ${coloredBlocks}
`;
    }).join("")
    : `<div class="header-bar"><span>Geen taken voor deze week</span></div>`;

  main.querySelectorAll(".labdoel-item").forEach(li => {
    li.addEventListener("click", () => {
      li.style.textDecoration = li.style.textDecoration === "line-through" ? "none" : "line-through";
    });
  });
}

function prepareStudiewijzer(html, weekCode) {
  const marks = JSON.parse(localStorage.getItem("studiewijzerMarks") || "{}");
  const doc = new DOMParser().parseFromString(html, "text/html");
  let section = "";

  doc.querySelectorAll("tr").forEach(tr => {
    const cells = tr.querySelectorAll(":scope > td");

    if (cells.length === 1 && cells[0].colSpan === 6 && /font-weight:\s*bold/.test(cells[0].getAttribute("style") || "")) {
      section = cells[0].textContent.trim();
      return;
    }
    if (cells.length !== 6 || !cells[0].querySelector("b")) return;

    const code = cells[0].textContent.trim();
    const titel = cells[2].textContent.trim();
    const base = `${user_data.user_id}|${weekCode}|${section}|${code}|${titel}`;

    cells[2].dataset.task = "1";
    cells[2].dataset.section = section;
    cells[2].dataset.code = code;
    cells[2].dataset.titel = titel;

    [4, 5].forEach(i => {
      const key = `${base}|${i}`;
      cells[i].dataset.mark = key;
      cells[i].textContent = marks[key] ? "X" : "";
    });
  });

  const style = doc.createElement("style");
  style.textContent = `
    td[data-mark] { text-align: center; cursor: pointer; user-select: none; }
    td[data-mark]:hover { background: #f0f0f0; }
    td[data-task] { cursor: pointer; }
    td[data-task]:hover { text-decoration: underline; }
  `;
  doc.head.appendChild(style);

  const script = doc.createElement("script");
  script.textContent = `
    document.addEventListener("click", function (e) {
      var cell = e.target.closest("[data-mark]");
      if (cell) {
        var on = cell.textContent.trim() === "";
        cell.textContent = on ? "X" : "";
        parent.postMessage({ type: "studiewijzer-mark", key: cell.dataset.mark, on: on }, "*");
        return;
      }
      var task = e.target.closest("[data-task]");
      if (task) {
        parent.postMessage({ type: "studiewijzer-open", section: task.dataset.section, code: task.dataset.code, titel: task.dataset.titel }, "*");
      }
    });
  `;
  doc.body.appendChild(script);

  return doc.documentElement.outerHTML;
}

function renderHome() {
  const main = document.querySelector(".main-content");
  if (!main) {
    console.log("main-content not found");
    return;
  }
  main.innerHTML = ``;
}

function openDialog({ title = "", html = null, content = null, onClose = null } = {}) {
  const scrollbarCSS = `
<style>
  html { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,0.25) transparent; }
  ::-webkit-scrollbar { width: 8px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.25); border-radius: 999px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(0,0,0,0.4); }
</style>`;

  const backdrop = document.createElement("div");
  backdrop.className = "dialog-backdrop";

  const dialog = document.createElement("div");
  dialog.className = "dialog-paper";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "dialog-title");

  const titleEl = document.createElement("h2");
  titleEl.className = "dialog-title";
  titleEl.id = "dialog-title";
  titleEl.textContent = title;

  const contentEl = document.createElement("div");
  contentEl.className = "dialog-content";

  const caption = document.createElement("span");
  caption.className = "dialog-caption";
  contentEl.appendChild(caption);

  if (html !== null) {
    const iframe = document.createElement("iframe");
    iframe.title = title;
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.srcdoc = html.replace("</head>", scrollbarCSS + "</head>");
    contentEl.appendChild(iframe);
  } else if (content instanceof Node) {
    contentEl.appendChild(content);
  }

  const actions = document.createElement("div");
  actions.className = "dialog-actions";

  const closeBtn = document.createElement("button");
  closeBtn.className = "dialog-close";
  closeBtn.type = "button";
  closeBtn.textContent = "Sluiten";
  actions.appendChild(closeBtn);

  dialog.append(titleEl, contentEl, actions);
  backdrop.appendChild(dialog);
  (document.body || document.documentElement).appendChild(backdrop);

  const onKey = (e) => {
    if (e.key === "Escape") close();
  };

  function close() {
    document.removeEventListener("keydown", onKey);
    backdrop.remove();
    if (onClose) onClose();
  }

  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", onKey);

  return { close, dialog, content: contentEl };
}

/* Settings */
function buildSettingsContent() {
  const wrap = document.createElement("div");
  wrap.className = "settings-content";

  const resetIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-rotate-ccw preview-icon"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`;

  wrap.innerHTML = `
    ${COLOR_SETTINGS.map(({ id, label, fallback }) => `
      <div class="setting">
        <label for="${id}">${label}</label>
        <div class="setting-controls">
          <input type="color" id="${id}" value="${fallback}">
          <button type="button" class="reset-btn" data-reset="${id}" aria-label="Reset ${label}" title="Reset">
            ${resetIcon}
          </button>
        </div>
      </div>
    `).join("")}

    <div class="setting setting-font">
      <label>Font</label>
      <div class="font-list" id="fontList">
        <button type="button" class="font-option" data-font="">Default</button>
        ${FONTS.map(f => `
        <button type="button" class="font-option" data-font="${f}">
          <span class="font-sample" style="font-family: '${f}', sans-serif !important">Abc</span>
          <span style="font-family: '${f}', sans-serif !important">${f}</span>
        </button>`).join("")}
      </div>
    </div>
    <div class="setting">
      <label for="dyslexicFont">Dyslexie-lettertype gebruiken</label>
      <input type="checkbox" id="dyslexicFont">
    </div>
    <div class="setting">
      <label for="spinnerEnabled">Laadspinner tonen</label>
      <input type="checkbox" id="spinnerEnabled">
    </div>

    <style>
      .setting {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
      }
      .setting-controls {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .setting input[type="color"] {
        width: 40px;
        height: 28px;
        padding: 0;
        border: none;
        background: none;
        cursor: pointer;
      }
      .reset-btn {
        width: 30px;
        height: 30px;
        padding: 0;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: #555;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .reset-btn:hover {
        background: rgba(0, 0, 0, 0.08);
      }
      .reset-btn:active {
        background: rgba(0, 0, 0, 0.15);
      }
      .setting-font {
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
      }
      .font-list {
        max-height: 130px;
        overflow-y: auto;
        border: 1px solid rgba(0, 0, 0, 0.15);
        border-radius: 8px;
      }
      .font-list.disabled {
        opacity: 0.5;
        pointer-events: none;
      }
      .font-option {
        display: flex;
        align-items: baseline;
        gap: 10px;
        width: 100%;
        padding: 4px 10px;
        font-size: 13px;
        border: none;
        background: transparent;
        text-align: left;
        cursor: pointer;
      }
      .font-option:hover {
        background: rgba(0, 0, 0, 0.06);
      }
      .font-option.selected {
        background: rgba(0, 0, 0, 0.08);
        box-shadow: inset 3px 0 0 var(--main-color);
      }
      .font-sample {
        font-size: 16px;
      }
    </style>
  `;

  COLOR_SETTINGS.forEach(({ id, cssVar, fallback }) => {
    const input = wrap.querySelector(`#${id}`);
    const resetBtn = wrap.querySelector(`[data-reset="${id}"]`);

    input.value = localStorage.getItem(id) || fallback;

    input.addEventListener("input", (e) => {
      document.documentElement.style.setProperty(cssVar, e.target.value);
      localStorage.setItem(id, e.target.value);
    });

    resetBtn.addEventListener("click", () => {
      localStorage.removeItem(id);
      document.documentElement.style.removeProperty(cssVar);
      input.value = fallback;
    });
  });

  loadFontPreviews();

  const fontList = wrap.querySelector("#fontList");
  const dyslexicToggle = wrap.querySelector("#dyslexicFont");
  const savedFont = localStorage.getItem("fontFamily") || "";

  fontList.querySelectorAll(".font-option").forEach(option => {
    option.classList.toggle("selected", option.dataset.font === savedFont);
  });
  dyslexicToggle.checked = localStorage.getItem("dyslexicFont") === "1";
  fontList.classList.toggle("disabled", dyslexicToggle.checked);

  fontList.addEventListener("click", (e) => {
    const option = e.target.closest(".font-option");
    if (!option) return;
    if (option.dataset.font) localStorage.setItem("fontFamily", option.dataset.font);
    else localStorage.removeItem("fontFamily");
    fontList.querySelectorAll(".font-option").forEach(o => o.classList.toggle("selected", o === option));
    applyFont();
  });

  dyslexicToggle.addEventListener("change", (e) => {
    if (e.target.checked) localStorage.setItem("dyslexicFont", "1");
    else localStorage.removeItem("dyslexicFont");
    fontList.classList.toggle("disabled", e.target.checked);
    applyFont();
  });

  const spinnerToggle = wrap.querySelector("#spinnerEnabled");
  spinnerToggle.checked = localStorage.getItem("spinnerOff") !== "1";
  spinnerToggle.addEventListener("change", (e) => {
    if (e.target.checked) localStorage.removeItem("spinnerOff");
    else localStorage.setItem("spinnerOff", "1");
  });

  return wrap;
}

function openSettingsDialog() {
  openDialog({ title: "Instellingen", content: buildSettingsContent() });
}


document.addEventListener("keydown", (e) => {
  if (e.key === "P") {
    renderHome();
  }
});

/* Logged in check */
if (!localStorage.getItem("access_token") && location.pathname !== "/login") {
  location.assign("/login");
}

/* Observer */
const excluded = ["/login", "/nsd", "/python"];

const observer = new MutationObserver(async () => {
  if (excluded.some(p => location.pathname.startsWith(p))) return;
  observer.disconnect();
  try {
    sessionStorage.clear();

    /* Consts */
    access_token = localStorage.getItem("access_token");
    raw_user_data = localStorage.getItem("user_data");
    user_data = JSON.parse(raw_user_data);
    klas = user_data.klas.split(" ")[0]; // "4D"
    school_id = localStorage.getItem("school_id");
    photo = `data:image/jpeg;base64,${user_data.foto}`;
    logo = chrome.runtime.getURL("pictures/lab_logo.png");
    succescriteria_photo = chrome.runtime.getURL("pictures/succescriteria.png");
    bronnen_photo = chrome.runtime.getURL("pictures/bronnen.png");
    classroom_photo = chrome.runtime.getURL("pictures/classroom.png");
    instructie_photo = chrome.runtime.getURL("pictures/instructie.png");
    voorkennis_photo = chrome.runtime.getURL("pictures/voorkennis.png");

    document.body.innerHTML = `
  <aside class="sidebar">
    <div class="logo-container">
      <img src="${logo}" class="logo">
    </div>
    <ul></ul>
<div class="icon-row">
  <button class="icon-btn" id="settings-btn" aria-label="Instellingen" title="Instellingen">
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-settings preview-icon"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/></svg>
  </button>

  <button class="icon-btn" id="studiewijzer-btn" aria-label="Studiewijzer" title="Studiewijzer">
    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-notepad-text preview-icon">
      <path d="M8 2v4"/>
      <path d="M12 2v4"/>
      <path d="M16 2v4"/>
      <rect width="16" height="18" x="4" y="4" rx="2"/>
      <path d="M8 10h6"/>
      <path d="M8 14h8"/>
      <path d="M8 18h5"/>
    </svg>
  </button>

  <button class="icon-btn" id="projecten-btn" aria-label="Projecten" title="Projecten">
    <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-rotate-ccw-clock preview-icon">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
      <path d="M3 3v5h5"/>
      <path d="M12 7v5l4 2"/>
    </svg>
  </button>
  <div class="quick-menu-wrapper">
    <button class="icon-btn" id="quickmenu-btn" aria-label="Snelmenu" title="Snelmenu"
            aria-haspopup="true" aria-expanded="false" aria-controls="quickmenu-popup">
      <!-- lucide "layout-grid" icon -->
      <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-layout-grid preview-icon">
        <rect width="7" height="7" x="3" y="3" rx="1"/>
        <rect width="7" height="7" x="14" y="3" rx="1"/>
        <rect width="7" height="7" x="14" y="14" rx="1"/>
        <rect width="7" height="7" x="3" y="14" rx="1"/>
      </svg>
    </button>

    <div class="quick-menu-popup" id="quickmenu-popup" role="menu" hidden>
      <button class="icon-btn" id="portaal-btn" role="menuitem" aria-label="Portaal" title="Portaal">
        <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-left-right preview-icon"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>
      </button>
      <button class="icon-btn" id="python-btn" role="menuitem" aria-label="Python" title="Python">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-code-xml preview-icon"><path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></svg>
      </button>
      <button class="icon-btn" id="nsd-btn" role="menuitem" aria-label="NSD-Tool" title="NSD Tool">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-network preview-icon"><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/></svg>
      </button>
    </div>
  </div>
</div>
  </aside>
  <main class="main-content"></main>
`;

    showMainSpinner();

    const quickBtn = document.getElementById("quickmenu-btn");
    const quickPopup = document.getElementById("quickmenu-popup");

    function setQuickMenu(open) {
      quickPopup.hidden = !open;
      quickBtn.setAttribute("aria-expanded", String(open));
    }

    quickBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setQuickMenu(quickPopup.hidden);
    });

    // Close when clicking outside
    document.addEventListener("click", (e) => {
      if (!quickPopup.hidden && !quickPopup.contains(e.target)) {
        setQuickMenu(false);
      }
    });

    // Close on Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !quickPopup.hidden) {
        setQuickMenu(false);
        quickBtn.focus();
      }
    });

    // Close after picking an item
    quickPopup.addEventListener("click", () => setQuickMenu(false));

    const actief = await apiFetch(`https://apps4lab.be/api/schooljaar/actief`);
    const projectweken = await apiFetch(`https://apps4lab.be/api/schooljaar/projectweken/${actief.data.lang}`);
    const today = new Date().toISOString().split("T")[0];
    const huidig_tijdperk = projectweken.data.find(x =>
      today >= x.startdatum &&
      today <= x.einddatum
    ) || projectweken.data
      .filter(x => x.einddatum < today)
      .sort((a, b) => b.einddatum.localeCompare(a.einddatum))[0];

    let studiewijzerDialog = null;

    /* Button handlers */
    document.getElementById("settings-btn").addEventListener("click", openSettingsDialog);

    document.getElementById("studiewijzer-btn").addEventListener("click", async () => {
      try {
        const res = await apiFetch(
          `https://apps4lab.be/api/projecten/studiewijzer-preview?schooljaar=${actief.data.lang}&richting=${klas}&project=${huidig_tijdperk.projectnr}&projectweek_code=${huidig_tijdperk.code}&leerling_id=${user_data.user_id}`
        );
        studiewijzerDialog = openDialog({ title: "Studiewijzer", html: prepareStudiewijzer(res.data.html, huidig_tijdperk.code) });
      } catch (err) {
        console.error(err);
      }
    });

    document.getElementById("portaal-btn").addEventListener("click", async () => {
      try {
        window.location.href = "https://portaal.apps4lab.be/sn/leerling/dashboard";
      } catch (err) {
        console.error(err);
      }
    });

    document.getElementById("python-btn").addEventListener("click", async () => {
      try {
        location.assign("/python");
      } catch (err) {
        console.error(err);
      }
    });

    document.getElementById("nsd-btn").addEventListener("click", async () => {
      try {
        location.assign("/nsd");
      } catch (err) {
        console.error(err);
      }
    });

    /* Renders the homepage */
    renderHome();
    /* Vakken */
    const deelprojecten = await apiFetch(`https://apps4lab.be/api/projecten/leerling-deelprojecten?leerling_id=${user_data.user_id}&schooljaar=${actief.data.lang}&project=${huidig_tijdperk.projectnr}`);
    const examenoverzichten = await apiFetch(`https://apps4lab.be/api/projecten/leerling-examenoverzichten?leerling_id=${user_data.user_id}&schooljaar=${actief.data.lang}`)
      .catch(() => ({ data: [] }));

    const TCODES_ID = "TCODES";
    const tcodesVak = {
      vakAcro: TCODES_ID,
      richting: klas,
      volgnummer: "",
      vak_omschrijving: "T-codes"
    };

    const fetchOpdrachten = (vakAcro, richting) =>
      vakAcro === TCODES_ID
        ? apiFetch(`https://apps4lab.be/api/projecten/leerling-tcodes?leerling_id=${user_data.user_id}&schooljaar=${actief.data.lang}&project=${huidig_tijdperk.projectnr}`)
        : apiFetch(`https://apps4lab.be/api/projecten/leerling-opdrachten?leerling_id=${user_data.user_id}&deelproject_id=${actief.data.lang}+-+${richting}+-+${vakAcro}&project=${huidig_tijdperk.projectnr}`);

    let sidebarHTML = "";
    if (examenoverzichten.data.length) {
      sidebarHTML += `
    <li>
        <button data-action="examens">
            <span>Examens</span>
        </button>
    </li>
`;
    }
    for (const vak of [tcodesVak, ...deelprojecten.data]) {
      sidebarHTML += renderSidebarItem(vak, huidig_tijdperk.weeknummer);
    }
    document.querySelector(".sidebar ul").innerHTML = sidebarHTML;

    async function openStudiewijzerTask({ section, code, titel }) {
      studiewijzerDialog?.close();
      showMainSpinner();

      const clean = (str) => String(str ?? "").replace(/\s+/g, " ").trim();
      let vak = null;
      if (section === "T-codes") {
        vak = tcodesVak;
      } else {
        const m = section.match(/^(\d+)\.\s*(.*)$/);
        if (m) {
          vak = deelprojecten.data.find(v => clean(m[2]).toLowerCase().startsWith(clean(v.vak_omschrijving).toLowerCase()))
            ?? deelprojecten.data.find(v => String(v.volgnummer) === m[1]);
        }
      }

      let task = null;
      if (vak) {
        try {
          const taken = await fetchOpdrachten(vak.vakAcro, vak.richting);
          const candidates = (taken.data?.opdrachten ?? [])
            .filter(t => t.weeknummer == huidig_tijdperk.weeknummer && clean(t.opdracht_code) === clean(code));
          task = candidates.find(t => clean(t.titel) === clean(titel)) ?? candidates[0] ?? null;
        } catch (err) {
          console.error(err);
        }
      }

      if (task) renderTasks([task]);
      else document.querySelector(".main-content").innerHTML = `<div class="header-bar"><span>Taak niet gevonden</span></div>`;
    }

    window.addEventListener("message", (event) => {
      const iframe = studiewijzerDialog?.dialog.querySelector("iframe");
      if (!iframe || event.source !== iframe.contentWindow) return;
      const msg = event.data;

      if (msg?.type === "studiewijzer-mark" && typeof msg.key === "string") {
        const marks = JSON.parse(localStorage.getItem("studiewijzerMarks") || "{}");
        if (msg.on) marks[msg.key] = true;
        else delete marks[msg.key];
        localStorage.setItem("studiewijzerMarks", JSON.stringify(marks));
      } else if (msg?.type === "studiewijzer-open") {
        openStudiewijzerTask(msg);
      }
    });

    document.querySelector(".sidebar ul").addEventListener("click", async (event) => {
      let items = null;
      const button = event.target.closest("button");
      if (!button) return;

      if (button.dataset.action === "examens") {
        renderExamens(examenoverzichten.data);
        return;
      }

      const li = button.closest("li");
      const submenu = li.querySelector(":scope > ul");
      let taken = null;
      if (submenu) {
        const arrowRect = button.querySelector(".arrow").getBoundingClientRect();
        if (event.clientX >= arrowRect.left - 4 && event.clientX <= arrowRect.right + 4) {
          submenu.classList.toggle("open");
          button.classList.toggle("open");
          return;
        }
        showMainSpinner();
        taken = await fetchOpdrachten(button.id, button.dataset.richting);
        items = (taken.data?.opdrachten ?? [])
          .filter(t => t.weeknummer == huidig_tijdperk.weeknummer);
      } else {
        showMainSpinner();
        taken = await fetchOpdrachten(button.dataset.vakacro, button.dataset.richting);
        items = (taken.data?.opdrachten ?? [])
          .filter(t => t.weeknummer == button.dataset.week);
      }
      renderTasks(items);
    });

  } catch (error) {
    console.log(error);
  }
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true
});
