// MediNova — Live Notepad Database (database.txt only)
const DB_URL = "http://localhost:3000/db";
const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const SPECS = {
  cardiology: "Cardiology", dermatology: "Dermatology", pediatrics: "Pediatrics",
  neurology: "Neurology", orthopedics: "Orthopedics", dentistry: "Dentistry",
  ophthalmology: "Ophthalmology", general: "General Medicine"
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const baseDB = () => ({
  admin: { username: "admin", password: "admin", name: "Administrator" },
  currentUser: null, users: [], specialties: [], appointments: [], reviews: []
});
let memDB = baseDB();

function normalizeDB(p) {
  if (!p) return baseDB();
  const rawUsers = p.users || [];
  const byId = Object.fromEntries(rawUsers.filter((u) => u.id).map((u) => [u.id, u.email]));
  const users = rawUsers.map(({ id, room, ...rest }) => rest);
  const appointments = (p.appointments || []).map(({ patientId, doctorId, ...a }) => ({
    ...a,
    patientEmail: a.patientEmail || byId[patientId] || "",
    doctorEmail: a.doctorEmail || byId[doctorId] || ""
  }));
  const reviews = (p.reviews || []).map(({ patientId, doctorId, ...r }) => ({
    ...r,
    patientEmail: r.patientEmail || byId[patientId] || "",
    doctorEmail: r.doctorEmail || byId[doctorId] || ""
  }));
  const cu = p.currentUser ? {
    role: p.currentUser.role,
    email: p.currentUser.email || byId[p.currentUser.id] || "",
    username: p.currentUser.username,
    name: p.currentUser.name
  } : null;
  return {
    admin: p.admin?.username ? p.admin : baseDB().admin,
    currentUser: cu, users, specialties: p.specialties || [], appointments, reviews
  };
}

const getDB = () => memDB;

function saveDB(db) {
  memDB = db;
  return fetch(DB_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(db, null, 2),
    keepalive: true
  }).catch(() => {});
}

async function loadDB() {
  try {
    const res = await fetch(DB_URL, { cache: "no-store" });
    if (!res.ok) throw new Error();
    memDB = normalizeDB(await res.json());
  } catch {
    memDB = baseDB();
    const msg = Object.assign(document.createElement("div"), {
      className: "alert alert-warning",
      style: "margin:0.75rem auto;max-width:960px;",
      innerHTML: "<strong>database.txt helper is not running:</strong> Double-click <code>start.bat</code> (or run <code>node server.js</code>) so changes save automatically to <code>database.txt</code>."
    });
    document.body.prepend(msg);
  }
}
const slug = (v = "") => v.trim().toLowerCase() === "general medicine" ? "general" : v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const specName = (v) => SPECS[slug(v)] || getDB().specialties.find((s) => slug(s.name) === slug(v))?.name || (v || "General");
const nextId = (p, list, start = 1) => {
  const max = list.reduce((m, x) => Math.max(m, parseInt(String(x.id || "").replace(/\D+/g, ""), 10) || 0), start - 1) + 1;
  return `#${p}-${max < 10 ? "0" + max : max}`;
};

function calcAge(dob) {
  if (!dob) return "";
  const b = new Date(dob), t = new Date();
  if (isNaN(b)) return "";
  let a = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
  return a >= 0 ? String(a) : "";
}

const badge = (s = "Pending") => {
  const c = (s === "Confirmed" || s === "Active") ? "badge-success" : s === "Pending" ? "badge-warning"
    : s === "Completed" ? "badge-teal" : (s === "Rejected" || s === "Cancelled") ? "badge-danger" : "badge-muted";
  return `<span class="badge ${c}">${s}</span>`;
};

const setStats = (...vals) => $$(".stat-card-value").forEach((el, i) => { if (vals[i] !== undefined) el.textContent = vals[i]; });

function formErr(form, msg = "") {
  let box = $(".js-form-error", form);
  if (!msg) return box?.remove();
  if (!box) {
    box = Object.assign(document.createElement("div"), { className: "alert alert-danger js-form-error" });
    form.prepend(box);
  }
  box.textContent = msg;
}

function activeUser(role) {
  const db = getDB();
  if (db.currentUser?.role === role) {
    const u = db.users.find((x) => x.email === db.currentUser.email && x.role === role);
    if (u) return u;
  }
  return db.users.find((x) => x.role === role && x.status !== "Deactivated") || db.users.find((x) => x.role === role) || null;
}

function syncUserRefs(db, oldEmail, u) {
  db.appointments.forEach((a) => {
    if (u.role === "patient" && a.patientEmail === oldEmail) { a.patientEmail = u.email; a.patientName = u.name; }
    if (u.role === "doctor" && a.doctorEmail === oldEmail) { a.doctorEmail = u.email; a.doctorName = u.name; a.specialty = u.specialty; }
  });
  db.reviews.forEach((r) => {
    if (u.role === "patient" && r.patientEmail === oldEmail) { r.patientEmail = u.email; r.patientName = u.name; }
    if (u.role === "doctor" && r.doctorEmail === oldEmail) { r.doctorEmail = u.email; r.doctorName = u.name; }
  });
  if (db.currentUser?.role === u.role && db.currentUser.email === oldEmail) {
    db.currentUser.email = u.email; db.currentUser.name = u.name;
  }
}

function toMin(t) {
  if (!t?.includes(":")) return null;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

const fmt12 = (m) => {
  const h = Math.floor(m / 60), min = m % 60, h12 = h % 12 || 12;
  return `${h12 < 10 ? "0" + h12 : h12}:${min < 10 ? "0" + min : min} ${h >= 12 ? "PM" : "AM"}`;
};

function getDoctorDates(doc, daysAhead = 28) {
  const active = (doc?.schedule || []).filter((d) => d.enabled && d.start && d.end);
  const wdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const limit = active.length ? daysAhead : 14, out = [];
  for (let i = 0; i < limit; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const dayName = wdays[d.getDay()], cfg = active.find((x) => x.day === dayName);
    if (!active.length || cfg) out.push({ date: ymd, label: `${dayName}, ${ymd} (${cfg ? `${cfg.start} – ${cfg.end}` : "09:00 – 17:00"})` });
  }
  return out;
}

function getSlots(doc, dateStr, db) {
  if (!doc) return [];
  const sch = doc.schedule || [], slots = [];
  if (sch.some((d) => d.enabled) && dateStr) {
    const [y, mo, da] = dateStr.split("-").map(Number);
    const dayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(y, mo - 1, da).getDay()];
    const cfg = sch.find((d) => d.day === dayName);
    if (!cfg?.enabled) return [];
    const s = toMin(cfg.start) || 540, e = toMin(cfg.end) || 1020;
    for (let t = s; t + 30 <= e; t += 30) slots.push(fmt12(t));
  } else {
    for (let t = 540; t <= 990; t += 30) slots.push(fmt12(t));
  }
  const taken = db.appointments.filter((a) => a.doctorEmail === doc.email && a.date === dateStr && a.status !== "Cancelled" && a.status !== "Rejected").map((a) => a.slot);
  return slots.map((time) => ({ time, booked: taken.includes(time) }));
}

function updateHeader(role) {
  const db = getDB(), u = role === "admin" ? db.admin : activeUser(role);
  if (!u) return;
  const chip = $(".doc-user-meta strong");
  if (chip) chip.textContent = u.name;
  if (role === "doctor") $$("[data-doc-name]").forEach((e) => (e.textContent = u.name));
  if (role === "patient" && $(".doc-welcome h1")?.textContent.includes("Welcome Back,")) $(".doc-welcome h1 .text-primary").textContent = u.name;

  const panel = $(".notif-panel");
  const list = role === "patient" ? db.appointments.filter((a) => a.patientEmail === u.email)
    : role === "doctor" ? db.appointments.filter((a) => a.doctorEmail === u.email) : db.appointments;
  if (panel && list.length) {
    panel.innerHTML = `<div class="notif-panel-header">Notifications</div>` + list.slice(-4).reverse().map((a) =>
      `<p class="notif-panel-empty" style="padding:0.35rem 0;border-bottom:1px solid var(--border);">${role === "patient" ? `Dr. ${a.doctorName} — ${a.date} (${a.status})` : `${a.patientName} — ${a.date} at ${a.slot} (${a.status})`}</p>`
    ).join("");
  }
}

function syncSpecs() {
  const active = getDB().specialties.filter((s) => s.status !== "Deactivated");
  ["reg-specialty", "doctorSpecialty"].forEach((id) => {
    const sel = document.getElementById(id);
    active.forEach((sp) => {
      if (sel && ![...sel.options].some((o) => slug(o.value) === slug(sp.name))) sel.add(new Option(sp.name, slug(sp.name)));
    });
  });
  ["add-doc-spec", "upd-doc-spec"].forEach((id) => {
    const sel = document.getElementById(id);
    active.forEach((sp) => {
      if (sel && ![...sel.options].some((o) => o.value.toLowerCase() === sp.name.toLowerCase())) sel.add(new Option(sp.name, sp.name));
    });
  });
}

function initAuth() {
  $$(".doc-logout-link").forEach((a) => a.addEventListener("click", async (e) => {
    e.preventDefault();
    const db = getDB(); db.currentUser = null; await saveDB(db);
    location.href = a.getAttribute("href") || "R.login.html";
  }));

  const reg = $("#register-form");
  if (reg) reg.addEventListener("submit", async (e) => {
    e.preventDefault(); formErr(reg);
    const db = getDB(), role = $('input[name="role"]:checked', reg)?.value || "patient";
    const email = $("#reg-email").value.trim().toLowerCase(), pwd = $("#reg-password").value;
    if (pwd !== $("#reg-confirm").value) return formErr(reg, "Passwords do not match.");
    if (email === (db.admin.username || "admin") || db.users.some((u) => u.email === email)) return formErr(reg, "Account already exists.");
    const g = $("#reg-gender").value;
    const base = {
      name: $("#reg-name").value.trim(), email, password: pwd, phone: $("#reg-phone").value.trim(),
      dob: $("#reg-dob").value, gender: g ? g[0].toUpperCase() + g.slice(1) : "", status: "Active"
    };
    const user = role === "doctor" ? {
      ...base, role: "doctor", specialty: slug($("#reg-specialty").value || "general"),
      experience: $("#reg-experience").value.trim() || "0", licenseId: $("#reg-license").value.trim() || "—",
      fee: $("#reg-fee").value.trim() || "0", bio: "", schedule: []
    } : {
      ...base, role: "patient", age: calcAge(base.dob),
      bloodType: $("#reg-blood").value, medicalNotes: $("#reg-medical").value.trim()
    };
    db.users.push(user); await saveDB(db); reg.reset(); location.hash = "register-success";
  });

  const login = $("#login-form");
  if (login) {
    login.noValidate = true;
    login.addEventListener("submit", async (e) => {
      e.preventDefault(); formErr(login);
      const id = $("#login-email").value.trim().toLowerCase(), pwd = $("#login-password").value, db = getDB();
      if (!id || !pwd) return formErr(login, "Please enter your email/username and password.");
      if ((id === "admin" && pwd === "admin") || (id === (db.admin.username || "admin").toLowerCase() && pwd === db.admin.password)) {
        db.currentUser = { role: "admin", username: db.admin.username, name: db.admin.name };
        await saveDB(db); return (location.href = "A.admin-dashboard.html");
      }
      const role = $('input[name="role"]:checked', login)?.value || "patient";
      const acc = db.users.find((u) => u.email === id && u.role === role);
      if (!acc) return formErr(login, `No ${role} account found. Please register first.`);
      if (acc.password !== pwd) return formErr(login, "Incorrect password.");
      if (acc.status === "Deactivated") return formErr(login, "Account deactivated by administrator.");
      db.currentUser = { role: acc.role, email: acc.email, name: acc.name };
      await saveDB(db); location.href = role === "doctor" ? "D.doctor-dashboard.html" : "P.patient-dashboard.html";
    });
  }
}

function initPatient(page) {
  updateHeader("patient");
  const db = getDB(), pat = activeUser("patient");

  if (page === "P.patient-dashboard.html") {
    const mine = pat ? db.appointments.filter((a) => a.patientEmail === pat.email) : [];
    const up = mine.filter((a) => a.status === "Pending" || a.status === "Confirmed");
    setStats(up.length, mine.filter((a) => a.status === "Completed").length,
      db.users.filter((u) => u.role === "doctor" && u.status !== "Deactivated").length,
      db.specialties.filter((s) => s.status !== "Deactivated").length);
    if (up.length) $(".data-table tbody").innerHTML = up.map((a) =>
      `<tr><td>Dr. ${a.doctorName}</td><td>${specName(a.specialty)}</td><td>${a.date}</td><td>${a.slot}</td><td>${a.paymentMethod}</td><td>${badge(a.status)}</td></tr>`
    ).join("");
    $$(".specialty-chip").forEach((c) => { const s = $("span", c); if (s) c.href = `P.doctors.html?spec=${slug(s.textContent)}`; });
  }

  if (page === "P.profile.html") {
    const fill = (p) => {
      $("#patCardName").textContent = p.name || "Patient Account";
      $("#patCardGender").textContent = p.gender ? `${p.gender} · Patient` : "Patient Member";
      $("#patCardEmail").textContent = p.email || "—"; $("#patCardPhone").textContent = p.phone || "—";
      $("#patCardDob").textContent = p.dob || "—"; $("#patCardAge").textContent = p.age ? `${p.age} years` : "—";
      $("#patCardBlood").textContent = p.bloodType || "—";
    };
    if (pat) {
      fill(pat);
      $("#patFullName").value = pat.name || ""; $("#patEmail").value = pat.email || ""; $("#patPhone").value = pat.phone || "";
      $("#patDob").value = pat.dob || ""; $("#patAge").value = pat.age || calcAge(pat.dob);
      $("#patGender").value = pat.gender || ""; $("#patBlood").value = pat.bloodType || ""; $("#patAllergies").value = pat.medicalNotes || "";
    }
    $("#patDob")?.addEventListener("change", () => { if (!$("#patAge").value) $("#patAge").value = calcAge($("#patDob").value); });
    $("#patient-profile-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = getDB(), oldEmail = pat?.email;
      let t = pat ? cur.users.find((u) => u.email === oldEmail && u.role === "patient") : null;
      if (!t) {
        t = { role: "patient", password: "123", status: "Active" };
        cur.users.push(t);
      }
      Object.assign(t, {
        name: $("#patFullName").value.trim(), email: $("#patEmail").value.trim().toLowerCase(), phone: $("#patPhone").value.trim(),
        dob: $("#patDob").value, age: $("#patAge").value.trim(), gender: $("#patGender").value,
        bloodType: $("#patBlood").value, medicalNotes: $("#patAllergies").value.trim()
      });
      if (oldEmail) syncUserRefs(cur, oldEmail, t);
      cur.currentUser = { role: "patient", email: t.email, name: t.name };
      saveDB(cur); fill(t); updateHeader("patient"); location.hash = "profile-saved";
    });
  }

  if (page === "P.doctors.html") {
    const sec = $(".doctors-filter-section"), bar = $(".filter-bar", sec);
    const docs = db.users.filter((u) => u.role === "doctor" && u.status !== "Deactivated");
    db.specialties.filter((s) => s.status !== "Deactivated").forEach((sp) => {
      const sl = slug(sp.name);
      if (bar && !$(`#spec-${sl}`)) bar.insertAdjacentHTML("beforeend", `<div class="filter-pill"><input type="radio" id="spec-${sl}" name="specialty"><label for="spec-${sl}">${sp.name}</label></div>`);
    });
    if (sec && docs.length) {
      $(".empty-state", sec)?.remove();
      const grid = Object.assign(document.createElement("div"), { className: "doctors-catalog-grid" });
      grid.innerHTML = docs.map((d) => {
        const revs = db.reviews.filter((r) => r.doctorEmail === d.email);
        const avg = revs.length ? (revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1) : null;
        return `<article class="card card-hover doc-catalog-card" data-spec="${slug(d.specialty)}">
          <div class="doc-catalog-top"><div class="profile-avatar-lg" style="width:56px;height:56px;margin:0;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
          <div><h3>Dr. ${d.name}</h3><span class="badge badge-teal">${specName(d.specialty)}</span>
          <div class="doc-rating-line">${avg ? `&#9733; ${avg} <span>(${revs.length} reviews)</span>` : "<span>No reviews yet</span>"}</div></div></div>
          <div class="doc-catalog-meta"><div><span>Experience</span><strong>${d.experience || 0} yrs</strong></div><div><span>Fee</span><strong>${d.fee || 0}</strong></div></div>
          <div class="doc-catalog-actions"><a href="#modal-doctor-profile" class="btn btn-outline btn-sm js-view-doc" data-email="${d.email}">View Profile</a>
          <a href="P.book-appointment.html?doctor=${encodeURIComponent(d.email)}" class="btn btn-primary btn-sm">Book Now</a></div></article>`;
      }).join("");
      sec.appendChild(grid);
      grid.addEventListener("click", (e) => {
        const b = e.target.closest(".js-view-doc"); if (!b) return;
        const d = getDB().users.find((u) => u.email === b.dataset.email && u.role === "doctor"); if (!d) return;
        const revs = getDB().reviews.filter((r) => r.doctorEmail === d.email);
        const rateTxt = revs.length ? `★ ${(revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1)} (${revs.length} reviews)` : "No reviews yet";
        const days = (d.schedule || []).filter((x) => x.enabled && x.start && x.end);
        const hrs = days.length ? days.map((x) => `${x.day.slice(0, 3)} ${x.start}–${x.end}`).join(", ") : "Daily 09:00 – 17:00";
        $("#float-doc-name").textContent = `Dr. ${d.name}`;
        $("#float-doc-spec").textContent = specName(d.specialty);
        $("#float-doc-rate").textContent = rateTxt;
        $("#float-doc-exp").textContent = `${d.experience || 0} Years`;
        $("#float-doc-fee").textContent = d.fee || "0";
        $("#float-doc-license").textContent = d.licenseId || "—";
        $("#float-doc-contact").textContent = [d.email, d.phone].filter(Boolean).join(" · ") || "—";
        $("#float-doc-hours").textContent = hrs;
        $("#float-doc-bio").textContent = d.bio || "—";
        $("#float-doc-book").href = `P.book-appointment.html?doctor=${encodeURIComponent(d.email)}`;
        $("#float-doc-reviews").innerHTML = revs.slice(-4).reverse().map((r) =>
          `<article class="review-item"><div class="review-item-top"><strong>${r.patientName}</strong><span class="review-stars">${"&#9733;".repeat(r.rating)}${"&#9734;".repeat(5 - r.rating)}</span></div><p>${r.comment}</p></article>`
        ).join("");
      });
      bar?.addEventListener("change", (e) => {
        const sel = e.target.id.replace("spec-", "");
        $$(".doc-catalog-card", grid).forEach((c) => (c.hidden = sel !== "all" && c.dataset.spec !== sel));
      });
    }
    const q = new URLSearchParams(location.search).get("spec");
    const r = q && $(`#spec-${slug(q)}`);
    if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
  }

  if (page === "P.book-appointment.html") {
    const form = $("#booking-form"), dt = $("#book-date"), sl = $("#book-slot");
    if (!form) return;
    const docs = db.users.filter((u) => u.role === "doctor" && u.status !== "Deactivated");
    const doc = docs.find((d) => d.email === new URLSearchParams(location.search).get("doctor")) || docs[0];
    if (!doc) return formErr(form, "No doctors registered yet. Ask Admin or a Doctor to register first.");

    $("#book-doc-name").value = `Dr. ${doc.name}`;
    $("#book-doc-spec").value = specName(doc.specialty);
    $("#book-doc-fee").value = doc.fee || "0";
    const activeDays = (doc.schedule || []).filter((d) => d.enabled && d.start && d.end);
    $("#book-schedule-hint").textContent = activeDays.length
      ? `Doctor working days: ${activeDays.map((d) => `${d.day.slice(0, 3)} (${d.start}–${d.end})`).join(", ")}`
      : "Doctor uses standard hours (09:00 AM – 05:00 PM).";

    const fillSlots = () => {
      const cur = getDB(), liveDoc = cur.users.find((u) => u.email === doc.email && u.role === "doctor") || doc;
      const slots = dt.value ? getSlots(liveDoc, dt.value, cur) : [];
      sl.innerHTML = slots.length ? "" : `<option value="">No available hours</option>`;
      slots.forEach((s) => { const o = new Option(s.booked ? `${s.time} (Booked)` : s.time, s.time); o.disabled = s.booked; sl.add(o); });
      const firstOpen = slots.find((s) => !s.booked);
      if (firstOpen) sl.value = firstOpen.time;
    };

    const dates = getDoctorDates(doc);
    dt.innerHTML = dates.length ? "" : `<option value="">No available days</option>`;
    dates.forEach((d) => dt.add(new Option(d.label, d.date)));
    const firstDate = dates.find((d) => getSlots(doc, d.date, db).some((s) => !s.booked)) || dates[0];
    if (firstDate) dt.value = firstDate.date;
    fillSlots();

    dt.addEventListener("change", fillSlots);
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); formErr(form);
      const cur = getDB(), p = activeUser("patient");
      if (!p) return formErr(form, "Please register or log in as a patient first.");
      if (!dt.value || !sl.value) return formErr(form, "No open day or time slot selected.");
      cur.appointments.push({
        id: nextId("APT", cur.appointments, 101), patientEmail: p.email, patientName: p.name, doctorEmail: doc.email,
        doctorName: doc.name, specialty: doc.specialty, date: dt.value, slot: sl.value,
        visitType: "Consultation", reason: $("#book-reason").value.trim() || "General Consultation",
        paymentMethod: $('input[name="paymentMethod"]:checked', form)?.value || "Cash", status: "Pending"
      });
      await saveDB(cur); $("#book-reason").value = ""; fillSlots(); location.hash = "booking-confirmed";
    });
  }

  if (page === "P.my-appointments.html") {
    let selId = null; const tb = $(".data-table tbody");
    const render = () => {
      const cur = getDB(), p = activeUser("patient"), mine = p ? cur.appointments.filter((a) => a.patientEmail === p.email) : [];
      const up = mine.filter((a) => a.status === "Pending" || a.status === "Confirmed"), dn = mine.filter((a) => a.status === "Completed");
      setStats(up.length, dn.length, mine.length - up.length - dn.length);
      tb.innerHTML = mine.length ? mine.map((a) => {
        const fs = (a.status === "Pending" || a.status === "Confirmed") ? "upcoming" : a.status === "Completed" ? "completed" : "cancelled";
        const act = fs === "upcoming"
          ? `<a href="#modal-reschedule" class="btn btn-outline btn-sm js-act" data-id="${a.id}" data-act="r">Reschedule</a> <a href="#modal-cancel" class="btn btn-danger-soft btn-sm js-act" data-id="${a.id}">Cancel</a>`
          : fs === "completed" ? `<a href="#modal-review" class="btn btn-primary btn-sm js-act" data-id="${a.id}">Rate Doctor</a>` : "—";
        return `<tr data-status="${fs}"><td><strong>Dr. ${a.doctorName}</strong><div class="table-sub">${specName(a.specialty)}</div></td>
          <td>${a.date}<div class="table-sub">${a.slot}</div></td><td>${a.paymentMethod}</td><td>${badge(a.status)}</td><td class="table-actions">${act}</td></tr>`;
      }).join("") : `<tr><td colspan="5" class="table-empty-cell">No appointments booked yet.</td></tr>`;
    };
    const fillReschedSlots = () => {
      const cur = getDB(), a = cur.appointments.find((x) => x.id === selId), sl = $("#resched-slot"), doc = a && cur.users.find((u) => u.email === a.doctorEmail && u.role === "doctor");
      const slots = (a && doc) ? getSlots(doc, $("#resched-date").value, cur) : [];
      sl.innerHTML = slots.length ? "" : `<option value="">No available slots</option>`;
      slots.forEach((s) => { const o = new Option(s.booked ? `${s.time} (Booked)` : s.time, s.time); o.disabled = s.booked; sl.add(o); });
      const open = slots.find((s) => !s.booked); if (open) sl.value = open.time;
    };
    const fillResched = () => {
      const cur = getDB(), a = cur.appointments.find((x) => x.id === selId), doc = a && cur.users.find((u) => u.email === a.doctorEmail && u.role === "doctor"), rd = $("#resched-date");
      const dates = doc ? getDoctorDates(doc) : [];
      rd.innerHTML = dates.length ? "" : `<option value="">No available days</option>`;
      dates.forEach((d) => rd.add(new Option(d.label, d.date)));
      if (a && dates.some((d) => d.date === a.date)) rd.value = a.date;
      fillReschedSlots();
    };
    render();
    tb?.addEventListener("click", (e) => {
      const b = e.target.closest(".js-act"); if (!b) return;
      selId = b.dataset.id;
      if (b.dataset.act === "r") fillResched();
    });
    $("#resched-date")?.addEventListener("change", fillReschedSlots);
    $("#modal-reschedule form")?.addEventListener("submit", (e) => {
      e.preventDefault(); const cur = getDB(), a = cur.appointments.find((x) => x.id === selId);
      if (a) { a.date = $("#resched-date").value; a.slot = $("#resched-slot").value; a.status = "Pending"; saveDB(cur); render(); }
      location.hash = "modal-reschedule-done";
    });
    $("#modal-cancel form")?.addEventListener("submit", (e) => {
      e.preventDefault(); const cur = getDB(), a = cur.appointments.find((x) => x.id === selId);
      if (a) { a.status = "Cancelled"; saveDB(cur); render(); }
      e.target.reset(); location.hash = "modal-cancel-done";
    });
    $("#modal-review form")?.addEventListener("submit", (e) => {
      e.preventDefault(); const cur = getDB(), a = cur.appointments.find((x) => x.id === selId);
      if (a) {
        cur.reviews.push({
          id: nextId("REV", cur.reviews), doctorEmail: a.doctorEmail, doctorName: a.doctorName, patientEmail: a.patientEmail,
          patientName: a.patientName, rating: Number($('input[name="rating"]:checked', e.target)?.value || 5),
          comment: $("#review-comment").value.trim()
        });
        saveDB(cur);
      }
      e.target.reset(); location.hash = "modal-review-done";
    });
  }
}

function initDoctor(page) {
  updateHeader("doctor");
  const db = getDB(), doc = activeUser("doctor"), appts = doc ? db.appointments.filter((a) => a.doctorEmail === doc.email) : [];

  if (page === "D.doctor-dashboard.html") {
    const up = appts.filter((a) => a.status === "Pending" || a.status === "Confirmed");
    const today = new Date().toISOString().slice(0, 10), tAppts = appts.filter((a) => a.date === today);
    setStats(appts.length, new Set(appts.map((a) => a.patientEmail)).size, up.length,
      (doc?.schedule || []).filter((d) => d.enabled).length, tAppts.length,
      tAppts.filter((a) => a.status === "Completed").length,
      tAppts.filter((a) => a.status === "Pending" || a.status === "Confirmed").length);
    if (up.length) $(".data-table tbody").innerHTML = up.map((a) =>
      `<tr><td>${a.patientName}</td><td>${a.date}</td><td>${a.slot}</td><td>${a.reason || a.visitType}</td><td>${badge(a.status)}</td></tr>`
    ).join("");
  }

  if (page === "D.doctor-profile.html") {
    const fill = (d) => {
      $("#cardName").textContent = `Dr. ${d.name || "Doctor"}`; $("#cardSpecialty").textContent = specName(d.specialty);
      $("#cardEmail").textContent = d.email || "—"; $("#cardPhone").textContent = d.phone || "—";
      $("#cardExp").textContent = d.experience ? `${d.experience} Years` : "—";
      $("#cardSpecialty2").textContent = specName(d.specialty); $("#cardFee").textContent = d.fee || "—";
    };
    if (doc) {
      fill(doc);
      $("#doctorFullName").value = doc.name || ""; $("#doctorEmail").value = doc.email || ""; $("#doctorPhone").value = doc.phone || "";
      $("#doctorSpecialty").value = slug(doc.specialty); $("#doctorExperience").value = doc.experience || "";
      $("#doctorFee").value = doc.fee || ""; $("#doctorBio").value = doc.bio || "";
    }
    $("#doctor-profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault(); const cur = getDB(), oldEmail = doc?.email;
      let t = doc ? cur.users.find((u) => u.email === oldEmail && u.role === "doctor") : null;
      if (!t) { t = { role: "doctor", password: "123", status: "Active", fee: "0", schedule: [] }; cur.users.push(t); }
      Object.assign(t, {
        name: $("#doctorFullName").value.trim(), email: $("#doctorEmail").value.trim().toLowerCase(), phone: $("#doctorPhone").value.trim(),
        specialty: slug($("#doctorSpecialty").value), experience: $("#doctorExperience").value.trim(),
        fee: $("#doctorFee").value.trim() || "0", bio: $("#doctorBio").value.trim()
      });
      if (oldEmail) syncUserRefs(cur, oldEmail, t);
      cur.currentUser = { role: "doctor", email: t.email, name: t.name };
      await saveDB(cur); fill(t); updateHeader("doctor"); location.hash = "profile-saved";
    });
  }

  if (page === "D.manage-availability.html") {
    const rows = $$("#availabilityForm tbody tr");
    if (doc?.schedule?.length) rows.forEach((tr, i) => {
      const it = doc.schedule[i]; if (!it) return;
      $(".availability-toggle", tr).checked = Boolean(it.enabled);
      $$(".availability-time", tr).forEach((inp, k) => (inp.value = [it.start, it.end][k] || ""));
    });
    $("#availabilityForm")?.addEventListener("submit", (e) => {
      e.preventDefault(); const cur = getDB(), t = doc && cur.users.find((u) => u.email === doc.email && u.role === "doctor");
      if (t) {
        t.schedule = rows.map((tr, i) => {
          const ts = $$(".availability-time", tr);
          return { day: DAYS[i], enabled: $(".availability-toggle", tr).checked, start: ts[0].value, end: ts[1].value };
        });
        saveDB(cur);
      }
      location.hash = "availability-saved";
    });
  }

  if (page === "D.doctor-schedule.html" && doc?.schedule?.length) {
    let wd = 0, mins = 0;
    doc.schedule.forEach((it) => {
      const cells = $$(`#scheduleTableBody tr[data-day="${it.day.toLowerCase()}"] td`);
      if (!cells.length) return;
      if (it.enabled && it.start && it.end) {
        wd++;
        const m = (toMin(it.end) || 0) - (toMin(it.start) || 0);
        if (m > 0) mins += m;
        cells[1].textContent = `${it.start} – ${it.end}`;
        cells[2].innerHTML = `<span class="badge badge-success">Available</span>`;
      }
    });
    setStats(wd, Math.round(mins / 60), wd > 0 ? 30 : "—", 7 - wd);
  }

  if (page === "D.appointments.html") {
    setStats(appts.length, appts.filter((a) => a.status === "Confirmed" || a.status === "Completed").length, appts.filter((a) => a.status === "Pending").length);
    if (appts.length) {
      const cnt = appts.reduce((m, a) => ({ ...m, [a.patientEmail]: (m[a.patientEmail] || 0) + 1 }), {});
      $(".data-table tbody").innerHTML = appts.map((a) =>
        `<tr><td>${a.patientName}</td><td>${a.date}</td><td>${a.slot}</td><td>${a.reason || a.visitType}</td><td>${cnt[a.patientEmail]}</td><td>${badge(a.status)}</td></tr>`
      ).join("");
    }
  }

  if (page === "D.patient-profile.html") {
    const emails = [...new Set(appts.map((a) => a.patientEmail))], tb = $(".data-table tbody");
    if (emails.length) {
      tb.innerHTML = emails.map((em) => {
        const p = db.users.find((u) => u.email === em && u.role === "patient");
        return p ? `<tr><td><strong>${p.name}</strong></td><td>${p.phone || "—"}</td><td>${p.email}</td><td>${p.medicalNotes || "—"}</td><td><button type="button" class="btn btn-outline btn-sm js-vp" data-email="${p.email}">View</button></td></tr>` : "";
      }).join("");
      tb.addEventListener("click", (e) => {
        const b = e.target.closest(".js-vp"); if (!b) return;
        const cur = getDB(), p = cur.users.find((u) => u.email === b.dataset.email && u.role === "patient");
        const last = cur.appointments.filter((a) => a.patientEmail === p?.email && (!doc || a.doctorEmail === doc.email)).pop();
        if (!p) return;
        $("#patientName").textContent = p.name; $("#patientPhone").textContent = p.phone || "—";
        $("#patientCondition").textContent = last ? (last.reason || last.visitType) : "—"; $("#patientAllergy").textContent = p.medicalNotes || "None";
        $("#patientDetails").hidden = false;
      });
    }
  }
}

function initAdmin(page) {
  updateHeader("admin");

  if (page === "A.admin-dashboard.html") {
    const db = getDB();
    setStats(db.users.filter((u) => u.role === "doctor").length, db.specialties.length, db.appointments.length, db.users.filter((u) => u.role === "patient").length);
    if (db.appointments.length) $(".data-table tbody").innerHTML = db.appointments.slice(-6).reverse().map((a) =>
      `<tr><td>${a.id}</td><td>${a.patientName}</td><td>Dr. ${a.doctorName}</td><td>${a.date} · ${a.slot}</td><td>${badge(a.status)}</td><td><a href="A.appointments.html" class="btn btn-outline btn-sm">Manage</a></td></tr>`
    ).join("");
  }

  if (page === "A.doctors.html") {
    let selEmail = null; const tb = $(".data-table tbody");
    const render = () => {
      const db = getDB(), docs = db.users.filter((u) => u.role === "doctor"), act = docs.filter((d) => d.status !== "Deactivated").length;
      setStats(docs.length, act, docs.length - act);
      tb.innerHTML = docs.length ? docs.map((d) => `<tr><td><strong>Dr. ${d.name}</strong><div class="table-sub">${d.email}</div></td><td>${specName(d.specialty)}</td>
        <td>${d.fee || 0}</td><td>${badge(d.status || "Active")}</td><td class="table-actions">
        <a href="#modal-view-doctor" class="btn btn-outline btn-sm js-d" data-email="${d.email}">View</a>
        <a href="#modal-edit-doctor" class="btn btn-outline btn-sm js-d" data-email="${d.email}">Update</a>
        <a href="#modal-deactivate-doctor" class="btn ${d.status === "Deactivated" ? "btn-primary" : "btn-danger-soft"} btn-sm js-d" data-email="${d.email}">${d.status === "Deactivated" ? "Activate" : "Deactivate"}</a></td></tr>`
      ).join("") : `<tr><td colspan="5" class="table-empty-cell">No doctor accounts added yet. Click "+ Add Doctor" to register a doctor.</td></tr>`;
    };
    render();
    tb?.addEventListener("click", (e) => {
      const b = e.target.closest(".js-d"); if (!b) return;
      selEmail = b.dataset.email; const d = getDB().users.find((u) => u.email === selEmail && u.role === "doctor"); if (!d) return;
      [ `Dr. ${d.name}`, d.email, d.phone || "—", `${d.dob || "—"} · ${d.gender || "—"}`, specName(d.specialty),
        `${d.experience || 0} Years`, d.licenseId || "—", d.fee || "0", d.bio || "—", d.status || "Active"
      ].forEach((t, i) => ($$("#modal-view-doctor .detail-item p")[i].textContent = t));
      $("#upd-doc-name").value = d.name || ""; $("#upd-doc-email").value = d.email || "";
      $("#upd-doc-phone").value = d.phone || ""; $("#upd-doc-pwd").value = d.password || "";
      $("#upd-doc-dob").value = d.dob || ""; $("#upd-doc-gender").value = d.gender || "";
      $("#upd-doc-spec").value = specName(d.specialty); $("#upd-doc-exp").value = d.experience || "";
      $("#upd-doc-license").value = d.licenseId === "—" ? "" : (d.licenseId || "");
      $("#upd-doc-fee").value = d.fee || ""; $("#upd-doc-status").value = d.status || "Active";
      $("#upd-doc-bio").value = d.bio || "";
      $("#deact-doc-title").textContent = d.status === "Deactivated" ? "Reactivate Doctor Account?" : "Deactivate Doctor Account?";
      $("#modal-deactivate-doctor .btn-danger-solid").textContent = d.status === "Deactivated" ? "Confirm Activate" : "Confirm Deactivate";
    });
    $("#modal-add-doctor form")?.addEventListener("submit", (e) => {
      e.preventDefault(); formErr(e.target); const db = getDB(), email = $("#add-doc-email").value.trim().toLowerCase();
      if (email === (db.admin.username || "admin") || db.users.some((u) => u.email === email)) return formErr(e.target, "Email already registered.");
      db.users.push({
        role: "doctor", name: $("#add-doc-name").value.trim(), email, phone: $("#add-doc-phone").value.trim(),
        password: $("#add-doc-pwd").value, dob: $("#add-doc-dob").value, gender: $("#add-doc-gender").value,
        specialty: slug($("#add-doc-spec").value), experience: $("#add-doc-exp").value.trim() || "0",
        licenseId: $("#add-doc-license").value.trim() || "—", fee: $("#add-doc-fee").value.trim() || "0",
        bio: $("#add-doc-bio").value.trim(), status: "Active", schedule: []
      });
      saveDB(db); e.target.reset(); render(); location.hash = "modal-doctor-saved";
    });
    $("#modal-edit-doctor form")?.addEventListener("submit", (e) => {
      e.preventDefault(); formErr(e.target); const db = getDB(), d = db.users.find((u) => u.email === selEmail && u.role === "doctor");
      if (!d) return;
      const newEmail = $("#upd-doc-email").value.trim().toLowerCase();
      if (newEmail !== selEmail && (newEmail === (db.admin.username || "admin") || db.users.some((u) => u.email === newEmail))) return formErr(e.target, "Email already registered.");
      Object.assign(d, {
        name: $("#upd-doc-name").value.trim(), email: newEmail, phone: $("#upd-doc-phone").value.trim(),
        password: $("#upd-doc-pwd").value, dob: $("#upd-doc-dob").value, gender: $("#upd-doc-gender").value,
        specialty: slug($("#upd-doc-spec").value), experience: $("#upd-doc-exp").value.trim() || "0",
        licenseId: $("#upd-doc-license").value.trim() || "—", fee: $("#upd-doc-fee").value.trim() || "0",
        status: $("#upd-doc-status").value, bio: $("#upd-doc-bio").value.trim()
      });
      syncUserRefs(db, selEmail, d); selEmail = newEmail; saveDB(db); render(); location.hash = "modal-doctor-saved";
    });
    $("#modal-deactivate-doctor .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault(); const db = getDB(), d = db.users.find((u) => u.email === selEmail && u.role === "doctor");
      if (d) { d.status = d.status === "Deactivated" ? "Active" : "Deactivated"; saveDB(db); render(); }
      location.hash = "modal-doctor-deactivated";
    });
  }

  if (page === "A.specialties.html") {
    let selId = null; const tb = $(".data-table tbody");
    const render = () => {
      const db = getDB(), sp = db.specialties, act = sp.filter((s) => s.status !== "Deactivated").length;
      setStats(sp.length, act, sp.length - act);
      tb.innerHTML = sp.length ? sp.map((s) => {
        const cnt = db.users.filter((u) => u.role === "doctor" && slug(u.specialty) === slug(s.name)).length;
        return `<tr><td>${s.code}</td><td><strong>${s.name}</strong></td><td>${s.description}</td><td>${cnt}</td><td>${badge(s.status || "Active")}</td><td class="table-actions">
          <a href="#modal-view-specialty" class="btn btn-outline btn-sm js-s" data-id="${s.id}">View</a>
          <a href="#modal-edit-specialty" class="btn btn-outline btn-sm js-s" data-id="${s.id}">Update</a>
          <a href="#modal-deactivate-specialty" class="btn ${s.status === "Deactivated" ? "btn-primary" : "btn-danger-soft"} btn-sm js-s" data-id="${s.id}">${s.status === "Deactivated" ? "Activate" : "Deactivate"}</a></td></tr>`;
      }).join("") : `<tr><td colspan="6" class="table-empty-cell">No medical specialties added yet. Click "+ Add Specialty" to create one.</td></tr>`;
    };
    render();
    tb?.addEventListener("click", (e) => {
      const b = e.target.closest(".js-s"); if (!b) return;
      selId = b.dataset.id; const db = getDB(), s = db.specialties.find((x) => x.id === selId); if (!s) return;
      const cnt = db.users.filter((u) => u.role === "doctor" && slug(u.specialty) === slug(s.name)).length;
      [s.code, s.name, s.description, cnt, s.status || "Active"].forEach((t, i) => ($$("#modal-view-specialty .detail-item p")[i].textContent = t));
      $("#upd-spec-name").value = s.name; $("#upd-spec-desc").value = s.description;
      $("#deact-spec-title").textContent = s.status === "Deactivated" ? "Activate Specialty?" : "Deactivate Specialty?";
      $("#modal-deactivate-specialty .btn-danger-solid").textContent = s.status === "Deactivated" ? "Confirm Activate" : "Confirm Deactivate";
    });
    $("#modal-add-specialty form")?.addEventListener("submit", (e) => {
      e.preventDefault(); formErr(e.target); const db = getDB(), name = $("#spec-name").value.trim();
      if (db.specialties.some((s) => slug(s.name) === slug(name))) return formErr(e.target, "Specialty already exists.");
      db.specialties.push({ id: nextId("SP", db.specialties), code: $("#spec-code").value.trim().toUpperCase(), name, description: $("#spec-desc").value.trim(), status: "Active" });
      saveDB(db); e.target.reset(); render(); location.hash = "modal-specialty-saved";
    });
    $("#modal-edit-specialty form")?.addEventListener("submit", (e) => {
      e.preventDefault(); const db = getDB(), s = db.specialties.find((x) => x.id === selId);
      if (s) { s.name = $("#upd-spec-name").value.trim(); s.description = $("#upd-spec-desc").value.trim(); saveDB(db); render(); }
      location.hash = "modal-specialty-saved";
    });
    $("#modal-deactivate-specialty .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault(); const db = getDB(), s = db.specialties.find((x) => x.id === selId);
      if (s) { s.status = s.status === "Deactivated" ? "Active" : "Deactivated"; saveDB(db); render(); }
      location.hash = "modal-specialty-deactivated";
    });
  }

  if (page === "A.appointments.html") {
    let selId = null; const tb = $(".data-table tbody");
    const render = () => {
      const list = getDB().appointments;
      setStats(list.length, list.filter((a) => a.status === "Pending").length,
        list.filter((a) => a.status === "Confirmed" || a.status === "Completed").length,
        list.filter((a) => a.status === "Rejected" || a.status === "Cancelled").length);
      tb.innerHTML = list.length ? list.map((a) => {
        const fs = a.status === "Confirmed" ? "upcoming" : a.status === "Completed" ? "completed" : (a.status === "Rejected" || a.status === "Cancelled") ? "cancelled" : "pending";
        return `<tr data-status="${fs}"><td>${a.id}</td><td>${a.patientName}</td><td>Dr. ${a.doctorName}<div class="table-sub">${specName(a.specialty)}</div></td>
          <td>${a.date}<div class="table-sub">${a.slot}</div></td><td>${a.paymentMethod}</td><td>${badge(a.status)}</td><td class="table-actions">
          <a href="#modal-view-appt" class="btn btn-outline btn-sm js-a" data-id="${a.id}">View</a>
          <a href="#modal-confirm-appt" class="btn btn-primary btn-sm js-a" data-id="${a.id}">Confirm</a>
          <a href="#modal-reject-appt" class="btn btn-danger-soft btn-sm js-a" data-id="${a.id}">Reject</a>
          <a href="#modal-status-appt" class="btn btn-outline btn-sm js-a" data-id="${a.id}">Status</a></td></tr>`;
      }).join("") : `<tr><td colspan="7" class="table-empty-cell">No appointment records found.</td></tr>`;
    };
    render();
    tb?.addEventListener("click", (e) => {
      const b = e.target.closest(".js-a"); if (!b) return;
      selId = b.dataset.id; const a = getDB().appointments.find((x) => x.id === selId); if (!a) return;
      [a.id, a.patientName, `Dr. ${a.doctorName} (${specName(a.specialty)})`, `${a.date} · ${a.slot}`, a.reason || a.visitType, a.paymentMethod, a.status]
        .forEach((t, i) => ($$("#modal-view-appt .detail-item p")[i].textContent = t));
      $("#appt-new-status").value = a.status;
    });
    $("#modal-confirm-appt .btn-primary")?.addEventListener("click", (e) => {
      e.preventDefault(); const db = getDB(), a = db.appointments.find((x) => x.id === selId);
      if (a) { a.status = "Confirmed"; saveDB(db); render(); }
      location.hash = "modal-appt-updated";
    });
    $("#modal-reject-appt form")?.addEventListener("submit", (e) => {
      e.preventDefault(); const db = getDB(), a = db.appointments.find((x) => x.id === selId);
      if (a) { a.status = "Rejected"; saveDB(db); render(); }
      e.target.reset(); location.hash = "modal-appt-updated";
    });
    $("#modal-status-appt form")?.addEventListener("submit", (e) => {
      e.preventDefault(); const db = getDB(), a = db.appointments.find((x) => x.id === selId);
      if (a) { a.status = $("#appt-new-status").value; saveDB(db); render(); }
      location.hash = "modal-appt-updated";
    });
  }

  if (page === "A.patients.html") {
    let selEmail = null; const tb = $(".data-table tbody");
    const render = () => {
      const db = getDB(), pats = db.users.filter((u) => u.role === "patient"), act = pats.filter((p) => p.status !== "Deactivated").length;
      setStats(pats.length, act, pats.length - act);
      tb.innerHTML = pats.length ? pats.map((p) => `<tr><td><strong>${p.name}</strong><div class="table-sub">${p.email}</div></td>
        <td>${p.bloodType || "—"}<div class="table-sub">${p.medicalNotes || "No notes"}</div></td>
        <td>${db.appointments.filter((a) => a.patientEmail === p.email).length}</td><td>${badge(p.status || "Active")}</td><td class="table-actions">
        <a href="#modal-view-patient" class="btn btn-outline btn-sm js-p" data-email="${p.email}">View</a>
        <a href="#modal-edit-patient" class="btn btn-outline btn-sm js-p" data-email="${p.email}">Update</a>
        <a href="#modal-deactivate-patient" class="btn ${p.status === "Deactivated" ? "btn-primary" : "btn-danger-soft"} btn-sm js-p" data-email="${p.email}">${p.status === "Deactivated" ? "Activate" : "Deactivate"}</a></td></tr>`
      ).join("") : `<tr><td colspan="5" class="table-empty-cell">No patient records registered yet.</td></tr>`;
    };
    render();
    tb?.addEventListener("click", (e) => {
      const b = e.target.closest(".js-p"); if (!b) return;
      selEmail = b.dataset.email; const p = getDB().users.find((u) => u.email === selEmail && u.role === "patient"); if (!p) return;
      [p.name, p.email, p.phone || "—", p.gender || "—", p.dob || "—", p.age ? `${p.age} years` : "—", p.bloodType || "—", p.medicalNotes || "None", p.status || "Active"]
        .forEach((t, i) => ($$("#modal-view-patient .detail-item p")[i].textContent = t));
      $("#upd-pat-name").value = p.name || ""; $("#upd-pat-email").value = p.email || "";
      $("#upd-pat-phone").value = p.phone || ""; $("#upd-pat-pwd").value = p.password || "";
      $("#upd-pat-dob").value = p.dob || ""; $("#upd-pat-age").value = p.age || calcAge(p.dob);
      $("#upd-pat-gender").value = p.gender || ""; $("#upd-pat-blood").value = p.bloodType || "";
      $("#upd-pat-status").value = p.status || "Active"; $("#upd-pat-notes").value = p.medicalNotes || "";
      $("#deact-pat-title").textContent = p.status === "Deactivated" ? "Activate Patient Account?" : "Deactivate Patient Account?";
      $("#modal-deactivate-patient .btn-danger-solid").textContent = p.status === "Deactivated" ? "Confirm Activate" : "Confirm Deactivate";
    });
    $("#upd-pat-dob")?.addEventListener("change", () => { if (!$("#upd-pat-age").value) $("#upd-pat-age").value = calcAge($("#upd-pat-dob").value); });
    $("#modal-edit-patient form")?.addEventListener("submit", (e) => {
      e.preventDefault(); formErr(e.target); const db = getDB(), p = db.users.find((u) => u.email === selEmail && u.role === "patient");
      if (!p) return;
      const newEmail = $("#upd-pat-email").value.trim().toLowerCase();
      if (newEmail !== selEmail && (newEmail === (db.admin.username || "admin") || db.users.some((u) => u.email === newEmail))) return formErr(e.target, "Email already registered.");
      Object.assign(p, {
        name: $("#upd-pat-name").value.trim(), email: newEmail, phone: $("#upd-pat-phone").value.trim(),
        password: $("#upd-pat-pwd").value, dob: $("#upd-pat-dob").value, age: $("#upd-pat-age").value.trim(),
        gender: $("#upd-pat-gender").value, bloodType: $("#upd-pat-blood").value,
        status: $("#upd-pat-status").value, medicalNotes: $("#upd-pat-notes").value.trim()
      });
      syncUserRefs(db, selEmail, p); selEmail = newEmail; saveDB(db); render(); location.hash = "modal-patient-saved";
    });
    $("#modal-deactivate-patient .btn-danger-solid")?.addEventListener("click", (e) => {
      e.preventDefault(); const db = getDB(), p = db.users.find((u) => u.email === selEmail && u.role === "patient");
      if (p) { p.status = p.status === "Deactivated" ? "Active" : "Deactivated"; saveDB(db); render(); }
      location.hash = "modal-patient-deactivated";
    });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  try { localStorage.removeItem("medinova_db"); } catch {}
  await loadDB();
  const page = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
  syncSpecs();
  initAuth();
  if ((page === "index.html" || page === "") && getDB().reviews.length) {
    $("#reviews .container").innerHTML = `<div class="panel-header"><div><h2>Patient Reviews</h2></div></div><div class="reviews-stack">` +
      getDB().reviews.slice(-6).reverse().map((r) => `<article class="review-item"><div class="review-item-top"><strong>${r.patientName} · Dr. ${r.doctorName}</strong><span class="review-stars">${"&#9733;".repeat(r.rating)}${"&#9734;".repeat(5 - r.rating)}</span></div><p>${r.comment}</p></article>`).join("") + `</div>`;
  }
  else if (page.startsWith("P.")) initPatient(page);
  else if (page.startsWith("D.")) initDoctor(page);
  else if (page.startsWith("A.")) initAdmin(page);
});
