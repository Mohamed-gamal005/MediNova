/* MediNova — Minimal JS (Auth Redirect & Registration Confirmation) */
(function () {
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
})();
