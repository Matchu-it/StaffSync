document.addEventListener("DOMContentLoaded", async () => {
    const tbody = document.getElementById("deployedTableBody");
    const countEl = document.getElementById("deployedCount");

    try {
        const res = await fetch("get_deployed.php");
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        const result = await res.json();
        const list = Array.isArray(result.data) ? result.data : [];
        countEl.textContent = result.count ?? list.length;

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4">No deployed applicants found.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map((app) => `
            <tr>
                <td>${escapeHtml(app.id)}</td>
                <td><strong>${escapeHtml(app.full_name)}</strong></td>
                <td>${escapeHtml(app.email)}</td>
                <td><span class="status-pill">${escapeHtml(app.status)}</span></td>
                <td>${escapeHtml(app.created_at ?? "")}</td>
            </tr>
        `).join("");
    } catch (err) {
        countEl.textContent = "–";
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-4">Error loading deployed applicants.</td></tr>`;
    }
});

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}