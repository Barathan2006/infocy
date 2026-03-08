/* ═══════════════════════════════════════════════════════════
   Auth App — Client-side Logic
   ═══════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
    // ─── Elements ────────────────────────────────────────────
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const toggleLink = document.getElementById('toggleLink');
    const toggleText = document.getElementById('toggleText');
    const brandTitle = document.getElementById('brandTitle');
    const brandSubtitle = document.getElementById('brandSubtitle');
    const toast = document.getElementById('toast');
    const toastIcon = document.getElementById('toastIcon');
    const toastMsg = document.getElementById('toastMsg');

    let isLogin = true;

    // ─── Toggle Forms ───────────────────────────────────────
    toggleLink.addEventListener('click', () => {
        isLogin = !isLogin;

        loginForm.classList.toggle('active', isLogin);
        signupForm.classList.toggle('active', !isLogin);

        brandTitle.textContent = isLogin ? 'Welcome Back' : 'Create Account';
        brandSubtitle.textContent = isLogin ? 'Sign in to your account' : 'Join us — it only takes a minute';
        toggleText.textContent = isLogin ? "Don't have an account?" : 'Already have an account?';
        toggleLink.textContent = isLogin ? 'Sign Up' : 'Sign In';

        hideToast();
    });

    // ─── Password Visibility Toggles ───────────────────────
    document.querySelectorAll('.toggle-pw').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = document.getElementById(btn.dataset.target);
            input.type = input.type === 'password' ? 'text' : 'password';
        });
    });

    // ─── Toast Helpers ─────────────────────────────────────
    function showToast(message, type = 'error') {
        toast.className = `toast show ${type}`;
        toastIcon.textContent = type === 'success' ? '✓' : '✗';
        toastMsg.textContent = message;

        clearTimeout(toast._timer);
        toast._timer = setTimeout(hideToast, 4000);
    }

    function hideToast() {
        toast.className = 'toast';
    }

    // ─── Button Loading State ──────────────────────────────
    function setLoading(btn, loading) {
        const text = btn.querySelector('.btn-text');
        const loader = btn.querySelector('.btn-loader');
        btn.disabled = loading;
        text.hidden = loading;
        loader.hidden = !loading;
    }

    // ─── Login ─────────────────────────────────────────────
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('loginBtn');
        setLoading(btn, true);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: document.getElementById('loginEmail').value.trim(),
                    password: document.getElementById('loginPassword').value
                })
            });

            const data = await res.json();

            if (!res.ok) {
                showToast(data.error || 'Login failed');
            } else {
                showToast(data.message, 'success');
                setTimeout(() => window.location.href = '/dashboard', 800);
            }
        } catch (err) {
            showToast('Network error — please try again');
        } finally {
            setLoading(btn, false);
        }
    });

    // ─── Signup ────────────────────────────────────────────
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('signupBtn');
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('signupConfirm').value;

        if (password !== confirmPassword) {
            return showToast('Passwords do not match');
        }

        setLoading(btn, true);

        try {
            const res = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: document.getElementById('signupUsername').value.trim(),
                    email: document.getElementById('signupEmail').value.trim(),
                    password,
                    confirmPassword
                })
            });

            const data = await res.json();

            if (!res.ok) {
                showToast(data.error || 'Signup failed');
            } else {
                showToast(data.message, 'success');
                setTimeout(() => window.location.href = '/dashboard', 800);
            }
        } catch (err) {
            showToast('Network error — please try again');
        } finally {
            setLoading(btn, false);
        }
    });
});
