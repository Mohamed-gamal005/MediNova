/* MediNova — Minimal Shared JS (Auth, Doctor Profile & Availability Sync) */
(function () {
  /* 1. Login Role & Single Admin Account Redirect */
  var loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var emailInput = document.getElementById("login-email");
      var email = emailInput ? emailInput.value.trim().toLowerCase() : "";
      if (email === "admin@medinova.com") {
        window.location.href = "admin-dashboard.html";
        return;
      }
      var selected = loginForm.querySelector('input[name="role"]:checked');
      var role = selected ? selected.value : "patient";
      window.location.href = role === "doctor" ? "doctor-dashboard.html" : "patient-dashboard.html";
    });
  }

  /* 2. Registration Password Confirmation */
  var registerForm = document.getElementById("register-form");
  if (registerForm) {
    var pwd = document.getElementById("reg-password");
    var confirmPwd = document.getElementById("reg-confirm");
    [pwd, confirmPwd].forEach(function (el) {
      if (el) el.addEventListener("input", function () { confirmPwd.setCustomValidity(""); });
    });
    registerForm.addEventListener("submit", function (e) {
      if (pwd && confirmPwd && pwd.value !== confirmPwd.value) {
        e.preventDefault();
        confirmPwd.setCustomValidity("Passwords do not match.");
        confirmPwd.reportValidity();
        return;
      }
      e.preventDefault();
      registerForm.reset();
      window.location.hash = "register-success";
    });
  }

  /* 3. Doctor Profile Sync across Doctor Portal */
  var savedDoc = null;
  try { savedDoc = JSON.parse(localStorage.getItem("medinova-doctor-profile")); } catch (err) {}
  if (savedDoc && savedDoc.name) {
    document.querySelectorAll("[data-doc-name]").forEach(function (el) {
      el.textContent = savedDoc.name;
    });
  }

  var docProfileForm = document.getElementById("doctor-profile-form");
  if (docProfileForm) {
    var fName = document.getElementById("doctorFullName");
    var fEmail = document.getElementById("doctorEmail");
    var fPhone = document.getElementById("doctorPhone");
    var fSpec = document.getElementById("doctorSpecialty");
    var fExp = document.getElementById("doctorExperience");
    var fBio = document.getElementById("doctorBio");

    var renderDocCard = function (data) {
      if (!data) return;
      document.getElementById("cardName").textContent = data.name || "Doctor Account";
      document.getElementById("cardSpecialty").textContent = data.specialtyLabel ? data.specialtyLabel + " Specialist" : "Medical Specialist";
      document.getElementById("cardEmail").textContent = data.email || "—";
      document.getElementById("cardPhone").textContent = data.phone || "—";
      document.getElementById("cardExp").textContent = data.exp ? data.exp + " Years" : "—";
      document.getElementById("cardSpecialty2").textContent = data.specialtyLabel || "—";
      document.querySelectorAll("[data-doc-name]").forEach(function (el) {
        el.textContent = data.name || "Doctor";
      });
    };

    if (savedDoc) {
      fName.value = savedDoc.name || "";
      fEmail.value = savedDoc.email || "";
      fPhone.value = savedDoc.phone || "";
      fSpec.value = savedDoc.specialty || "";
      fExp.value = savedDoc.exp || "";
      fBio.value = savedDoc.bio || "";
      renderDocCard(savedDoc);
    }

    docProfileForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var specLabel = fSpec.value ? fSpec.options[fSpec.selectedIndex].text : "";
      var updated = {
        name: fName.value.trim(),
        email: fEmail.value.trim(),
        phone: fPhone.value.trim(),
        specialty: fSpec.value,
        specialtyLabel: specLabel,
        exp: fExp.value.trim(),
        bio: fBio.value.trim()
      };
      localStorage.setItem("medinova-doctor-profile", JSON.stringify(updated));
      renderDocCard(updated);
      window.location.hash = "profile-saved";
    });
  }

  /* 4. Doctor Availability & Weekly Schedule Sync */
  var savedAvail = null;
  try { savedAvail = JSON.parse(localStorage.getItem("medinova-availability")); } catch (err) {}

  var availForm = document.getElementById("availabilityForm");
  if (availForm) {
    var syncRowInputs = function (box) {
      var times = box.closest("tr").querySelectorAll('input[type="time"]');
      times.forEach(function (inp) {
        inp.disabled = !box.checked;
        inp.required = box.checked;
      });
    };

    var rows = availForm.querySelectorAll("tbody tr");
    if (savedAvail && savedAvail.length === rows.length) {
      rows.forEach(function (row, i) {
        var inputs = row.querySelectorAll("input");
        inputs.forEach(function (inp, j) {
          if (inp.type === "checkbox") inp.checked = Boolean(savedAvail[i][j]);
          else inp.value = savedAvail[i][j] || "";
        });
      });
    }

    availForm.querySelectorAll(".availability-toggle").forEach(function (box) {
      syncRowInputs(box);
      box.addEventListener("change", function () { syncRowInputs(box); });
    });

    availForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = Array.from(rows).map(function (r) {
        return Array.from(r.querySelectorAll("input")).map(function (inp) {
          return inp.type === "checkbox" ? inp.checked : inp.value;
        });
      });
      localStorage.setItem("medinova-availability", JSON.stringify(data));
      window.location.hash = "availability-saved";
    });
  }

  var currentDateEl = document.getElementById("currentDate");
  if (currentDateEl) {
    var today = new Date();
    currentDateEl.textContent = today.toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
    var dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    var todayRow = document.querySelector('tr[data-day="' + dayNames[today.getDay()] + '"]');
    if (todayRow) todayRow.classList.add("today-row");
  }

  if (savedAvail) {
    var workingCount = savedAvail.filter(function (d) { return d[0]; }).length;
    var dashDays = document.getElementById("dashWorkingDays");
    if (dashDays) dashDays.textContent = String(workingCount);

    var schedTable = document.getElementById("scheduleTableBody");
    if (schedTable) {
      var totalHours = 0;
      schedTable.querySelectorAll("tr").forEach(function (row, i) {
        var entry = savedAvail[i];
        if (!entry) return;
        var on = entry[0], st = entry[1], en = entry[2], bs = entry[3], be = entry[4];
        row.cells[1].textContent = on && st && en ? st + " - " + en : "—";
        row.cells[2].textContent = on && bs && be ? bs + " - " + be : "—";
        row.cells[3].innerHTML = on
          ? '<span class="badge badge-teal">Working</span>'
          : '<span class="badge badge-muted">Day Off</span>';
        if (on && st && en) {
          var sParts = st.split(":"), eParts = en.split(":");
          var diff = (parseInt(eParts[0], 10) + parseInt(eParts[1], 10) / 60) - (parseInt(sParts[0], 10) + parseInt(sParts[1], 10) / 60);
          if (diff > 0) totalHours += diff;
        }
      });
      document.getElementById("schedWorkingDays").textContent = String(workingCount);
      document.getElementById("schedDaysOff").textContent = String(7 - workingCount);
      document.getElementById("schedHours").textContent = String(Math.round(totalHours * 10) / 10);
    }
  }
})();
