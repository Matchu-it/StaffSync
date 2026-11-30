(() => {
  "use strict";

  const interviewList = document.getElementById("interviewList");

  function formatWhen(mysqlDate) {
    // "2026-12-01 14:30:00" -> "Dec 1, 2:30 PM"
    const d = new Date(mysqlDate.replace(" ", "T"));
    return d.toLocaleString("en-PH", {
      month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
    });
  }

  function showInterviews(list) {
    interviewList.textContent = "";
    if (!list.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = "No upcoming interviews.";
      interviewList.appendChild(p);
      return;
    }
    list.forEach((item) => {
      const row = document.createElement("div");
      row.className = "interview-item";

      const name = document.createElement("strong");
      name.textContent = item.applicant;

      const job = document.createElement("span");
      job.textContent = item.vacancy || "No vacancy linked";

      const when = document.createElement("span");
      when.textContent = formatWhen(item.scheduled_at) + (item.location ? " · " + item.location : "");

      row.append(name, job, when);
      interviewList.appendChild(row);
    });
  }

  async function loadDashboard() {
    try {
      const res = await fetch("stats.php");
      if (res.status === 401) {
        window.location.href = "index.html"; // not logged in
        return;
      }
      document.body.style.visibility = "visible"; // logged in: show the page
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      document.querySelectorAll("[data-stat]").forEach((el) => {
        const value = data.counts[el.dataset.stat];
        el.textContent = value ?? "0";
      });
      showInterviews(data.interviews);
    } catch {
      document.body.style.visibility = "visible";
      interviewList.textContent = "Can't load dashboard data. Is MySQL running?";
    }
  }

  loadDashboard();

  // Coming back with the Back button after logging out: check again
  window.addEventListener("pageshow", (e) => { if (e.persisted) loadDashboard(); });
})();
