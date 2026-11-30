(() => {
  "use strict";
  console.log("StaffSync login script: database version loaded");

  document.querySelectorAll(".nav").forEach((nav) => {
    nav.addEventListener("click", (e) => {
      const link = e.target.closest(".nav-link");
      if (!link) return;
      e.preventDefault();
      nav.querySelectorAll(".nav-link").forEach((l) => l.classList.remove("is-active"));
      link.classList.add("is-active");
    });
  });

  document.querySelectorAll(".field").forEach((field) => {
    const input = field.querySelector("input");
    const clearBtn = field.querySelector(".clear-btn");
    const toggleBtn = field.querySelector(".toggle-pass");

    const sync = () => field.classList.toggle("has-value", input.value.length > 0);
    input.addEventListener("input", () => {
      sync();
      clearError(input);
    });
    sync();

    clearBtn?.addEventListener("click", () => {
      input.value = "";
      sync();
      clearError(input);
      input.focus();
    });

    toggleBtn?.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      toggleBtn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      toggleBtn.querySelector("i").className = show
        ? "fa-regular fa-eye-slash"
        : "fa-regular fa-eye";
    });
  });

  function setError(input, message) {
    const err = document.querySelector(`.error[data-for="${input.id}"]`);
    if (err) err.textContent = message;
    input.closest(".field").classList.add("has-error");
  }

  function clearError(input) {
    const err = document.querySelector(`.error[data-for="${input.id}"]`);
    if (err) err.textContent = "";
    input.closest(".field").classList.remove("has-error");
  }

  function setMessage(el, text, ok) {
    el.textContent = text;
    el.classList.toggle("ok", !!ok);
    el.classList.toggle("bad", !ok);
  }

  const loginForm = document.getElementById("loginForm");
  const loginMsg = document.getElementById("loginMsg");

  // CHANGED: now async and asks login.php (which checks the database)
  // instead of the fake setTimeout that always said "Welcome back".
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = document.getElementById("loginUser");
    const pass = document.getElementById("loginPass");
    let valid = true;

    [user, pass].forEach(clearError);
    loginMsg.textContent = "";

    if (!user.value.trim()) {
      setError(user, "Enter your email or username.");
      valid = false;
    }
    if (!pass.value) {
      setError(pass, "Enter your password.");
      valid = false;
    }
    if (!valid) return;

    setMessage(loginMsg, "Logging in…", true);

    try {
      const res = await fetch("login.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: user.value.trim(), password: pass.value })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        // Wrong credentials: red outline on both fields + "Wrong password/email"
        setError(user, "");
        setError(pass, "");
        setMessage(loginMsg, data.error, false);
        return;
      }

      // Only reached when the database confirmed the credentials
      setMessage(loginMsg, "Welcome back to StaffSync!", true);
      // Go to the admin dashboard after a short pause so the message is seen
      setTimeout(() => { window.location.href = "../admin/adminDash.html"; }, 600);
    } catch {
      setMessage(loginMsg, "Can't reach the server. Try again.", false);
    }
  });

  document.querySelector(".forgot").addEventListener("click", (e) => {
    e.preventDefault();
    setMessage(loginMsg, "Password reset isn’t connected yet.", false);
  });
})();
