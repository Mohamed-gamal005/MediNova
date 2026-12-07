const KEY = "medinova_db";
const THEME_KEY = "medinova-theme";
const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const WDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
}

applyTheme(localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light");

function initTheme() {
  qsa(".theme-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  });
}

const byId = (id) => document.getElementById(id);
const qs = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];
const val = (id) => byId(id)?.value.trim() || "";

const PWD_TOGGLE_HTML = `<svg class="pwd-icon-eye" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg><svg class="pwd-icon-eye-off" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>`;

function setPasswordVisibility(field, visible) {
  const input = qs("input", field);
  const btn = qs(".password-toggle", field);
  if (!input || !btn) return;
  input.type = visible ? "text" : "password";
  btn.classList.toggle("is-visible", visible);
  const label = visible ? "Hide password" : "Show password";
  btn.setAttribute("aria-label", label);
  btn.setAttribute("aria-pressed", String(visible));
  btn.setAttribute("title", label);
}

function resetPasswordFields(root = document) {
  qsa(".password-field", root).forEach((field) => setPasswordVisibility(field, false));
}

function initPasswordToggles() {
  qsa('input[type="password"]').forEach((input) => {
    if (input.parentElement?.classList?.contains("password-field")) return;
    const wrap = document.createElement("div");
    wrap.className = "password-field";
    input.parentNode?.insertBefore(wrap, input);
    wrap.appendChild(input);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "password-toggle";
    btn.setAttribute("aria-label", "Show password");
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("title", "Show password");
    btn.innerHTML = PWD_TOGGLE_HTML;
    wrap.appendChild(btn);
  });

  qsa(".password-field").forEach((field) => {
    const btn = qs(".password-toggle", field);
    const input = qs("input", field);
    if (!btn || !input || btn.dataset.pwdBound) return;
    btn.dataset.pwdBound = "1";
    btn.addEventListener("click", () => {
      setPasswordVisibility(field, input.type === "password");
    });
  });

  qsa("form").forEach((form) => {
    form.addEventListener("reset", () => resetPasswordFields(form));
  });

  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("hashchange", () => {
      if (!location.hash || location.hash === "#") {
        qsa(".modal-backdrop").forEach((m) => resetPasswordFields(m));
      }
    });
  }
}

function setVals(map) {
  Object.entries(map).forEach(([id, v]) => {
    if (byId(id)) {
      byId(id).value = v ?? "";
    }
  });
}

function setTexts(map) {
  Object.entries(map).forEach(([id, v]) => {
    if (byId(id)) {
      byId(id).textContent = v || "—";
    }
  });
}

function setDetails(sel, arr) {
  qsa(`${sel} .detail-item p`).forEach((el, i) => {
    if (arr[i] !== undefined) {
      el.textContent = arr[i];
    }
  });
}

function setStats(...counts) {
  qsa(".stat-card-value").forEach((el, i) => {
    if (counts[i] !== undefined) {
      el.textContent = counts[i];
    }
  });
}

function renderRows(rows, cols, emptyMsg) {
  qs(".data-table tbody").innerHTML = rows.length
    ? rows.join("")
    : `<tr><td colspan="${cols}" class="table-empty-cell">${emptyMsg}</td></tr>`;
}

function baseDB() {
  return {
    admin: { username: "admin", password: "admin", name: "Administrator" },
    currentUser: null,
    users: [],
    specialties: [],
    appointments: [],
    reviews: []
  };
}

function getDB() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!parsed) return baseDB();
    return {
      ...baseDB(),
      ...parsed,
      admin: parsed.admin?.username ? parsed.admin : baseDB().admin
    };
  } catch {
    return baseDB();
  }
}

function saveDB(db) {
  localStorage.setItem(KEY, JSON.stringify(db, null, 2));
}

const slug = (v = "") => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function specName(v) {
  const found = getDB().specialties.find((s) => slug(s.name) === slug(v));
  if (found) return found.name;
  return v ? v.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—";
}

function nextId(prefix, list, start = 1) {
  const num = list.reduce((max, item) => {
    const n = parseInt(String(item.id || "").replace(/\D+/g, ""), 10) || 0;
    return Math.max(max, n);
  }, start - 1) + 1;
  return `#${prefix}-${num < 10 ? "0" + num : num}`;
}

function toMin(timeStr) {
  if (!timeStr?.includes(":")) return null;
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function fmt12(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function setDeactModal(titleId, modalSel, isDeactivated, activateText, deactivateText) {
  setTexts({ [titleId]: isDeactivated ? activateText : deactivateText });
  qs(`${modalSel} .btn-danger-solid`).textContent = isDeactivated ? "Confirm Activate" : "Confirm Deactivate";
}

function calcAge(dob) {
  if (!dob) return "";
  const birth = new Date(dob);
  const now = new Date();
  if (isNaN(birth)) return "";
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday = now.getMonth() < birth.getMonth()
    || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age--;
  return age >= 0 ? String(age) : "";
}

function badge(status = "Pending") {
  const cls = (status === "Confirmed" || status === "Active")
    ? "badge-success"
    : status === "Pending"
      ? "badge-warning"
      : status === "Completed"
        ? "badge-teal"
        : (status === "Rejected" || status === "Cancelled")
          ? "badge-danger"
          : "badge-muted";
  return `<span class="badge ${cls}">${status}</span>`;
}

function formErr(form, msg = "") {
  let box = qs(".js-form-error", form);
  if (!msg) return box?.remove();
  if (!box) {
    box = document.createElement("div");
    box.className = "alert alert-danger js-form-error";
    form.prepend(box);
  }
  box.textContent = msg;
}

function activeUser(role) {
  const db = getDB();
  if (db.currentUser?.role === role) {
    const current = db.users.find((u) => u.email === db.currentUser.email && u.role === role);
    if (current) return current;
  }
  return db.users.find((u) => u.role === role && u.status !== "Deactivated")
    || db.users.find((u) => u.role === role)
    || null;
}

function syncUserRefs(db, oldEmail, user) {
  db.appointments.forEach((a) => {
    if (user.role === "patient" && a.patientEmail === oldEmail) {
      a.patientEmail = user.email;
      a.patientName = user.name;
    }
    if (user.role === "doctor" && a.doctorEmail === oldEmail) {
      a.doctorEmail = user.email;
      a.doctorName = user.name;
      a.specialty = user.specialty;
    }
  });
  db.reviews.forEach((r) => {
    if (user.role === "patient" && r.patientEmail === oldEmail) {
      r.patientEmail = user.email;
      r.patientName = user.name;
    }
    if (user.role === "doctor" && r.doctorEmail === oldEmail) {
      r.doctorEmail = user.email;
      r.doctorName = user.name;
    }
  });
  if (db.currentUser?.role === user.role && db.currentUser.email === oldEmail) {
    db.currentUser.email = user.email;
    db.currentUser.name = user.name;
  }
}

function delUser(db, role, email) {
  db.users = db.users.filter((u) => !(u.role === role && u.email === email));
  db.appointments = db.appointments.filter((a) => (role === "doctor" ? a.doctorEmail : a.patientEmail) !== email);
  db.reviews = db.reviews.filter((r) => (role === "doctor" ? r.doctorEmail : r.patientEmail) !== email);
  if (db.currentUser?.role === role && db.currentUser.email === email) {
    db.currentUser = null;
  }
}

function getDoctorDates(doc, daysAhead = 28) {
  const active = (doc?.schedule || []).filter((d) => d.enabled && d.start && d.end);
  if (!active.length) return [];
  const out = [];
  for (let i = 0; i < daysAhead; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const dayName = WDAYS[d.getDay()];
    const cfg = active.find((x) => x.day === dayName);
    if (cfg) {
      out.push({ date: ymd, label: `${dayName}, ${ymd} (${cfg.start} – ${cfg.end})` });
    }
  }
  return out;
}

function getSlots(doc, dateStr, db) {
  if (!doc || !dateStr) return [];
  const active = (doc.schedule || []).filter((d) => d.enabled && d.start && d.end);
  if (!active.length) return [];
  const [y, mo, da] = dateStr.split("-").map(Number);
  const dayName = WDAYS[new Date(y, mo - 1, da).getDay()];
  const cfg = active.find((d) => d.day === dayName);
  if (!cfg) return [];
  const start = toMin(cfg.start);
  const end = toMin(cfg.end);
  if (start === null || end === null || end <= start) return [];
  const slots = [];
  for (let t = start; t + 30 <= end; t += 30) {
    slots.push(fmt12(t));
  }
  const taken = db.appointments
    .filter((a) => a.doctorEmail === doc.email && a.date === dateStr && a.status !== "Cancelled" && a.status !== "Rejected")
    .map((a) => a.slot);
  return slots.map((time) => ({ time, booked: taken.includes(time) }));
}

function bindDateSlots(getDoc, dateId, slotId, preferDate) {
  const dateEl = byId(dateId);
  const slotEl = byId(slotId);

  const fillSlots = () => {
    const cur = getDB();
    const doc = getDoc(cur);
    const slots = (doc && dateEl.value) ? getSlots(doc, dateEl.value, cur) : [];
    slotEl.innerHTML = slots.length ? "" : `<option value="">No available hours</option>`;
    slots.forEach((s) => {
      const opt = new Option(s.booked ? `${s.time} (Booked)` : s.time, s.time);
      opt.disabled = s.booked;
      slotEl.add(opt);
    });
    const open = slots.find((s) => !s.booked);
    if (open) slotEl.value = open.time;
  };

  const fillDates = () => {
    const cur = getDB();
    const doc = getDoc(cur);
    const dates = doc ? getDoctorDates(doc) : [];
    dateEl.innerHTML = dates.length ? "" : `<option value="">No available days</option>`;
    dates.forEach((d) => dateEl.add(new Option(d.label, d.date)));
    const pref = preferDate?.(dates, doc, cur);
    if (pref) dateEl.value = pref;
    fillSlots();
  };

  dateEl?.addEventListener("change", fillSlots);
  return fillDates;
}

function reviewCards(revs) {
  return revs.slice().reverse().map((r) => `
    <article class="review-item">
      <div class="review-item-top">
        <strong>${r.patientName}${r.showDoc ? ` · Dr. ${r.doctorName}` : ""}</strong>
        <span class="review-stars">${"&#9733;".repeat(r.rating)}${"&#9734;".repeat(5 - r.rating)}</span>
      </div>
      <p>${r.comment}</p>
    </article>
  `).join("");
}

function updateHeader(role) {
  const db = getDB();
  const user = role === "admin" ? db.admin : activeUser(role);
  if (!user) return;

  if (qs(".doc-user-meta strong")) {
    qs(".doc-user-meta strong").textContent = user.name;
  }
  if (role === "doctor") {
    qsa("[data-doc-name]").forEach((el) => {
      el.textContent = user.name;
    });
  }
  if (role === "patient" && qs(".doc-welcome h1")?.textContent.includes("Welcome Back,")) {
    qs(".doc-welcome h1 .text-primary").textContent = user.name;
  }

  const panel = qs(".notif-panel");
  const list = role === "patient"
    ? db.appointments.filter((a) => a.patientEmail === user.email)
    : role === "doctor"
      ? db.appointments.filter((a) => a.doctorEmail === user.email)
      : db.appointments;

  if (panel && list.length) {
    panel.innerHTML = `<div class="notif-panel-header">Notifications</div>` + list.slice(-4).reverse().map((a) => `
      <p class="notif-panel-empty" style="padding:0.35rem 0;border-bottom:1px solid var(--border);">
        ${role === "patient"
          ? `Dr. ${a.doctorName} — ${a.date} (${a.status})`
          : `${a.patientName} — ${a.date} at ${a.slot} (${a.status})`}
      </p>
    `).join("");
  }
}

function syncSpecs() {
  const active = getDB().specialties.filter((s) => s.status !== "Deactivated");
  ["doctorSpecialty", "add-doc-spec", "upd-doc-spec"].forEach((id) => {
    const sel = byId(id);
    if (!sel) return;
    active.forEach((sp) => {
      const v = slug(sp.name);
      if (![...sel.options].some((o) => o.value === v)) {
        sel.add(new Option(sp.name, v));
      }
    });
  });
}

function ensureSpecOpt(id, specVal) {
  const sel = byId(id);
  const sl = slug(specVal);
  if (sel && sl && ![...sel.options].some((o) => o.value === sl)) {
    sel.add(new Option(specName(specVal), sl));
  }
}

function initAuth() {
  qsa(".doc-logout-link").forEach((link) => {
    link.addEventListener("click", () => {
      const db = getDB();
      db.currentUser = null;
      saveDB(db);
    });
  });

  byId("register-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    formErr(e.target);
    const db = getDB();
    const email = val("reg-email").toLowerCase();
    const pwd = byId("reg-password").value;

    if (pwd !== byId("reg-confirm").value) {
      return formErr(e.target, "Passwords do not match.");
    }
    if (email === (db.admin.username || "admin") || db.users.some((u) => u.email === email)) {
      return formErr(e.target, "Account already exists.");
    }

    const g = val("reg-gender");
    const dob = val("reg-dob");
    db.users.push({
      name: val("reg-name"),
      email,
      password: pwd,
      phone: val("reg-phone"),
      dob,
      age: calcAge(dob),
      gender: g ? g[0].toUpperCase() + g.slice(1) : "",
      bloodType: val("reg-blood"),
      medicalNotes: val("reg-medical"),
      role: "patient",
      status: "Active"
    });
    saveDB(db);
    e.target.reset();
    location.hash = "register-success";
  });

  const login = byId("login-form");
  if (!login) return;

  login.noValidate = true;
  login.addEventListener("submit", (e) => {
    e.preventDefault();
    formErr(login);
    const id = val("login-email").toLowerCase();
    const pwd = byId("login-password").value;
    const db = getDB();

    if (!id || !pwd) {
      return formErr(login, "Please enter your name/email and password.");
    }

    const isAdminId = id === "admin"
      || id === (db.admin.username || "admin").toLowerCase()
      || id === (db.admin.name || "administrator").toLowerCase();

    const adminPwd = db.admin.password ?? "admin";
    if (isAdminId && pwd === adminPwd) {
      db.currentUser = { role: "admin", username: db.admin.username, name: db.admin.name };
      saveDB(db);
      location.href = "A.admin-dashboard.html";
      return;
    }

    const matches = db.users.filter((u) => {
      const n = (u.name || "").trim().toLowerCase();
      return u.email.toLowerCase() === id || n === id || `dr. ${n}` === id;
    });

    if (!matches.length) {
      return formErr(login, isAdminId
        ? "Incorrect administrator password."
        : "Account not found.");
    }

    const acc = matches.find((u) => u.password === pwd);
    if (!acc) return formErr(login, "Incorrect password.");
    if (acc.status === "Deactivated") return formErr(login, "Account deactivated by administrator.");

    db.currentUser = { role: acc.role, email: acc.email, name: acc.name };
    saveDB(db);
    location.href = acc.role === "doctor" ? "D.doctor-dashboard.html" : "P.patient-dashboard.html";
  });
}

function initPatient(page) {
  updateHeader("patient");
  const db = getDB();
  const pat = activeUser("patient");
  const isVisibleDoc = (u) => u.role === "doctor"
    && u.status !== "Deactivated"
    && (u.schedule || []).some((d) => d.enabled && d.start && d.end);

  if (page === "P.patient-dashboard.html") {
    const mine = pat ? db.appointments.filter((a) => a.patientEmail === pat.email) : [];
    const upcoming = mine.filter((a) => a.status === "Pending" || a.status === "Confirmed");
    const actSpecs = db.specialties.filter((s) => s.status !== "Deactivated");

    setStats(
      upcoming.length,
      mine.filter((a) => a.status === "Completed").length,
      db.users.filter(isVisibleDoc).length,
      actSpecs.length
    );

    if (upcoming.length) {
      renderRows(
        upcoming.map((a) => `
          <tr>
            <td>Dr. ${a.doctorName}</td>
            <td>${specName(a.specialty)}</td>
            <td>${a.date}</td>
            <td>${a.slot}</td>
            <td>${a.paymentMethod}</td>
            <td>${badge(a.status)}</td>
          </tr>
        `),
        6,
        ""
      );
    }

    if (actSpecs.length && byId("pat-spec-grid")) {
      byId("pat-spec-grid").innerHTML = actSpecs.map((s) => `
        <a href="P.doctors.html?spec=${slug(s.name)}" class="specialty-chip">
          <span>${s.name}</span>
          <span>&rarr;</span>
        </a>
      `).join("");
    }
  }

  if (page === "P.profile.html") {
    const fill = (p) => setTexts({
      patCardName: p.name || "Patient Account",
      patCardGender: p.gender ? `${p.gender} · Patient` : "Patient Member",
      patCardEmail: p.email,
      patCardPhone: p.phone,
      patCardDob: p.dob,
      patCardAge: p.age ? `${p.age} years` : "—",
      patCardBlood: p.bloodType
    });

    if (pat) {
      fill(pat);
      setVals({
        patFullName: pat.name,
        patEmail: pat.email,
        patPhone: pat.phone,
        patDob: pat.dob,
        patAge: pat.age || calcAge(pat.dob),
        patGender: pat.gender,
        patBlood: pat.bloodType,
        patAllergies: pat.medicalNotes
      });
    }

    byId("patDob")?.addEventListener("change", () => {
      if (!val("patAge")) {
        setVals({ patAge: calcAge(val("patDob")) });
      }
    });

    byId("patient-profile-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const cur = getDB();
      const livePat = activeUser("patient");
      const oldEmail = livePat?.email;
      const newEmail = val("patEmail").toLowerCase();
      if (newEmail !== oldEmail && (newEmail === (cur.admin.username || "admin").toLowerCase() || cur.users.some((u) => u.email === newEmail))) {
        return formErr(e.target, "Email already registered.");
      }
      let target = livePat ? cur.users.find((u) => u.email === oldEmail && u.role === "patient") : null;
      if (!target) {
        target = { role: "patient", password: "123", status: "Active" };
        cur.users.push(target);
      }
      Object.assign(target, {
        name: val("patFullName"),
        email: newEmail,
        phone: val("patPhone"),
        dob: val("patDob"),
        age: val("patAge"),
        gender: val("patGender"),
        bloodType: val("patBlood"),
        medicalNotes: val("patAllergies")
      });
      if (oldEmail) syncUserRefs(cur, oldEmail, target);
      cur.currentUser = { role: "patient", email: target.email, name: target.name };
      saveDB(cur);
      fill(target);
      updateHeader("patient");
      location.hash = "profile-saved";
    });

    const patPwdForm = byId("patient-password-form");
    patPwdForm?.addEventListener("reset", () => formErr(patPwdForm));
    patPwdForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const cur = getDB();
      const livePat = activeUser("patient");
      const target = livePat ? cur.users.find((u) => u.email === livePat.email && u.role === "patient") : null;
      if (!target) return formErr(e.target, "No active patient account found. Please log in first.");
      const curPwd = byId("patCurrentPwd").value;
      const newPwd = byId("patNewPwd").value;
      const confirmPwd = byId("patConfirmPwd").value;
      if (curPwd !== target.password) return formErr(e.target, "Current password is incorrect.");
      if (!newPwd.trim()) return formErr(e.target, "Please enter a new password.");
      if (newPwd !== confirmPwd) return formErr(e.target, "New passwords do not match.");
      target.password = newPwd;
      saveDB(cur);
      e.target.reset();
      location.hash = "password-saved";
    });
  }

  if (page === "P.doctors.html") {
    const sec = qs(".doctors-filter-section");
    const bar = qs(".filter-bar", sec);
    const empty = qs(".empty-state", sec);
    const docs = db.users.filter(isVisibleDoc);
    let grid = null;

    db.specialties.filter((s) => s.status !== "Deactivated").forEach((sp) => {
      const sl = slug(sp.name);
      if (bar && !byId(`spec-${sl}`)) {
        bar.insertAdjacentHTML("beforeend", `
          <div class="filter-pill">
            <input type="radio" id="spec-${sl}" name="specialty">
            <label for="spec-${sl}">${sp.name}</label>
          </div>
        `);
      }
    });

    if (sec && docs.length) {
      grid = document.createElement("div");
      grid.className = "doctors-catalog-grid";
      grid.innerHTML = docs.map((d) => {
        const revs = db.reviews.filter((r) => r.doctorEmail === d.email);
        const avg = revs.length
          ? (revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1)
          : null;
        return `
          <article class="card card-hover doc-catalog-card" data-spec="${slug(d.specialty)}">
            <div class="doc-catalog-top">
              <div class="profile-avatar-lg" style="width:56px;height:56px;margin:0;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
              </div>
              <div>
                <h3>Dr. ${d.name}</h3>
                <span class="badge badge-teal">${specName(d.specialty)}</span>
                <div class="doc-rating-line">
                  ${avg ? `&#9733; ${avg} <span>(${revs.length} reviews)</span>` : "<span>No reviews yet</span>"}
                </div>
              </div>
            </div>
            <div class="doc-catalog-meta">
              <div><span>Experience</span><strong>${d.experience || 0} yrs</strong></div>
              <div><span>Fee</span><strong>${d.fee || 0}</strong></div>
            </div>
            <div class="doc-catalog-actions">
              <a href="#modal-doctor-profile" class="btn btn-outline btn-sm js-view-doc" data-email="${d.email}">View Profile</a>
              <a href="P.book-appointment.html?doctor=${encodeURIComponent(d.email)}" class="btn btn-primary btn-sm">Book Now</a>
            </div>
          </article>
        `;
      }).join("");
      sec.appendChild(grid);

      grid.addEventListener("click", (e) => {
        const btn = e.target.closest(".js-view-doc");
        if (!btn) return;
        const cur = getDB();
        const d = cur.users.find((u) => u.email === btn.dataset.email && u.role === "doctor");
        if (!d) return;
        const revs = cur.reviews.filter((r) => r.doctorEmail === d.email);
        const days = (d.schedule || []).filter((x) => x.enabled && x.start && x.end);
        setTexts({
          "float-doc-name": `Dr. ${d.name}`,
          "float-doc-spec": specName(d.specialty),
          "float-doc-rate": revs.length
            ? `★ ${(revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1)} (${revs.length} reviews)`
            : "No reviews yet",
          "float-doc-exp": `${d.experience || 0} Years`,
          "float-doc-fee": d.fee || "0",
          "float-doc-license": d.licenseId,
          "float-doc-contact": [d.email, d.phone].filter(Boolean).join(" · "),
          "float-doc-hours": days.length
            ? days.map((x) => `${x.day.slice(0, 3)} ${x.start}–${x.end}`).join(", ")
            : "No schedule added yet",
          "float-doc-bio": d.bio
        });
        byId("float-doc-book").href = `P.book-appointment.html?doctor=${encodeURIComponent(d.email)}`;
        byId("float-doc-reviews").innerHTML = reviewCards(revs.slice(-4));
      });
    }

    const applyFilter = (selected, labelText = "") => {
      let shown = 0;
      if (grid) {
        qsa(".doc-catalog-card", grid).forEach((card) => {
          const match = selected === "all" || card.dataset.spec === selected;
          card.hidden = !match;
          if (match) shown++;
        });
        grid.hidden = shown === 0;
      }
      if (empty) {
        empty.hidden = shown > 0;
        if (shown === 0) {
          qs("h3", empty).textContent = selected === "all"
            ? "No doctors available yet"
            : `No doctors in ${labelText || "this specialty"}`;
          qs("p", empty).textContent = selected === "all"
            ? "Doctors will appear here once they set their working schedule."
            : "No available doctors with a working schedule are currently listed in this specialty.";
        }
      }
    };

    bar?.addEventListener("change", (e) => {
      const selected = e.target.id.replace("spec-", "");
      const labelText = qs(`label[for="${e.target.id}"]`, bar)?.textContent.trim() || "";
      applyFilter(selected, labelText);
    });

    applyFilter("all");

    const sp = new URLSearchParams(location.search).get("spec");
    const radio = sp && byId(`spec-${slug(sp)}`);
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  if (page === "P.book-appointment.html") {
    const form = byId("booking-form");
    const docs = db.users.filter(isVisibleDoc);
    const doc = docs.find((d) => d.email === new URLSearchParams(location.search).get("doctor")) || docs[0];
    if (!doc) {
      formErr(form, "No available doctors with a working schedule yet.");
      form?.addEventListener("submit", (e) => {
        e.preventDefault();
        formErr(form, "No available doctors with a working schedule yet.");
      });
      return;
    }

    setVals({
      "book-doc-name": `Dr. ${doc.name}`,
      "book-doc-spec": specName(doc.specialty),
      "book-doc-fee": doc.fee || "0"
    });

    const activeDays = (doc.schedule || []).filter((d) => d.enabled && d.start && d.end);
    byId("book-schedule-hint").textContent = activeDays.length
      ? `Doctor working days: ${activeDays.map((d) => `${d.day.slice(0, 3)} (${d.start}–${d.end})`).join(", ")}`
      : "Doctor has not added working hours yet.";

    const refreshSlots = bindDateSlots(
      (cur) => cur.users.find((u) => u.email === doc.email && u.role === "doctor") || doc,
      "book-date",
      "book-slot",
      (dates, d, cur) => (dates.find((x) => getSlots(d, x.date, cur).some((s) => !s.booked)) || dates[0])?.date
    );
    refreshSlots();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(form);
      const cur = getDB();
      const patient = activeUser("patient");
      if (!patient) return formErr(form, "Please register or log in as a patient first.");
      if (!val("book-date") || !val("book-slot")) return formErr(form, "No open day or time slot selected.");

      cur.appointments.push({
        id: nextId("APT", cur.appointments, 101),
        patientEmail: patient.email,
        patientName: patient.name,
        doctorEmail: doc.email,
        doctorName: doc.name,
        specialty: doc.specialty,
        date: val("book-date"),
        slot: val("book-slot"),
        visitType: "Consultation",
        reason: val("book-reason") || "General Consultation",
        paymentMethod: qs('input[name="paymentMethod"]:checked', form)?.value || "Cash",
        status: "Pending"
      });
      saveDB(cur);
      setVals({ "book-reason": "" });
      refreshSlots();
      location.hash = "booking-confirmed";
    });
  }

  if (page === "P.my-appointments.html") {
    let selId = null;

    const render = () => {
      const cur = getDB();
      const patient = activeUser("patient");
      const mine = patient ? cur.appointments.filter((a) => a.patientEmail === patient.email) : [];
      const upcoming = mine.filter((a) => a.status === "Pending" || a.status === "Confirmed");
      const completed = mine.filter((a) => a.status === "Completed");
      setStats(upcoming.length, completed.length, mine.length - upcoming.length - completed.length);

      renderRows(
        mine.map((a) => {
          const fs = (a.status === "Pending" || a.status === "Confirmed")
            ? "upcoming"
            : a.status === "Completed"
              ? "completed"
              : "cancelled";
          const actions = fs === "upcoming"
            ? `<a href="#modal-reschedule" class="btn btn-outline btn-sm js-act" data-id="${a.id}" data-act="r">Reschedule</a> <a href="#modal-cancel" class="btn btn-danger-soft btn-sm js-act" data-id="${a.id}">Cancel</a>`
            : fs === "completed"
              ? `<a href="#modal-review" class="btn btn-primary btn-sm js-act" data-id="${a.id}">Rate Doctor</a>`
              : "—";
          return `
            <tr data-status="${fs}">
              <td><strong>Dr. ${a.doctorName}</strong><div class="table-sub">${specName(a.specialty)}</div></td>
              <td>${a.date}<div class="table-sub">${a.slot}</div></td>
              <td>${a.paymentMethod}</td>
              <td>${badge(a.status)}</td>
              <td class="table-actions">${actions}</td>
            </tr>
          `;
        }),
        5,
        "No appointments booked yet."
      );
    };

    const fillResched = bindDateSlots(
      (cur) => {
        const a = cur.appointments.find((x) => x.id === selId);
        return a && cur.users.find((u) => u.email === a.doctorEmail && u.role === "doctor");
      },
      "resched-date",
      "resched-slot",
      (dates) => {
        const a = getDB().appointments.find((x) => x.id === selId);
        return (a && dates.some((x) => x.date === a.date)) ? a.date : dates[0]?.date;
      }
    );

    render();

    qs(".data-table tbody")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".js-act");
      if (!btn) return;
      selId = btn.dataset.id;
      if (btn.dataset.act === "r") fillResched();
    });

    qs("#modal-reschedule form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = getDB();
      const a = cur.appointments.find((x) => x.id === selId);
      if (a) {
        a.date = val("resched-date");
        a.slot = val("resched-slot");
        a.status = "Pending";
        saveDB(cur);
        render();
      }
      location.hash = "modal-reschedule-done";
    });

    qs("#modal-cancel form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = getDB();
      const a = cur.appointments.find((x) => x.id === selId);
      if (a) {
        a.status = "Cancelled";
        saveDB(cur);
        render();
      }
      e.target.reset();
      location.hash = "modal-cancel-done";
    });

    qs("#modal-review form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = getDB();
      const a = cur.appointments.find((x) => x.id === selId);
      if (a) {
        cur.reviews.push({
          id: nextId("REV", cur.reviews),
          doctorEmail: a.doctorEmail,
          doctorName: a.doctorName,
          patientEmail: a.patientEmail,
          patientName: a.patientName,
          rating: Number(qs('input[name="rating"]:checked', e.target)?.value || 5),
          comment: val("review-comment")
        });
        saveDB(cur);
      }
      e.target.reset();
      location.hash = "modal-review-done";
    });
  }
}

function initDoctor(page) {
  updateHeader("doctor");
  const db = getDB();
  const doc = activeUser("doctor");
  const appts = doc ? db.appointments.filter((a) => a.doctorEmail === doc.email) : [];

  if (page === "D.doctor-dashboard.html") {
    const upcoming = appts.filter((a) => a.status === "Pending" || a.status === "Confirmed");
    const today = new Date().toISOString().slice(0, 10);
    const todayAppts = appts.filter((a) => a.date === today);

    setStats(
      appts.length,
      new Set(appts.map((a) => a.patientEmail)).size,
      upcoming.length,
      (doc?.schedule || []).filter((d) => d.enabled).length,
      todayAppts.length,
      todayAppts.filter((a) => a.status === "Completed").length,
      todayAppts.filter((a) => a.status === "Pending" || a.status === "Confirmed").length
    );

    if (upcoming.length) {
      renderRows(
        upcoming.map((a) => `
          <tr>
            <td>${a.patientName}</td>
            <td>${a.date}</td>
            <td>${a.slot}</td>
            <td>${a.reason || a.visitType}</td>
            <td>${badge(a.status)}</td>
          </tr>
        `),
        5,
        ""
      );
    }
  }

  if (page === "D.doctor-profile.html") {
    const fill = (d) => setTexts({
      cardName: `Dr. ${d.name || "Doctor"}`,
      cardSpecialty: specName(d.specialty),
      cardEmail: d.email,
      cardPhone: d.phone,
      cardExp: d.experience ? `${d.experience} Years` : "—",
      cardSpecialty2: specName(d.specialty),
      cardFee: d.fee
    });

    if (doc) {
      fill(doc);
      ensureSpecOpt("doctorSpecialty", doc.specialty);
      setVals({
        doctorFullName: doc.name,
        doctorEmail: doc.email,
        doctorPhone: doc.phone,
        doctorSpecialty: slug(doc.specialty),
        doctorExperience: doc.experience,
        doctorBio: doc.bio
      });
    }

    byId("doctor-profile-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const cur = getDB();
      const liveDoc = activeUser("doctor");
      const oldEmail = liveDoc?.email;
      const newEmail = val("doctorEmail").toLowerCase();
      if (newEmail !== oldEmail && (newEmail === (cur.admin.username || "admin").toLowerCase() || cur.users.some((u) => u.email === newEmail))) {
        return formErr(e.target, "Email already registered.");
      }
      let target = liveDoc ? cur.users.find((u) => u.email === oldEmail && u.role === "doctor") : null;
      if (!target) {
        target = { role: "doctor", password: "123", status: "Active", fee: "0", schedule: [] };
        cur.users.push(target);
      }
      Object.assign(target, {
        name: val("doctorFullName"),
        email: newEmail,
        phone: val("doctorPhone"),
        specialty: slug(val("doctorSpecialty")),
        experience: val("doctorExperience"),
        bio: val("doctorBio")
      });
      if (oldEmail) syncUserRefs(cur, oldEmail, target);
      cur.currentUser = { role: "doctor", email: target.email, name: target.name };
      saveDB(cur);
      fill(target);
      updateHeader("doctor");
      location.hash = "profile-saved";
    });

    const docPwdForm = byId("doctor-password-form");
    docPwdForm?.addEventListener("reset", () => formErr(docPwdForm));
    docPwdForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const cur = getDB();
      const liveDoc = activeUser("doctor");
      const target = liveDoc ? cur.users.find((u) => u.email === liveDoc.email && u.role === "doctor") : null;
      if (!target) return formErr(e.target, "No active doctor account found. Please log in first.");
      const curPwd = byId("doctorCurrentPwd").value;
      const newPwd = byId("doctorNewPwd").value;
      const confirmPwd = byId("doctorConfirmPwd").value;
      if (curPwd !== target.password) return formErr(e.target, "Current password is incorrect.");
      if (!newPwd.trim()) return formErr(e.target, "Please enter a new password.");
      if (newPwd !== confirmPwd) return formErr(e.target, "New passwords do not match.");
      target.password = newPwd;
      saveDB(cur);
      e.target.reset();
      location.hash = "password-saved";
    });
  }

  if (page === "D.manage-availability.html") {
    const rows = qsa("#availabilityForm tbody tr");
    if (doc?.schedule?.length) {
      rows.forEach((tr, i) => {
        const item = doc.schedule[i];
        if (!item) return;
        qs(".availability-toggle", tr).checked = Boolean(item.enabled);
        qsa(".availability-time", tr).forEach((inp, k) => {
          inp.value = [item.start, item.end][k] || "";
        });
      });
    }

    byId("availabilityForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const nextSchedule = [];
      for (let i = 0; i < rows.length; i++) {
        const tr = rows[i];
        const enabled = qs(".availability-toggle", tr).checked;
        const times = qsa(".availability-time", tr);
        const start = times[0].value;
        const end = times[1].value;
        if (enabled && (!start || !end)) {
          return formErr(e.target, `Please select both start time and end time for ${DAYS[i]}.`);
        }
        if (enabled && toMin(end) <= toMin(start)) {
          return formErr(e.target, `End time must be after start time for ${DAYS[i]}.`);
        }
        nextSchedule.push({
          day: DAYS[i],
          enabled,
          start: enabled ? start : "",
          end: enabled ? end : ""
        });
      }
      const cur = getDB();
      const target = doc && cur.users.find((u) => u.email === doc.email && u.role === "doctor");
      if (target) {
        target.schedule = nextSchedule;
        saveDB(cur);
      }
      location.hash = "availability-saved";
    });
  }

  if (page === "D.doctor-schedule.html" && doc?.schedule?.length) {
    let workingDays = 0;
    let totalMins = 0;
    doc.schedule.forEach((item) => {
      const cells = qsa(`#scheduleTableBody tr[data-day="${item.day.toLowerCase()}"] td`);
      if (cells.length && item.enabled && item.start && item.end) {
        workingDays++;
        const diff = (toMin(item.end) || 0) - (toMin(item.start) || 0);
        if (diff > 0) totalMins += diff;
        cells[1].textContent = `${item.start} – ${item.end}`;
        cells[2].innerHTML = `<span class="badge badge-success">Available</span>`;
      }
    });
    setStats(workingDays, Math.round(totalMins / 60), workingDays > 0 ? 30 : "—", 7 - workingDays);
  }

  if (page === "D.appointments.html") {
    setStats(
      appts.length,
      appts.filter((a) => a.status === "Confirmed" || a.status === "Completed").length,
      appts.filter((a) => a.status === "Pending").length
    );
    if (appts.length) {
      const counts = appts.reduce((acc, a) => ({ ...acc, [a.patientEmail]: (acc[a.patientEmail] || 0) + 1 }), {});
      renderRows(
        appts.map((a) => `
          <tr>
            <td>${a.patientName}</td>
            <td>${a.date}</td>
            <td>${a.slot}</td>
            <td>${a.reason || a.visitType}</td>
            <td>${counts[a.patientEmail]}</td>
            <td>${badge(a.status)}</td>
            <td class="table-actions"><a href="#modal-appt-patient" class="btn btn-outline btn-sm js-appt-pat" data-id="${a.id}">View Profile</a></td>
          </tr>
        `),
        7,
        ""
      );

      qs(".data-table tbody").addEventListener("click", (e) => {
        const btn = e.target.closest(".js-appt-pat");
        if (!btn) return;
        const cur = getDB();
        const a = cur.appointments.find((x) => x.id === btn.dataset.id);
        if (!a) return;
        const p = cur.users.find((u) => u.email === a.patientEmail && u.role === "patient");
        const ageVal = p ? (p.age || calcAge(p.dob)) : "";
        setTexts({
          apptPatName: p?.name || a.patientName,
          apptPatEmail: p?.email || a.patientEmail,
          apptPatPhone: p?.phone,
          apptPatGenderAge: [p?.gender, ageVal ? `${ageVal} years` : ""].filter(Boolean).join(" · "),
          apptPatBlood: p?.bloodType,
          apptPatReason: a.reason || a.visitType,
          apptPatNotes: p?.medicalNotes || "None"
        });
      });
    }
  }

  if (page === "D.patient-profile.html") {
    const today = new Date().toISOString().slice(0, 10);
    const pastAppts = appts.filter((a) => a.status === "Completed" || (a.status === "Confirmed" && a.date < today));
    const emails = [...new Set(pastAppts.map((a) => a.patientEmail))];
    if (emails.length) {
      renderRows(
        emails.map((email) => {
          const patPast = pastAppts.filter((a) => a.patientEmail === email).sort((x, y) => x.date.localeCompare(y.date));
          const last = patPast[patPast.length - 1];
          const p = db.users.find((u) => u.email === email && u.role === "patient");
          return `
            <tr>
              <td><strong>${p?.name || last.patientName}</strong></td>
              <td>${p?.phone || "—"}</td>
              <td>${email}</td>
              <td>${patPast.length}</td>
              <td>${last.date}</td>
              <td><button type="button" class="btn btn-outline btn-sm js-vp" data-email="${email}">View Profile</button></td>
            </tr>
          `;
        }),
        6,
        ""
      );

      qs(".data-table tbody").addEventListener("click", (e) => {
        const btn = e.target.closest(".js-vp");
        if (!btn) return;
        const cur = getDB();
        const email = btn.dataset.email;
        const p = cur.users.find((u) => u.email === email && u.role === "patient");
        const patPast = cur.appointments
          .filter((a) => a.patientEmail === email && (!doc || a.doctorEmail === doc.email) && (a.status === "Completed" || (a.status === "Confirmed" && a.date < today)))
          .sort((x, y) => x.date.localeCompare(y.date));
        const last = patPast[patPast.length - 1];
        const ageVal = p ? (p.age || calcAge(p.dob)) : "";
        setTexts({
          patientName: p?.name || last?.patientName,
          patientEmail: p?.email || email,
          patientPhone: p?.phone,
          patientGenderAge: [p?.gender, ageVal ? `${ageVal} years` : ""].filter(Boolean).join(" · "),
          patientBlood: p?.bloodType,
          patientCondition: last ? `${last.date} — ${last.reason || last.visitType}` : "—",
          patientAllergy: p?.medicalNotes || "None"
        });
        byId("patientDetails").hidden = false;
      });
    }
  }
}

function initAdmin(page) {
  updateHeader("admin");
  const tb = qs(".data-table tbody");

  if (page === "A.admin-dashboard.html") {
    const db = getDB();
    setStats(
      db.users.filter((u) => u.role === "doctor").length,
      db.specialties.length,
      db.appointments.length,
      db.users.filter((u) => u.role === "patient").length
    );
    if (db.appointments.length) {
      renderRows(
        db.appointments.slice(-6).reverse().map((a) => `
          <tr>
            <td>${a.id}</td>
            <td>${a.patientName}</td>
            <td>Dr. ${a.doctorName}</td>
            <td>${a.date} · ${a.slot}</td>
            <td>${badge(a.status)}</td>
            <td><a href="A.appointments.html" class="btn btn-outline btn-sm">Manage</a></td>
          </tr>
        `),
        6,
        ""
      );
    }

    byId("admin-password-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const cur = getDB();
      const curPwd = byId("admin-cur-pwd").value;
      const newPwd = byId("admin-new-pwd").value;
      const confirmPwd = byId("admin-confirm-pwd").value;
      if (curPwd !== (cur.admin.password ?? "admin")) {
        return formErr(e.target, "Current administrator password is incorrect.");
      }
      if (!newPwd.trim()) {
        return formErr(e.target, "Please enter a new password.");
      }
      if (newPwd !== confirmPwd) {
        return formErr(e.target, "New passwords do not match.");
      }
      cur.admin = { ...baseDB().admin, ...cur.admin, password: newPwd };
      saveDB(cur);
      e.target.reset();
      location.hash = "modal-admin-pwd-saved";
    });
  }

  if (page === "A.doctors.html") {
    let sel = null;

    const render = () => {
      const docs = getDB().users.filter((u) => u.role === "doctor");
      const activeCount = docs.filter((d) => d.status !== "Deactivated").length;
      setStats(docs.length, activeCount, docs.length - activeCount);
      renderRows(
        docs.map((d) => `
          <tr>
            <td><strong>Dr. ${d.name}</strong><div class="table-sub">${d.email}</div></td>
            <td>${specName(d.specialty)}</td>
            <td>${d.fee || 0}</td>
            <td>${badge(d.status || "Active")}</td>
            <td class="table-actions">
              <a href="#modal-view-doctor" class="btn btn-outline btn-sm js-d" data-email="${d.email}">View</a>
              <a href="#modal-edit-doctor" class="btn btn-outline btn-sm js-d" data-email="${d.email}">Update</a>
              <a href="#modal-deactivate-doctor" class="btn ${d.status === "Deactivated" ? "btn-primary" : "btn-danger-soft"} btn-sm js-d" data-email="${d.email}">${d.status === "Deactivated" ? "Activate" : "Deactivate"}</a>
              <a href="#modal-delete-doctor" class="btn btn-danger-solid btn-sm js-d" data-email="${d.email}">Delete</a>
            </td>
          </tr>
        `),
        5,
        'No doctor accounts added yet. Click "+ Add Doctor" to register a doctor.'
      );
    };

    render();

    tb?.addEventListener("click", (e) => {
      const btn = e.target.closest(".js-d");
      if (!btn) return;
      sel = btn.dataset.email;
      const d = getDB().users.find((u) => u.email === sel && u.role === "doctor");
      if (!d) return;

      setDetails("#modal-view-doctor", [
        `Dr. ${d.name}`,
        d.email,
        d.phone || "—",
        `${d.dob || "—"} · ${d.gender || "—"}`,
        specName(d.specialty),
        `${d.experience || 0} Years`,
        d.licenseId || "—",
        d.fee || "0",
        d.bio || "—",
        d.status || "Active"
      ]);
      ensureSpecOpt("upd-doc-spec", d.specialty);
      setVals({
        "upd-doc-name": d.name,
        "upd-doc-email": d.email,
        "upd-doc-phone": d.phone,
        "upd-doc-pwd": d.password,
        "upd-doc-dob": d.dob,
        "upd-doc-gender": d.gender,
        "upd-doc-spec": slug(d.specialty),
        "upd-doc-exp": d.experience,
        "upd-doc-license": d.licenseId === "—" ? "" : d.licenseId,
        "upd-doc-fee": d.fee,
        "upd-doc-status": d.status || "Active",
        "upd-doc-bio": d.bio
      });
      setDeactModal("deact-doc-title", "#modal-deactivate-doctor", d.status === "Deactivated", "Reactivate Doctor Account?", "Deactivate Doctor Account?");
      resetPasswordFields();
    });

    qs("#modal-add-doctor form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const db = getDB();
      const email = val("add-doc-email").toLowerCase();
      if (!val("add-doc-spec")) return formErr(e.target, "Please add a medical specialty in Specialties first.");
      if (email === (db.admin.username || "admin") || db.users.some((u) => u.email === email)) {
        return formErr(e.target, "Email already registered.");
      }

      db.users.push({
        role: "doctor",
        name: val("add-doc-name"),
        email,
        phone: val("add-doc-phone"),
        password: byId("add-doc-pwd").value,
        dob: val("add-doc-dob"),
        gender: val("add-doc-gender"),
        specialty: slug(val("add-doc-spec")),
        experience: val("add-doc-exp") || "0",
        licenseId: val("add-doc-license") || "—",
        fee: val("add-doc-fee") || "0",
        bio: val("add-doc-bio"),
        status: "Active",
        schedule: []
      });
      saveDB(db);
      e.target.reset();
      render();
      location.hash = "modal-doctor-saved";
    });

    qs("#modal-edit-doctor form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const db = getDB();
      const d = db.users.find((u) => u.email === sel && u.role === "doctor");
      const newEmail = val("upd-doc-email").toLowerCase();
      if (!d) return;
      if (newEmail !== sel && (newEmail === (db.admin.username || "admin") || db.users.some((u) => u.email === newEmail))) {
        return formErr(e.target, "Email already registered.");
      }

      Object.assign(d, {
        name: val("upd-doc-name"),
        email: newEmail,
        phone: val("upd-doc-phone"),
        password: byId("upd-doc-pwd").value,
        dob: val("upd-doc-dob"),
        gender: val("upd-doc-gender"),
        specialty: slug(val("upd-doc-spec")),
        experience: val("upd-doc-exp") || "0",
        licenseId: val("upd-doc-license") || "—",
        fee: val("upd-doc-fee") || "0",
        status: val("upd-doc-status"),
        bio: val("upd-doc-bio")
      });
      syncUserRefs(db, sel, d);
      sel = newEmail;
      saveDB(db);
      render();
      location.hash = "modal-doctor-saved";
    });

    qs("#modal-deactivate-doctor .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault();
      const db = getDB();
      const d = db.users.find((u) => u.email === sel && u.role === "doctor");
      if (d) {
        d.status = d.status === "Deactivated" ? "Active" : "Deactivated";
        saveDB(db);
        render();
      }
      location.hash = "modal-doctor-deactivated";
    });

    qs("#modal-delete-doctor .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault();
      const db = getDB();
      delUser(db, "doctor", sel);
      saveDB(db);
      render();
      location.hash = "modal-doctor-deleted";
    });
  }

  if (page === "A.specialties.html") {
    let selId = null;

    const render = () => {
      const db = getDB();
      const sp = db.specialties;
      const activeCount = sp.filter((s) => s.status !== "Deactivated").length;
      setStats(sp.length, activeCount, sp.length - activeCount);
      renderRows(
        sp.map((s) => `
          <tr>
            <td><strong>${s.name}</strong></td>
            <td>${s.description}</td>
            <td>${db.users.filter((u) => u.role === "doctor" && slug(u.specialty) === slug(s.name)).length}</td>
            <td>${badge(s.status || "Active")}</td>
            <td class="table-actions">
              <a href="#modal-view-specialty" class="btn btn-outline btn-sm js-s" data-id="${s.id}">View</a>
              <a href="#modal-edit-specialty" class="btn btn-outline btn-sm js-s" data-id="${s.id}">Update</a>
              <a href="#modal-deactivate-specialty" class="btn ${s.status === "Deactivated" ? "btn-primary" : "btn-danger-soft"} btn-sm js-s" data-id="${s.id}">${s.status === "Deactivated" ? "Activate" : "Deactivate"}</a>
              <a href="#modal-delete-specialty" class="btn btn-danger-solid btn-sm js-s" data-id="${s.id}">Delete</a>
            </td>
          </tr>
        `),
        5,
        'No medical specialties added yet. Click "+ Add Specialty" to create one.'
      );
    };

    render();

    tb?.addEventListener("click", (e) => {
      const btn = e.target.closest(".js-s");
      if (!btn) return;
      selId = btn.dataset.id;
      const db = getDB();
      const s = db.specialties.find((x) => x.id === selId);
      if (!s) return;

      setDetails("#modal-view-specialty", [
        s.name,
        s.description,
        db.users.filter((u) => u.role === "doctor" && slug(u.specialty) === slug(s.name)).length,
        s.status || "Active"
      ]);
      setVals({ "upd-spec-name": s.name, "upd-spec-desc": s.description });
      setDeactModal("deact-spec-title", "#modal-deactivate-specialty", s.status === "Deactivated", "Activate Specialty?", "Deactivate Specialty?");
    });

    qs("#modal-add-specialty form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const db = getDB();
      const name = val("spec-name");
      if (db.specialties.some((s) => slug(s.name) === slug(name))) {
        return formErr(e.target, "Specialty already exists.");
      }
      db.specialties.push({
        id: nextId("SP", db.specialties),
        name,
        description: val("spec-desc") || "—",
        status: "Active"
      });
      saveDB(db);
      e.target.reset();
      render();
      location.hash = "modal-specialty-saved";
    });

    qs("#modal-edit-specialty form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const db = getDB();
      const s = db.specialties.find((x) => x.id === selId);
      const name = val("upd-spec-name");
      if (!s) return;
      if (db.specialties.some((x) => x.id !== selId && slug(x.name) === slug(name))) {
        return formErr(e.target, "Specialty already exists.");
      }

      const oldSlug = slug(s.name);
      const newSlug = slug(name);
      s.name = name;
      s.description = val("upd-spec-desc") || "—";
      if (oldSlug !== newSlug) {
        db.users.forEach((u) => {
          if (u.role === "doctor" && slug(u.specialty) === oldSlug) u.specialty = newSlug;
        });
        db.appointments.forEach((a) => {
          if (slug(a.specialty) === oldSlug) a.specialty = newSlug;
        });
      }
      saveDB(db);
      render();
      location.hash = "modal-specialty-saved";
    });

    qs("#modal-deactivate-specialty .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault();
      const db = getDB();
      const s = db.specialties.find((x) => x.id === selId);
      if (s) {
        s.status = s.status === "Deactivated" ? "Active" : "Deactivated";
        saveDB(db);
        render();
      }
      location.hash = "modal-specialty-deactivated";
    });

    qs("#modal-delete-specialty .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault();
      const db = getDB();
      db.specialties = db.specialties.filter((x) => x.id !== selId);
      saveDB(db);
      render();
      location.hash = "modal-specialty-deleted";
    });
  }

  if (page === "A.appointments.html") {
    let selId = null;

    const render = () => {
      const list = getDB().appointments;
      setStats(
        list.length,
        list.filter((a) => a.status === "Pending").length,
        list.filter((a) => a.status === "Confirmed" || a.status === "Completed").length,
        list.filter((a) => a.status === "Rejected" || a.status === "Cancelled").length
      );
      renderRows(
        list.map((a) => {
          const fs = a.status === "Confirmed"
            ? "upcoming"
            : a.status === "Completed"
              ? "completed"
              : (a.status === "Rejected" || a.status === "Cancelled")
                ? "cancelled"
                : "pending";
          return `
            <tr data-status="${fs}">
              <td>${a.id}</td>
              <td>${a.patientName}</td>
              <td>Dr. ${a.doctorName}<div class="table-sub">${specName(a.specialty)}</div></td>
              <td>${a.date}<div class="table-sub">${a.slot}</div></td>
              <td>${a.paymentMethod}</td>
              <td>${badge(a.status)}</td>
              <td class="table-actions">
                <a href="#modal-view-appt" class="btn btn-outline btn-sm js-a" data-id="${a.id}">View</a>
                <a href="#modal-confirm-appt" class="btn btn-primary btn-sm js-a" data-id="${a.id}">Confirm</a>
                <a href="#modal-reject-appt" class="btn btn-danger-soft btn-sm js-a" data-id="${a.id}">Reject</a>
                <a href="#modal-status-appt" class="btn btn-outline btn-sm js-a" data-id="${a.id}">Status</a>
              </td>
            </tr>
          `;
        }),
        7,
        "No appointment records found."
      );
    };

    render();

    tb?.addEventListener("click", (e) => {
      const btn = e.target.closest(".js-a");
      if (!btn) return;
      selId = btn.dataset.id;
      const a = getDB().appointments.find((x) => x.id === selId);
      if (a) {
        setDetails("#modal-view-appt", [
          a.id,
          a.patientName,
          `Dr. ${a.doctorName} (${specName(a.specialty)})`,
          `${a.date} · ${a.slot}`,
          a.reason || a.visitType,
          a.paymentMethod,
          a.status
        ]);
        setVals({ "appt-new-status": a.status });
      }
    });

    qs("#modal-confirm-appt .btn-primary")?.addEventListener("click", (e) => {
      e.preventDefault();
      const db = getDB();
      const a = db.appointments.find((x) => x.id === selId);
      if (a) {
        a.status = "Confirmed";
        saveDB(db);
        render();
      }
      location.hash = "modal-appt-updated";
    });

    qs("#modal-reject-appt form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const db = getDB();
      const a = db.appointments.find((x) => x.id === selId);
      if (a) {
        a.status = "Rejected";
        saveDB(db);
        render();
      }
      e.target.reset();
      location.hash = "modal-appt-updated";
    });

    qs("#modal-status-appt form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const db = getDB();
      const a = db.appointments.find((x) => x.id === selId);
      if (a) {
        a.status = val("appt-new-status");
        saveDB(db);
        render();
      }
      location.hash = "modal-appt-updated";
    });
  }

  if (page === "A.patients.html") {
    let sel = null;

    const render = () => {
      const db = getDB();
      const pats = db.users.filter((u) => u.role === "patient");
      const activeCount = pats.filter((p) => p.status !== "Deactivated").length;
      setStats(pats.length, activeCount, pats.length - activeCount);
      renderRows(
        pats.map((p) => `
          <tr>
            <td><strong>${p.name}</strong><div class="table-sub">${p.email}</div></td>
            <td>${p.bloodType || "—"}<div class="table-sub">${p.medicalNotes || "No notes"}</div></td>
            <td>${db.appointments.filter((a) => a.patientEmail === p.email).length}</td>
            <td>${badge(p.status || "Active")}</td>
            <td class="table-actions">
              <a href="#modal-view-patient" class="btn btn-outline btn-sm js-p" data-email="${p.email}">View</a>
              <a href="#modal-edit-patient" class="btn btn-outline btn-sm js-p" data-email="${p.email}">Update</a>
              <a href="#modal-deactivate-patient" class="btn ${p.status === "Deactivated" ? "btn-primary" : "btn-danger-soft"} btn-sm js-p" data-email="${p.email}">${p.status === "Deactivated" ? "Activate" : "Deactivate"}</a>
              <a href="#modal-delete-patient" class="btn btn-danger-solid btn-sm js-p" data-email="${p.email}">Delete</a>
            </td>
          </tr>
        `),
        5,
        "No patient records registered yet."
      );
    };

    render();

    tb?.addEventListener("click", (e) => {
      const btn = e.target.closest(".js-p");
      if (!btn) return;
      sel = btn.dataset.email;
      const p = getDB().users.find((u) => u.email === sel && u.role === "patient");
      if (!p) return;

      setDetails("#modal-view-patient", [
        p.name,
        p.email,
        p.phone || "—",
        p.gender || "—",
        p.dob || "—",
        p.age ? `${p.age} years` : "—",
        p.bloodType || "—",
        p.medicalNotes || "None",
        p.status || "Active"
      ]);
      setVals({
        "upd-pat-name": p.name,
        "upd-pat-email": p.email,
        "upd-pat-phone": p.phone,
        "upd-pat-pwd": p.password,
        "upd-pat-dob": p.dob,
        "upd-pat-age": p.age || calcAge(p.dob),
        "upd-pat-gender": p.gender,
        "upd-pat-blood": p.bloodType,
        "upd-pat-status": p.status || "Active",
        "upd-pat-notes": p.medicalNotes
      });
      setDeactModal("deact-pat-title", "#modal-deactivate-patient", p.status === "Deactivated", "Activate Patient Account?", "Deactivate Patient Account?");
      resetPasswordFields();
    });

    byId("upd-pat-dob")?.addEventListener("change", () => {
      if (!val("upd-pat-age")) {
        setVals({ "upd-pat-age": calcAge(val("upd-pat-dob")) });
      }
    });

    qs("#modal-edit-patient form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      formErr(e.target);
      const db = getDB();
      const p = db.users.find((u) => u.email === sel && u.role === "patient");
      const newEmail = val("upd-pat-email").toLowerCase();
      if (!p) return;
      if (newEmail !== sel && (newEmail === (db.admin.username || "admin") || db.users.some((u) => u.email === newEmail))) {
        return formErr(e.target, "Email already registered.");
      }

      Object.assign(p, {
        name: val("upd-pat-name"),
        email: newEmail,
        phone: val("upd-pat-phone"),
        password: byId("upd-pat-pwd").value,
        dob: val("upd-pat-dob"),
        age: val("upd-pat-age"),
        gender: val("upd-pat-gender"),
        bloodType: val("upd-pat-blood"),
        status: val("upd-pat-status"),
        medicalNotes: val("upd-pat-notes")
      });
      syncUserRefs(db, sel, p);
      sel = newEmail;
      saveDB(db);
      render();
      location.hash = "modal-patient-saved";
    });

    qs("#modal-deactivate-patient .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault();
      const db = getDB();
      const p = db.users.find((u) => u.email === sel && u.role === "patient");
      if (p) {
        p.status = p.status === "Deactivated" ? "Active" : "Deactivated";
        saveDB(db);
        render();
      }
      location.hash = "modal-patient-deactivated";
    });

    qs("#modal-delete-patient .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault();
      const db = getDB();
      delUser(db, "patient", sel);
      saveDB(db);
      render();
      location.hash = "modal-patient-deleted";
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const page = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
  const revs = getDB().reviews;

  initTheme();
  initPasswordToggles();
  syncSpecs();
  initAuth();

  if ((page === "index.html" || page === "") && revs.length) {
    qs("#reviews .container").innerHTML = `
      <div class="panel-header"><div><h2>Patient Reviews</h2></div></div>
      <div class="reviews-stack">${reviewCards(revs.slice(-6).map((r) => ({ ...r, showDoc: true })))}</div>
    `;
  } else if (page.startsWith("P.")) {
    initPatient(page);
  } else if (page.startsWith("D.")) {
    initDoctor(page);
  } else if (page.startsWith("A.")) {
    initAdmin(page);
  }
});
