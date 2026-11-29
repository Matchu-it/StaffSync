const STORAGE_KEY = "staffsync_applicants";

const bodyEl = document.getElementById("applicantBody");
const emptyEl = document.getElementById("emptyState");
const countEl = document.getElementById("applicantCount");
const searchEl = document.getElementById("searchInput");
const filterEl = document.getElementById("statusFilter");

function loadApplicants() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
        return [];
    }
}

function addApplicant(applicant) {
    const list = loadApplicants();
    list.push({
        status: "Pending",
        dateRegistered: new Date().toLocaleDateString(),
        ...applicant
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    render();
}

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
}

function render() {
    const all = loadApplicants();
    const q = searchEl.value.trim().toLowerCase();
    const status = filterEl.value;

    const filtered = all.filter(a => {
        const text = `${a.fullName} ${a.email} ${a.position}`.toLowerCase();
        return text.includes(q) && (status === "all" || a.status === status);
    });

    bodyEl.innerHTML = filtered.map((a, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${escapeHTML(a.fullName)}</td>
            <td>${escapeHTML(a.email)}</td>
            <td>${escapeHTML(a.phone)}</td>
            <td>${escapeHTML(a.position)}</td>
            <td>${escapeHTML(a.dateRegistered)}</td>
            <td><span class="status ${escapeHTML(a.status)}">${escapeHTML(a.status)}</span></td>
        </tr>
    `).join("");

    emptyEl.style.display = filtered.length ? "none" : "block";
    countEl.textContent = `${all.length} applicant${all.length === 1 ? "" : "s"}`;
}

searchEl.addEventListener("input", render);
filterEl.addEventListener("change", render);
window.addApplicant = addApplicant; // call from your registration page/script

render();
