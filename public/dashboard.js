/* ═══════════════════════════════════════════════════════════
   INFOCY — Professional IT Dashboard — Client JS
   ═══════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', async () => {
    // ─── DOM refs ────────────────────────────────────────────
    const navGreeting = document.getElementById('navGreeting');
    const navAvatar = document.getElementById('navAvatar');
    const logoutBtn = document.getElementById('logoutBtn');

    // Tabs
    const tabs = document.querySelectorAll('.tab');
    const contactsSection = document.getElementById('contactsSection');
    const filesSection = document.getElementById('filesSection');
    const contactCount = document.getElementById('contactCount');
    const fileCount = document.getElementById('fileCount');

    // Contacts
    const contactsGrid = document.getElementById('contactsGrid');
    const contactsEmpty = document.getElementById('contactsEmpty');
    const contactLimit = document.getElementById('contactLimit');
    const addContactBtn = document.getElementById('addContactBtn');
    const contactModal = document.getElementById('contactModal');
    const contactModalClose = document.getElementById('contactModalClose');
    const contactForm = document.getElementById('contactForm');
    const saveContactBtn = document.getElementById('saveContactBtn');
    const contactModalTitle = document.getElementById('contactModalTitle');
    const saveContactText = document.getElementById('saveContactText');

    // Files
    const filesGrid = document.getElementById('filesGrid');
    const filesEmpty = document.getElementById('filesEmpty');
    const fileInput = document.getElementById('fileInput');

    let contacts = [];
    let files = [];

    const MAX_CONTACTS = 10;
    let editingContactId = null;

    // ─── Auth check ─────────────────────────────────────────
    try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) { window.location.href = '/'; return; }
        const { user } = await res.json();
        navAvatar.textContent = user.username.charAt(0).toUpperCase();
        navGreeting.textContent = `Hey, ${user.username}`;
    } catch { window.location.href = '/'; return; }

    // ─── Tabs ───────────────────────────────────────────────
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const which = tab.dataset.tab;
            contactsSection.hidden = which !== 'contacts';
            filesSection.hidden = which !== 'files';
        });
    });

    // ═══════════════════════════════════════════════════════
    //  CONTACTS
    // ═══════════════════════════════════════════════════════

    async function loadContacts() {
        try {
            const res = await fetch('/api/contacts');
            if (!res.ok) throw new Error();
            const data = await res.json();
            contacts = data.contacts || [];
            renderContacts();
        } catch { contactsGrid.innerHTML = '<p class="load-error">Failed to load contacts.</p>'; }
    }

    function renderContacts() {
        contactCount.textContent = contacts.length;
        contactLimit.textContent = `${contacts.length} / ${MAX_CONTACTS}`;

        if (contacts.length === 0) {
            contactsGrid.innerHTML = '';
            contactsEmpty.hidden = false;
            addContactBtn.disabled = false;
            return;
        }
        contactsEmpty.hidden = true;
        addContactBtn.disabled = contacts.length >= MAX_CONTACTS;

        contactsGrid.innerHTML = contacts.map((c, i) => `
            <div class="item-card contact-card" style="animation-delay:${i * 0.04}s">
                <div class="card-top">
                    <div class="contact-avatar">${esc(c.name.charAt(0).toUpperCase())}</div>
                    <div class="card-actions">
                        <button class="card-edit" data-id="${c._id}" title="Edit">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="card-delete" data-id="${c._id}" title="Delete">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15">
                                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <h3 class="card-name">${esc(c.name)}</h3>
                ${c.company ? `<p class="card-company">${esc(c.company)}</p>` : ''}
                <div class="card-details">
                    ${c.email ? `<span class="detail"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 4l-10 8L2 4"/></svg>${esc(c.email)}</span>` : ''}
                    ${c.phone ? `<span class="detail"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>${esc(c.phone)}</span>` : ''}
                </div>
            </div>
        `).join('');

        contactsGrid.querySelectorAll('.card-edit').forEach(btn => {
            btn.addEventListener('click', () => openEditContact(btn.dataset.id));
        });
        contactsGrid.querySelectorAll('.card-delete').forEach(btn => {
            btn.addEventListener('click', () => deleteContact(btn.dataset.id));
        });
    }

    async function deleteContact(id) {
        if (!confirm('Delete this contact?')) return;
        try {
            const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
            if (res.ok) { contacts = contacts.filter(c => c._id !== id); renderContacts(); }
        } catch { }
    }

    // Open edit modal
    function openEditContact(id) {
        const c = contacts.find(ct => ct._id === id);
        if (!c) return;
        editingContactId = id;
        contactModalTitle.textContent = 'Edit Contact';
        saveContactText.textContent = 'Update Contact';
        document.getElementById('cName').value = c.name || '';
        document.getElementById('cEmail').value = c.email || '';
        document.getElementById('cPhone').value = c.phone || '';
        document.getElementById('cCompany').value = c.company || '';
        contactModal.hidden = false;
        requestAnimationFrame(() => contactModal.classList.add('visible'));
        document.getElementById('cName').focus();
    }

    // Modal
    addContactBtn.addEventListener('click', () => {
        if (contacts.length >= MAX_CONTACTS) return alert(`Limit of ${MAX_CONTACTS} contacts reached.`);
        editingContactId = null;
        contactModalTitle.textContent = 'New Contact';
        saveContactText.textContent = 'Save Contact';
        contactForm.reset();
        contactModal.hidden = false;
        requestAnimationFrame(() => contactModal.classList.add('visible'));
        document.getElementById('cName').focus();
    });

    function closeContactModal() {
        contactModal.classList.remove('visible');
        setTimeout(() => { contactModal.hidden = true; }, 300);
        contactForm.reset();
        editingContactId = null;
        contactModalTitle.textContent = 'New Contact';
        saveContactText.textContent = 'Save Contact';
    }

    contactModalClose.addEventListener('click', closeContactModal);
    contactModal.addEventListener('click', (e) => { if (e.target === contactModal) closeContactModal(); });

    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        setLoading(saveContactBtn, true);
        const payload = {
            name: document.getElementById('cName').value.trim(),
            email: document.getElementById('cEmail').value.trim(),
            phone: document.getElementById('cPhone').value.trim(),
            company: document.getElementById('cCompany').value.trim()
        };
        try {
            const url = editingContactId ? `/api/contacts/${editingContactId}` : '/api/contacts';
            const method = editingContactId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) { closeContactModal(); await loadContacts(); }
            else { const d = await res.json(); alert(d.error || 'Failed'); }
        } catch { alert('Network error'); }
        finally { setLoading(saveContactBtn, false); }
    });

    // ═══════════════════════════════════════════════════════
    //  FILES
    // ═══════════════════════════════════════════════════════

    async function loadFiles() {
        try {
            const res = await fetch('/api/files');
            if (!res.ok) throw new Error();
            const data = await res.json();
            files = data.files || [];
            renderFiles();
        } catch { filesGrid.innerHTML = '<p class="load-error">Failed to load files.</p>'; }
    }

    function getFileIcon(mime) {
        if (mime.startsWith('image/')) return '🖼️';
        if (mime.includes('pdf')) return '📄';
        if (mime.includes('word')) return '📝';
        if (mime.includes('sheet') || mime.includes('excel')) return '📊';
        if (mime.includes('presentation') || mime.includes('powerpoint')) return '📑';
        if (mime.includes('zip')) return '📦';
        if (mime.includes('json')) return '{ }';
        if (mime.includes('text')) return '📃';
        return '📎';
    }

    function formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    function renderFiles() {
        fileCount.textContent = files.length;

        if (files.length === 0) {
            filesGrid.innerHTML = '';
            filesEmpty.hidden = false;
            return;
        }
        filesEmpty.hidden = true;

        filesGrid.innerHTML = files.map((f, i) => {
            const date = new Date(f.createdAt);
            const timeStr = date.toLocaleString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
                hour: '2-digit', minute: '2-digit', hour12: true
            });
            return `
            <div class="item-card file-card" style="animation-delay:${i * 0.04}s">
                <div class="card-top">
                    <span class="file-icon">${getFileIcon(f.mimeType)}</span>
                    <button class="card-delete" data-id="${f._id}" title="Delete">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15">
                            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                        </svg>
                    </button>
                </div>
                <h3 class="card-name file-name">${esc(f.originalName)}</h3>
                <div class="card-details">
                    <span class="detail">${formatSize(f.size)}</span>
                    <span class="detail">${timeStr}</span>
                </div>
                <a href="/api/files/download/${f._id}" class="download-link" title="Download">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Download
                </a>
            </div>`;
        }).join('');

        filesGrid.querySelectorAll('.card-delete').forEach(btn => {
            btn.addEventListener('click', () => deleteFile(btn.dataset.id));
        });
    }

    async function deleteFile(id) {
        if (!confirm('Delete this file?')) return;
        try {
            const res = await fetch(`/api/files/${id}`, { method: 'DELETE' });
            if (res.ok) { files = files.filter(f => f._id !== id); renderFiles(); }
        } catch { }
    }

    // Upload
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            alert('File must be under 2 MB');
            fileInput.value = '';
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        const label = document.getElementById('uploadLabel');
        label.classList.add('uploading');

        try {
            const res = await fetch('/api/files', { method: 'POST', body: formData });
            if (res.ok) { await loadFiles(); }
            else { const d = await res.json(); alert(d.error || 'Upload failed'); }
        } catch { alert('Network error'); }
        finally {
            fileInput.value = '';
            label.classList.remove('uploading');
        }
    });

    // ─── Logout ─────────────────────────────────────────────
    logoutBtn.addEventListener('click', async () => {
        try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { }
        window.location.href = '/';
    });

    // ─── Utilities ──────────────────────────────────────────
    function esc(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }

    function setLoading(btn, loading) {
        const text = btn.querySelector('.btn-text');
        const loader = btn.querySelector('.btn-loader');
        btn.disabled = loading;
        if (text) text.hidden = loading;
        if (loader) loader.hidden = !loading;
    }

    // Escape key closes modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !contactModal.hidden) closeContactModal();
    });

    // ─── Init ───────────────────────────────────────────────
    await Promise.all([loadContacts(), loadFiles()]);
});
