// Shared helpers used by every page-specific script below.

function toast(message, type = 'success') {
  let container = document.getElementById('toast');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast-msg toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

async function api(path, { method = 'GET', body, isForm = false } = {}) {
  const opts = { method, credentials: 'include', headers: {} };
  if (body && !isForm) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  } else if (body && isForm) {
    opts.body = body; // FormData - browser sets content-type with boundary
  }

  const res = await fetch(`/api${path}`, opts);
  let json;
  try {
    json = await res.json();
  } catch (e) {
    json = { success: false, message: 'Unexpected server response' };
  }
  if (!res.ok || json.success === false) {
    throw new Error(json.message || 'Request failed');
  }
  return json.data;
}

function money(n) {
  return `PKR ${Number(n || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function badge(status) {
  return `<span class="badge badge-${status}">${status.replace('_', ' ')}</span>`;
}

function fmtDate(d) {
  return new Date(d).toLocaleString();
}

async function handleLogout(e) {
  if (e) e.preventDefault();
  try {
    await api('/auth/logout', { method: 'POST' });
  } catch (err) {
    // ignore
  }
  window.location.href = '/login';
}

document.addEventListener('DOMContentLoaded', () => {
  const logoutBtn = document.getElementById('logoutBtn');
  const logoutBtnSidebar = document.getElementById('logoutBtnSidebar');
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
  if (logoutBtnSidebar) logoutBtnSidebar.addEventListener('click', handleLogout);
});
