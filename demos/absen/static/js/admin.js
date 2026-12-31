let adminCache = {
  shifts: [],
  offices: [],
  employees: [],
};

const VIEW_TITLES = {
  overview: ['Ringkasan Kehadiran Hari Ini', 'Monitoring absensi real-time seluruh karyawan'],
  attendance: ['Log & Laporan Absensi', 'Filter riwayat, cek selfie & GPS, dan export CSV Excel'],
  leaves: ['Approval Cuti, Izin & Sakit', 'Tinjau dan setujui pengajuan ketidakhadiran karyawan'],
  employees: ['Data Karyawan', 'Kelola akun karyawan, departemen, shift, dan lokasi kerja'],
  settings: ['Shift Kerja & Lokasi Kantor', 'Konfigurasi jam kerja dan radius geofencing GPS'],
};

function showAdminToast(msg, type = 'ok') {
  const el = document.getElementById('adminToast');
  el.textContent = msg;
  el.className = `admin-toast ${type}`;
  clearTimeout(window._admToast);
  window._admToast = setTimeout(() => (el.className = 'admin-toast hidden'), 4000);
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[m]));
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function toggleSidebarCollapse() {
  const sb = document.getElementById('sidebar');
  const isCollapsed = sb.classList.toggle('collapsed');
  try {
    localStorage.setItem('hrd_sidebar_collapsed', isCollapsed ? '1' : '0');
  } catch (e) {}
}

(function restoreSidebarState() {
  try {
    if (localStorage.getItem('hrd_sidebar_collapsed') === '1') {
      document.getElementById('sidebar').classList.add('collapsed');
    }
  } catch (e) {}
})();

function switchView(view) {
  document.querySelectorAll('.view-panel').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.side-link').forEach((b) => b.classList.remove('active'));
  document.getElementById(`view-${view}`).classList.add('active');
  document.querySelector(`.side-link[data-view="${view}"]`).classList.add('active');
  const [title, sub] = VIEW_TITLES[view] || ['Dashboard HRD', ''];
  document.getElementById('pageTitle').textContent = title;
  document.getElementById('pageSubtitle').textContent = sub;
  document.getElementById('sidebar').classList.remove('open');

  if (view === 'overview') loadOverview();
  if (view === 'attendance') loadAttendance();
  if (view === 'leaves') loadLeaves();
  if (view === 'employees') loadEmployees();
  if (view === 'settings') loadSettings();
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

async function loadOverview() {
  const res = await fetch('/api/admin/overview');
  if (res.status === 401) {
    window.location.href = './index.html';
    return;
  }
  const data = await res.json();
  const k = data.kpis;

  document.getElementById('kpiTotal').textContent = k.total_employees;
  document.getElementById('kpiHadir').textContent = k.hadir;
  document.getElementById('kpiHadirSub').textContent = `${k.tepat_waktu} tepat waktu • ${k.terlambat} telat`;
  document.getElementById('kpiTelat').textContent = k.terlambat;
  document.getElementById('kpiLeaveWfh').textContent = `${k.cuti_izin + k.wfh}`;
  document.getElementById('kpiBelumSub').textContent = `${k.belum_absen} belum absen • ${k.wfh} WFH`;
  document.getElementById('kpiPending').textContent = k.pending_leaves;

  const badge = document.getElementById('navLeaveCount');
  if (k.pending_leaves > 0) {
    badge.textContent = k.pending_leaves;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  renderWeeklyChart(data.weekly_trend || []);
  renderDepartments(data.departments || []);
  renderTodayFeed(data.today_feed || []);
}

function renderWeeklyChart(items) {
  const box = document.getElementById('weeklyChart');
  const maxVal = Math.max(4, ...items.map((i) => i.tepat_waktu + i.terlambat));
  const w = 560;
  const h = 190;
  const padB = 28;
  const chartH = h - padB - 16;
  const colW = w / Math.max(1, items.length);

  const bars = items
    .map((item, idx) => {
      const okH = (item.tepat_waktu / maxVal) * chartH;
      const lateH = (item.terlambat / maxVal) * chartH;
      const x = idx * colW + colW * 0.24;
      const bw = colW * 0.52;
      const yLate = 14 + chartH - okH - lateH;
      const yOk = 14 + chartH - okH;
      const total = item.tepat_waktu + item.terlambat;
      return `
        <g>
          <rect x="${x}" y="${yOk}" width="${bw}" height="${okH}" rx="4" fill="#0f766e" />
          <rect x="${x}" y="${yLate}" width="${bw}" height="${lateH}" rx="4" fill="#f59e0b" />
          <text x="${x + bw / 2}" y="${Math.max(12, yLate - 4)}" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">${total}</text>
          <text x="${x + bw / 2}" y="${h - 6}" text-anchor="middle" font-size="11" fill="#64748b">${item.label}</text>
        </g>
      `;
    })
    .join('');

  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="190">${bars}</svg>`;
}

function renderDepartments(depts) {
  const box = document.getElementById('deptBreakdown');
  if (!depts.length) {
    box.innerHTML = '<p style="color:#64748b;font-size:13px;">Belum ada data departemen.</p>';
    return;
  }
  box.innerHTML = depts
    .map((d) => {
      const pct = d.total ? Math.round((d.hadir / d.total) * 100) : 0;
      return `
        <div>
          <div class="dept-row-top">
            <span>${escapeHtml(d.department)}</span>
            <span>${d.hadir} / ${d.total} (${pct}%)</span>
          </div>
          <div class="dept-bar-bg">
            <div class="dept-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderTodayFeed(rows) {
  const tbody = document.getElementById('todayFeedBody');
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#64748b;">Belum ada karyawan yang absen hari ini.</td></tr>';
    return;
  }
  tbody.innerHTML = rows
    .map((r) => {
      const inT = r.clock_in_at ? r.clock_in_at.slice(11, 16) : '-';
      const outT = r.clock_out_at ? r.clock_out_at.slice(11, 16) : '-';
      const loc = r.is_wfh
        ? '<span class="badge cuti">WFH</span>'
        : `${r.office_name || '-'} (${r.clock_in_distance_m != null ? Math.round(r.clock_in_distance_m) + 'm' : '-'})`;
      const selfieSrc = r.clock_in_selfie && window.AbsenDemo ? window.AbsenDemo.resolveSelfie(r.clock_in_selfie) : '';
      const selfie = selfieSrc
        ? `<img src="${selfieSrc}" class="thumb-btn" onclick="openPhotoModal('${r.clock_in_selfie}', '${escapeHtml(r.full_name)}', '${r.clock_in_lat}', '${r.clock_in_lng}')" />`
        : '<span style="color:#94a3b8;">-</span>';
      return `
        <tr>
          <td><strong>${escapeHtml(r.full_name)}</strong><br><small style="color:#64748b;">${r.employee_code}</small></td>
          <td>${escapeHtml(r.department)}</td>
          <td>${inT}</td>
          <td>${outT}</td>
          <td>${loc}</td>
          <td>${selfie}</td>
          <td><span class="badge ${r.status}">${r.status}</span>${r.late_minutes > 0 ? `<br><small>+${r.late_minutes}m</small>` : ''}</td>
        </tr>
      `;
    })
    .join('');
}

function openPhotoModal(filename, name, lat, lng) {
  document.getElementById('photoModalTitle').textContent = `Selfie Kehadiran - ${name}`;
  const mapUrl = lat && lng && lat !== 'null' ? `https://maps.google.com/?q=${lat},${lng}` : null;
  const selfieSrc = window.AbsenDemo ? window.AbsenDemo.resolveSelfie(filename) : '';
  document.getElementById('photoModalBody').innerHTML = `
    <img src="${selfieSrc}" alt="Selfie" />
    ${mapUrl ? `<p>Koordinat GPS: ${lat}, ${lng} &bull; <a href="${mapUrl}" target="_blank" rel="noopener">Lihat di Google Maps</a></p>` : ''}
  `;
  document.getElementById('photoModal').classList.remove('hidden');
}

async function loadAttendance() {
  const start = document.getElementById('attStart').value;
  const end = document.getElementById('attEnd').value;
  const dept = document.getElementById('attDept').value;
  const status = document.getElementById('attStatus').value;
  const q = document.getElementById('attSearch').value.trim();

  const params = new URLSearchParams({ start_date: start, end_date: end, department: dept, status, q });
  const res = await fetch(`/api/admin/attendance?${params.toString()}`);
  const data = await res.json();
  const tbody = document.getElementById('attTableBody');
  if (!data.records.length) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#64748b;">Tidak ada data absensi untuk filter ini.</td></tr>';
    return;
  }
  tbody.innerHTML = data.records
    .map((r) => {
      const inT = r.clock_in_at ? r.clock_in_at.slice(11, 16) : '-';
      const outT = r.clock_out_at ? r.clock_out_at.slice(11, 16) : '-';
      const dur = r.work_minutes ? `${Math.floor(r.work_minutes / 60)}j ${r.work_minutes % 60}m` : '-';
      const selfieSrc = r.clock_in_selfie && window.AbsenDemo ? window.AbsenDemo.resolveSelfie(r.clock_in_selfie) : '';
      const selfie = selfieSrc
        ? `<img src="${selfieSrc}" class="thumb-btn" onclick="openPhotoModal('${r.clock_in_selfie}', '${escapeHtml(r.full_name)}', '${r.clock_in_lat}', '${r.clock_in_lng}')" />`
        : '-';
      const gpsInfo = r.is_wfh
        ? '<span class="badge cuti">WFH</span>'
        : `${r.clock_in_distance_m != null ? Math.round(r.clock_in_distance_m) + 'm' : '-'}`;
      return `
        <tr>
          <td>${r.work_date}</td>
          <td><strong>${escapeHtml(r.full_name)}</strong><br><small style="color:#64748b;">${r.employee_code} • ${escapeHtml(r.department)}</small></td>
          <td>${escapeHtml(r.shift_name || '-')}</td>
          <td>${inT} / ${outT}</td>
          <td>${dur}</td>
          <td>${gpsInfo}</td>
          <td>${selfie}</td>
          <td><span class="badge ${r.status}">${r.status}</span>${r.late_minutes ? `<br><small>+${r.late_minutes}m</small>` : ''}</td>
          <td><button type="button" class="btn-outline-sm" onclick='openAttEditModal(${JSON.stringify(r)})'>Koreksi</button></td>
        </tr>
      `;
    })
    .join('');
}

function exportAttendanceCSV() {
  const start = document.getElementById('attStart').value;
  const end = document.getElementById('attEnd').value;
  const dept = document.getElementById('attDept').value;
  window.AbsenDemo.exportAttendanceCSV(start, end, dept);
  showAdminToast('Laporan CSV berhasil diunduh.');
}

function openAttEditModal(r) {
  document.getElementById('attEditId').value = r.id;
  document.getElementById('attEditStatus').value = r.status;
  document.getElementById('attEditLate').value = r.late_minutes || 0;
  document.getElementById('attEditNote').value = r.clock_in_note || '';
  document.getElementById('attEditModal').classList.remove('hidden');
}

document.getElementById('attEditForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('attEditId').value;
  const res = await fetch(`/api/admin/attendance/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: document.getElementById('attEditStatus').value,
      late_minutes: Number(document.getElementById('attEditLate').value || 0),
      clock_in_note: document.getElementById('attEditNote').value.trim(),
    }),
  });
  const data = await res.json();
  if (!res.ok) return showAdminToast(data.error, 'err');
  showAdminToast(data.message);
  closeModal('attEditModal');
  loadAttendance();
});

async function loadLeaves() {
  const status = document.getElementById('leaveFilterStatus').value;
  const res = await fetch(`/api/admin/leaves?status=${encodeURIComponent(status)}`);
  const data = await res.json();
  const tbody = document.getElementById('leaveTableBody');
  if (!data.leaves.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#64748b;">Tidak ada pengajuan cuti/izin.</td></tr>';
    return;
  }
  const stLabel = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' };
  tbody.innerHTML = data.leaves
    .map(
      (l) => `
      <tr>
        <td><strong>${escapeHtml(l.full_name)}</strong><br><small style="color:#64748b;">${l.employee_code} • ${escapeHtml(l.department)}</small></td>
        <td><span class="badge ${l.leave_type}">${l.leave_type}</span></td>
        <td>${l.start_date} s/d ${l.end_date}</td>
        <td>${l.total_days} hari</td>
        <td>${escapeHtml(l.reason)}${l.review_note ? `<br><small style="color:#64748b;">HRD: ${escapeHtml(l.review_note)}</small>` : ''}</td>
        <td><span class="badge ${l.status}">${stLabel[l.status] || l.status}</span></td>
        <td>
          ${
            l.status === 'pending'
              ? `<button class="btn-approve" onclick="decideLeave(${l.id}, 'approved')">Setujui</button>
                 <button class="btn-reject" onclick="decideLeave(${l.id}, 'rejected')">Tolak</button>`
              : `<small style="color:#64748b;">Oleh ${escapeHtml(l.reviewer_name || 'HRD')}</small>`
          }
        </td>
      </tr>
    `
    )
    .join('');
}

async function decideLeave(id, decision) {
  const promptText = decision === 'approved' ? 'Catatan persetujuan (opsional):' : 'Alasan penolakan:';
  const note = window.prompt(promptText, decision === 'approved' ? 'Disetujui HRD' : '');
  if (note === null) return;
  const res = await fetch(`/api/admin/leaves/${id}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, review_note: note }),
  });
  const data = await res.json();
  if (!res.ok) return showAdminToast(data.error, 'err');
  showAdminToast(data.message);
  loadLeaves();
  loadOverview();
}

async function loadMetaOptions() {
  const [sRes, oRes] = await Promise.all([fetch('/api/admin/shifts'), fetch('/api/admin/offices')]);
  const sData = await sRes.json();
  const oData = await oRes.json();
  adminCache.shifts = sData.shifts || [];
  adminCache.offices = oData.offices || [];

  document.getElementById('empShift').innerHTML = adminCache.shifts
    .map((s) => `<option value="${s.id}">${escapeHtml(s.name)} (${s.start_time}-${s.end_time})</option>`)
    .join('');
  document.getElementById('empOffice').innerHTML = adminCache.offices
    .map((o) => `<option value="${o.id}">${escapeHtml(o.name)}</option>`)
    .join('');
}

async function loadEmployees() {
  const q = document.getElementById('empSearch').value.trim();
  const dept = document.getElementById('empDeptFilter').value;
  const params = new URLSearchParams({ q, department: dept });
  const res = await fetch(`/api/admin/employees?${params.toString()}`);
  const data = await res.json();
  adminCache.employees = data.employees || [];

  // Populate department dropdowns
  const depts = [...new Set(adminCache.employees.map((e) => e.department))].sort();
  ['attDept', 'empDeptFilter'].forEach((selId) => {
    const sel = document.getElementById(selId);
    const cur = sel.value;
    sel.innerHTML = '<option value="">Semua Departemen</option>' + depts.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
    sel.value = cur;
  });

  const tbody = document.getElementById('empTableBody');
  tbody.innerHTML = adminCache.employees
    .map(
      (e) => `
      <tr>
        <td><strong>${e.employee_code}</strong></td>
        <td><strong>${escapeHtml(e.full_name)}</strong><br><small style="color:#64748b;">${escapeHtml(e.email)}</small></td>
        <td>${escapeHtml(e.department)}<br><small style="color:#64748b;">${escapeHtml(e.position)}</small></td>
        <td>${escapeHtml(e.shift_name || '-')}</td>
        <td>${escapeHtml(e.office_name || '-')}</td>
        <td><span class="badge ${e.role}">${e.role}</span></td>
        <td><span class="badge ${e.is_active ? 'active' : 'inactive'}">${e.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
        <td>
          <button class="btn-outline-sm" onclick='openEmployeeModal(${JSON.stringify(e)})'>Edit</button>
        </td>
      </tr>
    `
    )
    .join('');
}

async function openEmployeeModal(emp = null) {
  await loadMetaOptions();
  document.getElementById('empForm').reset();
  document.getElementById('empId').value = emp ? emp.id : '';
  document.getElementById('empModalTitle').textContent = emp ? `Edit Karyawan: ${emp.full_name}` : 'Tambah Karyawan Baru';
  document.getElementById('empCode').disabled = !!emp;
  document.getElementById('empEmail').disabled = !!emp;
  document.getElementById('empPwLabel').textContent = emp ? 'Reset Kata Sandi (kosongkan jika tidak diubah)' : 'Kata Sandi';

  if (emp) {
    document.getElementById('empCode').value = emp.employee_code;
    document.getElementById('empName').value = emp.full_name;
    document.getElementById('empEmail').value = emp.email;
    document.getElementById('empPhone').value = emp.phone || '';
    document.getElementById('empDept').value = emp.department;
    document.getElementById('empPos').value = emp.position;
    document.getElementById('empShift').value = emp.shift_id || '';
    document.getElementById('empOffice').value = emp.office_id || '';
    document.getElementById('empRole').value = emp.role;
    document.getElementById('empQuota').value = emp.annual_leave_quota;
  }
  document.getElementById('empModal').classList.remove('hidden');
}

document.getElementById('empForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('empId').value;
  const payload = {
    employee_code: document.getElementById('empCode').value.trim(),
    full_name: document.getElementById('empName').value.trim(),
    email: document.getElementById('empEmail').value.trim(),
    phone: document.getElementById('empPhone').value.trim(),
    department: document.getElementById('empDept').value.trim(),
    position: document.getElementById('empPos').value.trim(),
    shift_id: Number(document.getElementById('empShift').value),
    office_id: Number(document.getElementById('empOffice').value),
    role: document.getElementById('empRole').value,
    annual_leave_quota: Number(document.getElementById('empQuota').value || 12),
  };
  const pw = document.getElementById('empPassword').value;
  if (id && pw) payload.new_password = pw;
  if (!id && pw) payload.password = pw;

  const res = await fetch(id ? `/api/admin/employees/${id}` : '/api/admin/employees', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) return showAdminToast(data.error, 'err');
  showAdminToast(data.message);
  closeModal('empModal');
  loadEmployees();
});

async function loadSettings() {
  await loadMetaOptions();
  document.getElementById('shiftList').innerHTML = adminCache.shifts
    .map(
      (s) => `
      <div class="setting-item">
        <div>
          <h4>${escapeHtml(s.name)}</h4>
          <p>Jam: ${s.start_time} - ${s.end_time} &bull; Toleransi: ${s.grace_minutes} menit &bull; ${escapeHtml(s.work_days)}</p>
        </div>
        <div class="item-actions">
          <button class="btn-outline-sm" onclick='openShiftModal(${JSON.stringify(s)})'>Edit</button>
          <button class="btn-reject" onclick="deleteShift(${s.id})">Hapus</button>
        </div>
      </div>
    `
    )
    .join('');

  document.getElementById('officeList').innerHTML = adminCache.offices
    .map(
      (o) => `
      <div class="setting-item">
        <div>
          <h4>${escapeHtml(o.name)}</h4>
          <p>${escapeHtml(o.address)}</p>
          <p>Koordinat: ${o.latitude}, ${o.longitude} &bull; Radius: <strong>${o.radius_meters} m</strong></p>
        </div>
        <div class="item-actions">
          <button class="btn-outline-sm" onclick='openOfficeModal(${JSON.stringify(o)})'>Edit</button>
          <button class="btn-reject" onclick="deleteOffice(${o.id})">Hapus</button>
        </div>
      </div>
    `
    )
    .join('');
}

function openShiftModal(s = null) {
  document.getElementById('shiftForm').reset();
  document.getElementById('shiftId').value = s ? s.id : '';
  document.getElementById('shiftModalTitle').textContent = s ? 'Edit Shift Kerja' : 'Tambah Shift Kerja';
  if (s) {
    document.getElementById('shiftName').value = s.name;
    document.getElementById('shiftStart').value = s.start_time;
    document.getElementById('shiftEnd').value = s.end_time;
    document.getElementById('shiftGrace').value = s.grace_minutes;
    document.getElementById('shiftDays').value = s.work_days;
  }
  document.getElementById('shiftModal').classList.remove('hidden');
}

document.getElementById('shiftForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('shiftId').value;
  const res = await fetch(id ? `/api/admin/shifts/${id}` : '/api/admin/shifts', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('shiftName').value.trim(),
      start_time: document.getElementById('shiftStart').value,
      end_time: document.getElementById('shiftEnd').value,
      grace_minutes: Number(document.getElementById('shiftGrace').value || 15),
      work_days: document.getElementById('shiftDays').value.trim(),
    }),
  });
  const data = await res.json();
  if (!res.ok) return showAdminToast(data.error, 'err');
  showAdminToast(data.message);
  closeModal('shiftModal');
  loadSettings();
});

async function deleteShift(id) {
  if (!window.confirm('Hapus shift kerja ini?')) return;
  const res = await fetch(`/api/admin/shifts/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) return showAdminToast(data.error, 'err');
  showAdminToast(data.message);
  loadSettings();
}

function openOfficeModal(o = null) {
  document.getElementById('officeForm').reset();
  document.getElementById('officeId').value = o ? o.id : '';
  document.getElementById('officeModalTitle').textContent = o ? 'Edit Lokasi Kantor' : 'Tambah Lokasi Kantor';
  if (o) {
    document.getElementById('officeName').value = o.name;
    document.getElementById('officeAddress').value = o.address;
    document.getElementById('officeLat').value = o.latitude;
    document.getElementById('officeLng').value = o.longitude;
    document.getElementById('officeRadius').value = o.radius_meters;
  }
  document.getElementById('officeModal').classList.remove('hidden');
}

document.getElementById('officeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('officeId').value;
  const res = await fetch(id ? `/api/admin/offices/${id}` : '/api/admin/offices', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('officeName').value.trim(),
      address: document.getElementById('officeAddress').value.trim(),
      latitude: Number(document.getElementById('officeLat').value),
      longitude: Number(document.getElementById('officeLng').value),
      radius_meters: Number(document.getElementById('officeRadius').value),
    }),
  });
  const data = await res.json();
  if (!res.ok) return showAdminToast(data.error, 'err');
  showAdminToast(data.message);
  closeModal('officeModal');
  loadSettings();
});

async function deleteOffice(id) {
  if (!window.confirm('Hapus lokasi kantor ini?')) return;
  const res = await fetch(`/api/admin/offices/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) return showAdminToast(data.error, 'err');
  showAdminToast(data.message);
  loadSettings();
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = './index.html';
}

// Init defaults
const today = new Date();
const weekAgo = new Date(today.getTime() - 6 * 86400000);
document.getElementById('attStart').value = weekAgo.toISOString().slice(0, 10);
document.getElementById('attEnd').value = today.toISOString().slice(0, 10);
loadOverview();
loadEmployees();
