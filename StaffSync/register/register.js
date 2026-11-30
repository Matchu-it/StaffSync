(() => {
    "use strict";

    const API_URL = "manage_users.php";
    const tbody = document.getElementById("usersTableBody");
    const alertBox = document.getElementById("alertBox");
    const modalEl = document.getElementById("accountModal");
    const form = document.getElementById("accountForm");
    const openCreateBtn = document.getElementById("openCreateBtn");

    const modalTitle = document.getElementById("accountModalTitle");
    const accountIdInput = document.getElementById("accountId");
    const usernameInput = document.getElementById("accountUsername");
    const emailInput = document.getElementById("accountEmail");
    const contactInput = document.getElementById("accountContact");
    const passwordInput = document.getElementById("accountPassword");
    const passwordHint = document.getElementById("passwordHint");

    const modal = modalEl && window.bootstrap ? new window.bootstrap.Modal(modalEl) : null;

    function showAlert(message, type = "success") {
        if (!alertBox) return;
        alertBox.className = `alert alert-${type}`;
        alertBox.textContent = message;
        alertBox.classList.remove("d-none");
    }

    function clearAlert() {
        if (!alertBox) return;
        alertBox.textContent = "";
        alertBox.classList.add("d-none");
    }

    function escapeText(value) {
        const span = document.createElement("span");
        span.textContent = value ?? "";
        return span.innerHTML;
    }

    async function loadAccounts() {
        if (!tbody) return;
        try {
            const res = await fetch(`${API_URL}?action=list`, {
                credentials: "same-origin"
            });
            const data = await res.json();

            if (!res.ok || !data.success) {
                tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">${escapeText(data.error || "Unable to load accounts.")}</td></tr>`;
                return;
            }

            if (!Array.isArray(data.users) || data.users.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4">No accounts found.</td></tr>`;
                return;
            }

            tbody.innerHTML = data.users.map((u) => `
                <tr>
                    <td>${escapeText(u.id)}</td>
                    <td>${escapeText(u.username)}</td>
                    <td>${escapeText(u.email)}</td>
                    <td>${escapeText(u.contact || "—")}</td>
                    <td>${escapeText(u.created_at)}</td>
                    <td class="text-end">
                        <div class="row-actions">
                            <button type="button" class="btn-row-action edit-account-btn"
                                data-id="${escapeText(u.id)}"
                                data-username="${escapeText(u.username)}"
                                data-email="${escapeText(u.email)}"
                                data-contact="${escapeText(u.contact || "")}">Edit</button>
                            <button type="button" class="btn-row-action btn-row-delete delete-account-btn"
                                data-id="${escapeText(u.id)}"
                                data-username="${escapeText(u.username)}">Delete</button>
                        </div>
                    </td>
                </tr>
            `).join("");
        } catch {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">Error connecting to server.</td></tr>`;
        }
    }

    function openCreateModal() {
        clearAlert();
        modalTitle.textContent = "Create Account";
        accountIdInput.value = "";
        usernameInput.value = "";
        emailInput.value = "";
        contactInput.value = "";
        passwordInput.value = "";
        passwordInput.required = true;
        passwordHint.textContent = "Required when creating a new account.";
        modal?.show();
    }

    function openEditModal(btn) {
        clearAlert();
        modalTitle.textContent = "Edit Account";
        accountIdInput.value = btn.dataset.id || "";
        usernameInput.value = btn.dataset.username || "";
        emailInput.value = btn.dataset.email || "";
        contactInput.value = btn.dataset.contact || "";
        passwordInput.value = "";
        passwordInput.required = false;
        passwordHint.textContent = "Leave blank to keep the existing password.";
        modal?.show();
    }

    async function deleteAccount(id, username) {
        clearAlert();
        if (!confirm(`Are you sure you want to delete "${username}"?`)) return;

        try {
            const res = await fetch(`${API_URL}?action=delete`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ id: Number(id) })
            });
            const data = await res.json();

            if (!res.ok || !data.success) {
                showAlert(data.error || "Failed to delete account.", "danger");
                return;
            }

            showAlert(data.message || "Account deleted.", "success");
            await loadAccounts();
        } catch {
            showAlert("Error connecting to server.", "danger");
        }
    }

    openCreateBtn?.addEventListener("click", openCreateModal);

    tbody?.addEventListener("click", async (e) => {
        const editBtn = e.target.closest(".edit-account-btn");
        if (editBtn) {
            openEditModal(editBtn);
            return;
        }

        const deleteBtn = e.target.closest(".delete-account-btn");
        if (deleteBtn) {
            await deleteAccount(deleteBtn.dataset.id, deleteBtn.dataset.username);
        }
    });

    form?.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAlert();

        const id = accountIdInput.value.trim();
        const payload = {
            id: id ? Number(id) : undefined,
            username: usernameInput.value.trim(),
            email: emailInput.value.trim(),
            contact: contactInput.value.trim(),
            password: passwordInput.value
        };

        try {
            const res = await fetch(`${API_URL}?action=${id ? "update" : "create"}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (!res.ok || !data.success) {
                modal?.hide();
                showAlert(data.error || "Failed to save account.", "danger");
                return;
            }

            modal?.hide();
            showAlert(data.message || "Account saved.", "success");
            await loadAccounts();
        } catch {
            modal?.hide();
            showAlert("Error connecting to server.", "danger");
        }
    });

    document.addEventListener("DOMContentLoaded", loadAccounts);
})();