const USER_API_URL = "user_data.php"; // adjust if your applicant data endpoint is in another path
const LOGIN_PAGE_URL = "../Login/index.html"; // or "../Login/index.php" if you use index.php

document.addEventListener("DOMContentLoaded", () => {
    const menuCheckbox = document.getElementById("check");
    const sectionLinks = document.querySelectorAll(".sidebar ul li a[data-section]");
    const sections = document.querySelectorAll(".user-section");
    const interviewList = document.getElementById("interviewList");

    sectionLinks.forEach((link) => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const targetId = `section-${link.dataset.section}`;

            sectionLinks.forEach((item) => item.classList.remove("active"));
            link.classList.add("active");

            sections.forEach((sec) => {
                sec.classList.toggle("active", sec.id === targetId);
            });

            if (menuCheckbox) {
                menuCheckbox.checked = false;
            }
        });
    });

    loadUserDashboard();
});

function setStat(name, value) {
    const el = document.querySelector(`[data-stat="${name}"]`);
    if (el) {
        el.textContent = value ?? "0";
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function renderInterviews(interviews) {
    const container = document.getElementById("interviewList");
    if (!container) return;

    if (!Array.isArray(interviews) || interviews.length === 0) {
        container.innerHTML = `<p class="empty">No upcoming interviews scheduled.</p>`;
        return;
    }

    container.innerHTML = interviews
        .map(
            (item) => `
            <div class="interview-item">
                <strong>${escapeHtml(item.position || item.title || "Interview")}</strong>
                <span>${escapeHtml(item.schedule || item.date || "")}</span>
            </div>
        `
        )
        .join("");
}

function renderProfile(user) {
    const profileSection = document.getElementById("section-profile");
    if (!profileSection || !user) return;

    const detailbox = profileSection.querySelector(".detailbox");
    if (!detailbox) return;

    detailbox.innerHTML = `
        <h2>My Profile</h2>
        <div class="profile-row">
            <strong>Username</strong>
            <span>${escapeHtml(user.username || "—")}</span>
        </div>
        <div class="profile-row">
            <strong>Email</strong>
            <span>${escapeHtml(user.email || "—")}</span>
        </div>
        <div class="profile-row">
            <strong>Contact</strong>
            <span>${escapeHtml(user.contact || "—")}</span>
        </div>
        <div class="profile-row">
            <strong>Account Role</strong>
            <span>${escapeHtml(user.role || "user")}</span>
        </div>
    `;
}

async function loadUserDashboard() {
    try {
        const res = await fetch(USER_API_URL, {
            method: "GET",
            credentials: "same-origin",
        });

        if (res.status === 401 || res.status === 403) {
            window.location.href = LOGIN_PAGE_URL;
            return;
        }

        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.error || "Failed to load user dashboard.");
        }

        const stats = data.stats || {};
        setStat("applications", stats.applications ?? 0);
        setStat("pending", stats.pending ?? 0);
        setStat("interviews", stats.interviews ?? 0);
        setStat("vacancies", stats.vacancies ?? 0);
        setStat("status", stats.status || "Active");
        setStat("role", data.user?.role || "user");

        renderProfile(data.user);
        renderInterviews(data.interviews);
    } catch (err) {
        console.error("User dashboard error:", err);
        if (interviewList) {
            interviewList.innerHTML = `<p class="empty">Unable to load dashboard data.</p>`;
        }
    }
}