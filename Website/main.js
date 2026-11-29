// MediNova — Simple Login Redirect
const loginForm = document.getElementById("login-form");

if (loginForm) {
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const email = document.getElementById("login-email").value.trim().toLowerCase();
    if (email === "admin@medinova.com") {
      window.location.href = "A.admin-dashboard.html";
      return;
    }

    const role = loginForm.querySelector('input[name="role"]:checked').value;
    window.location.href = role === "doctor" ? "D.doctor-dashboard.html" : "P.patient-dashboard.html";
  });
}
