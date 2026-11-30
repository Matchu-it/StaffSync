const API_URL = "get_applicants.php";

const bodyEl = document.getElementById("applicantBody");
const emptyEl = document.getElementById("emptyState");
const countEl = document.getElementById("applicantCount");
const searchEl = document.getElementById("searchInput");
const filterEl = document.getElementById("statusFilter");

let allApplicants = [];

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
}

function render() {
    const q = searchEl.value.trim().toLowerCase();
    const status = filterEl.value;

    const filtered = allApplicants.filter(a => {
        const text = `${a.full_name} ${a.email} ${a.position}`.toLowerCase();
        return text.includes(q) && (status === "all" || a.status === status);
    });

    bodyEl.innerHTML = filtered.map(a => `
        <tr>
            <td>${escapeHTML(a.full_name)}</td>
            <td>${escapeHTML(a.email)}</td>
            <td>${escapeHTML(a.phone)}</td>
            <td>${escapeHTML(a.position)}</td>
            <td>${escapeHTML(a.date_registered)}</td>
            <td><span class="status ${escapeHTML(a.status)}">${escapeHTML(a.status)}</span></td>
        </tr>
    `).join("");

    emptyEl.style.display = filtered.length ? "none" : "block";
    countEl.textContent = `${allApplicants.length} applicant${allApplicants.length === 1 ? "" : "s"}`;
}

async function loadApplicants() {
    try {
        const res = await fetch(API_URL);
        const data = await res.json();
        allApplicants = Array.isArray(data) ? data : [];
    } catch (e) {
        allApplicants = [];
    }
    render();
}

searchEl.addEventListener("input", render);
filterEl.addEventListener("change", render);

loadApplicants();