let state = {
  user: window.INITIAL_USER,
  todayRecord: null,
  coords: null,
  distanceM: null,
  withinRadius: false,
  selfieDataUrl: null,
  stream: null,
  deferredPrompt: null,
};

function initials(name) {
  return (name || 'AK')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function showToast(msg, type = 'ok') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type}`;
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    el.className = 'toast hidden';
  }, 4200);
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('liveClock').textContent = `${hh}:${mm}:${ss}`;
  document.getElementById('liveDate').textContent = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function updateGpsUI() {
  const dot = document.getElementById('gpsDot');
  const title = document.getElementById('gpsTitle');
  const sub = document.getElementById('gpsSubtitle');
  const u = state.user;

  if (!state.coords) {
    dot.className = 'gps-dot checking';
    title.textContent = 'Lokasi GPS belum diperoleh';
    sub.textContent = 'Klik Perbarui GPS atau Simulasi GPS Kantor';
    return;
  }

  if (u.office_lat != null && u.office_lng != null) {
    const dist = haversineMeters(state.coords.lat, state.coords.lng, u.office_lat, u.office_lng);
    const radius = u.office_radius || 150;
    state.distanceM = Math.round(dist);
    state.withinRadius = dist <= radius;
    if (state.withinRadius) {
      dot.className = 'gps-dot ok';
      title.textContent = `Di Dalam Radius Kantor (${state.distanceM} m)`;
      sub.textContent = `${u.office_name} • Batas ${radius} m`;
    } else {
      dot.className = 'gps-dot out';
      title.textContent = `Di Luar Radius Kantor (${state.distanceM} m)`;
      sub.textContent = `Batas ${radius} m dari ${u.office_name}. Gunakan Mode WFH jika dinas luar.`;
    }
  } else {
    dot.className = 'gps-dot ok';
    title.textContent = 'GPS Terdeteksi';
    sub.textContent = `${state.coords.lat.toFixed(5)}, ${state.coords.lng.toFixed(5)}`;
    state.withinRadius = true;
  }
}

function refreshGPS() {
  const dot = document.getElementById('gpsDot');
  const title = document.getElementById('gpsTitle');
  const sub = document.getElementById('gpsSubtitle');
  dot.className = 'gps-dot checking';
  title.textContent = 'Mengambil koordinat GPS...';
  sub.textContent = 'Mohon tunggu sebentar';

  if (!navigator.geolocation) {
    title.textContent = 'Browser tidak mendukung GPS';
    sub.textContent = 'Gunakan tombol Simulasi GPS Kantor untuk demo';
    dot.className = 'gps-dot out';
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      updateGpsUI();
    },
    (err) => {
      dot.className = 'gps-dot out';
      title.textContent = 'Izin GPS ditolak / tidak tersedia';
      sub.textContent = 'Aktifkan lokasi atau klik Simulasi GPS Kantor';
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
  );
}

function useOfficeCoordsDemo() {
  const u = state.user;
  if (u.office_lat != null && u.office_lng != null) {
    state.coords = { lat: Number(u.office_lat) + 0.0001, lng: Number(u.office_lng) + 0.0001 };
  } else {
    state.coords = { lat: -6.2246, lng: 106.8095 };
  }
  updateGpsUI();
  showToast('Koordinat GPS kantor berhasil disimulasikan.');
}

async function startCamera() {
  const video = document.getElementById('cameraPreview');
  const img = document.getElementById('selfiePreview');
  const ph = document.getElementById('cameraPlaceholder');
  const snapBtn = document.getElementById('snapBtn');
  const openBtn = document.getElementById('openCamBtn');
  const retakeBtn = document.getElementById('retakeBtn');

  stopCamera();
  state.selfieDataUrl = null;
  img.classList.add('hidden');
  retakeBtn.style.display = 'none';

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Kamera browser tidak tersedia. Gunakan tombol Pilih / Kamera HP.', 'err');
    return;
  }

  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    video.srcObject = state.stream;
    video.classList.remove('hidden');
    ph.classList.add('hidden');
    snapBtn.classList.remove('hidden');
    openBtn.classList.add('hidden');
  } catch (err) {
    showToast('Kamera tidak dapat diakses. Gunakan Pilih / Kamera HP.', 'err');
  }
}

function stopCamera() {
  if (state.stream) {
    state.stream.getTracks().forEach((t) => t.stop());
    state.stream = null;
  }
  document.getElementById('cameraPreview').classList.add('hidden');
  document.getElementById('snapBtn').classList.add('hidden');
  document.getElementById('openCamBtn').classList.remove('hidden');
}

function captureSelfie() {
  const video = document.getElementById('cameraPreview');
  const canvas = document.getElementById('selfieCanvas');
  const img = document.getElementById('selfiePreview');
  const retakeBtn = document.getElementById('retakeBtn');

  const w = video.videoWidth || 480;
  const h = video.videoHeight || 360;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, w, h);

  state.selfieDataUrl = canvas.toDataURL('image/jpeg', 0.82);
  img.src = state.selfieDataUrl;
  img.classList.remove('hidden');
  retakeBtn.style.display = 'inline-block';
  stopCamera();
  showToast('Foto selfie berhasil diambil.');
}

document.getElementById('selfieFileInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const maxW = 720;
      const scale = Math.min(1, maxW / image.width);
      const canvas = document.getElementById('selfieCanvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      state.selfieDataUrl = canvas.toDataURL('image/jpeg', 0.82);

      const img = document.getElementById('selfiePreview');
      img.src = state.selfieDataUrl;
      img.classList.remove('hidden');
      document.getElementById('cameraPlaceholder').classList.add('hidden');
      document.getElementById('retakeBtn').style.display = 'inline-block';
      stopCamera();
      showToast('Foto siap untuk absensi.');
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

async function loadDashboard() {
  const res = await fetch('/api/mobile/dashboard');
  if (res.status === 401) {
    window.location.href = './index.html';
    return;
  }
  const data = await res.json();
  state.user = data.user;
  state.todayRecord = data.today_record;

  document.getElementById('headerAvatar').textContent = initials(data.user.full_name);
  document.getElementById('profileAvatar').textContent = initials(data.user.full_name);
  document.getElementById('shiftBadge').textContent = `${data.user.shift_name || 'Shift'} (${data.user.shift_start || '08:30'} - ${data.user.shift_end || '17:30'})`;

  const rec = data.today_record;
  const btn = document.getElementById('clockActionBtn');
  const todayIn = document.getElementById('todayIn');
  const todayOut = document.getElementById('todayOut');
  const todayStatus = document.getElementById('todayStatus');

  if (!rec || !rec.clock_in_at) {
    todayIn.textContent = '--:--';
    todayOut.textContent = '--:--';
    todayStatus.textContent = 'Belum Absen';
    btn.className = 'btn-clock-in';
    btn.textContent = 'ABSEN MASUK SEKARANG';
    btn.disabled = false;
  } else if (!rec.clock_out_at) {
    todayIn.textContent = rec.clock_in_at.slice(11, 16);
    todayOut.textContent = '--:--';
    todayStatus.textContent = rec.status === 'terlambat' ? `Telat ${rec.late_minutes}m` : 'Sudah Masuk';
    btn.className = 'btn-clock-out';
    btn.textContent = 'ABSEN PULANG SEKARANG';
    btn.disabled = false;
  } else {
    todayIn.textContent = rec.clock_in_at.slice(11, 16);
    todayOut.textContent = rec.clock_out_at.slice(11, 16);
    const hrs = Math.floor((rec.work_minutes || 0) / 60);
    const mins = (rec.work_minutes || 0) % 60;
    todayStatus.textContent = `Selesai (${hrs}j ${mins}m)`;
    btn.className = 'btn-clock-in';
    btn.textContent = 'ABSENSI HARI INI SELESAI';
    btn.disabled = true;
  }

  document.getElementById('statHadir').textContent = data.monthly_stats.hadir;
  document.getElementById('statTepat').textContent = data.monthly_stats.tepat_waktu;
  document.getElementById('statTelat').textContent = data.monthly_stats.terlambat;
  document.getElementById('statJam').textContent = `${Math.round((data.monthly_stats.total_menit_kerja || 0) / 60)}j`;

  document.getElementById('leaveBalanceText').textContent = `${data.leave_balance} Hari`;
  document.getElementById('pendingLeaveBadge').textContent = `${data.pending_leaves} Menunggu`;
  updateGpsUI();
}

async function submitAttendance() {
  const rec = state.todayRecord;
  const isClockOut = rec && rec.clock_in_at && !rec.clock_out_at;
  const endpoint = isClockOut ? '/api/mobile/clock-out' : '/api/mobile/clock-in';

  if (!state.coords) {
    showToast('Lokasi GPS wajib aktif. Klik Perbarui GPS atau Simulasi GPS Kantor.', 'err');
    return;
  }
  if (!isClockOut && !state.selfieDataUrl) {
    showToast('Ambil foto selfie terlebih dahulu sebelum absen masuk.', 'err');
    return;
  }

  const btn = document.getElementById('clockActionBtn');
  btn.disabled = true;
  const oldLabel = btn.textContent;
  btn.textContent = 'Mengirim absensi...';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lat: state.coords.lat,
        lng: state.coords.lng,
        selfie_data: state.selfieDataUrl,
        note: document.getElementById('attendanceNote').value.trim(),
        is_wfh: document.getElementById('wfhToggle').checked,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Gagal menyimpan absensi.', 'err');
      btn.disabled = false;
      btn.textContent = oldLabel;
      return;
    }

    showToast(data.message || 'Absensi berhasil!');
    state.selfieDataUrl = null;
    document.getElementById('selfiePreview').classList.add('hidden');
    document.getElementById('cameraPlaceholder').classList.remove('hidden');
    document.getElementById('retakeBtn').style.display = 'none';
    document.getElementById('attendanceNote').value = '';
    await loadDashboard();
  } catch (err) {
    showToast('Gagal terhubung ke server.', 'err');
    btn.disabled = false;
    btn.textContent = oldLabel;
  }
}

async function loadHistory() {
  const monthInput = document.getElementById('historyMonth');
  if (!monthInput.value) {
    monthInput.value = new Date().toISOString().slice(0, 7);
  }
  const res = await fetch(`/api/mobile/attendance?month=${encodeURIComponent(monthInput.value)}`);
  const data = await res.json();
  const list = document.getElementById('historyList');
  if (!data.records || data.records.length === 0) {
    list.innerHTML = '<div class="empty-state">Belum ada data kehadiran di bulan ini.</div>';
    return;
  }
  list.innerHTML = data.records
    .map((r) => {
      const inTime = r.clock_in_at ? r.clock_in_at.slice(11, 16) : '-';
      const outTime = r.clock_out_at ? r.clock_out_at.slice(11, 16) : '-';
      const dur = r.work_minutes ? `${Math.floor(r.work_minutes / 60)}j ${r.work_minutes % 60}m` : '-';
      const selfieSrc = r.clock_in_selfie && window.AbsenDemo ? window.AbsenDemo.resolveSelfie(r.clock_in_selfie) : '';
      const selfieHtml = selfieSrc
        ? `<img src="${selfieSrc}" class="selfie-thumb" alt="Selfie" />`
        : '';
      return `
        <div class="item-card">
          <div class="item-top">
            <span class="item-date">${r.work_date}</span>
            <span class="badge ${r.status}">${r.status}</span>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div class="item-meta">
                <span>Masuk: <strong>${inTime}</strong></span>
                <span>Pulang: <strong>${outTime}</strong></span>
                <span>Durasi: <strong>${dur}</strong></span>
              </div>
              <div class="item-meta" style="margin-top:4px;">
                <span>${r.is_wfh ? 'WFH / Dinas Luar' : (r.office_name || 'Kantor')}</span>
                ${r.late_minutes > 0 ? `<span style="color:#d97706;">Telat ${r.late_minutes}m</span>` : ''}
              </div>
            </div>
            ${selfieHtml}
          </div>
          ${r.clock_in_note ? `<div class="item-note">${escapeHtml(r.clock_in_note)}</div>` : ''}
        </div>
      `;
    })
    .join('');
}

async function loadLeaves() {
  const res = await fetch('/api/mobile/leaves');
  const data = await res.json();
  const list = document.getElementById('leaveList');
  if (!data.leaves || data.leaves.length === 0) {
    list.innerHTML = '<div class="empty-state">Belum ada pengajuan cuti atau izin.</div>';
    return;
  }
  const statusMap = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' };
  list.innerHTML = data.leaves
    .map(
      (l) => `
      <div class="item-card">
        <div class="item-top">
          <span class="item-date" style="text-transform:capitalize;">${l.leave_type} (${l.total_days} hari)</span>
          <span class="badge ${l.status}">${statusMap[l.status] || l.status}</span>
        </div>
        <div class="item-meta">
          <span>${l.start_date} s/d ${l.end_date}</span>
        </div>
        <div class="item-note">${escapeHtml(l.reason)}</div>
        ${l.review_note ? `<div class="item-meta" style="margin-top:6px;">Catatan HRD: <strong>${escapeHtml(l.review_note)}</strong></div>` : ''}
      </div>
    `
    )
    .join('');
}

document.getElementById('leaveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('leaveSubmitBtn');
  btn.disabled = true;
  btn.textContent = 'Mengirim...';
  try {
    const res = await fetch('/api/mobile/leaves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        leave_type: document.getElementById('leaveType').value,
        start_date: document.getElementById('leaveStart').value,
        end_date: document.getElementById('leaveEnd').value,
        reason: document.getElementById('leaveReason').value.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Gagal mengirim pengajuan.', 'err');
    } else {
      showToast(data.message);
      document.getElementById('leaveForm').reset();
      await loadLeaves();
      await loadDashboard();
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kirim Pengajuan ke HRD';
  }
});

function switchTab(tabName) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
  document.getElementById(`tab-${tabName}`).classList.add('active');
  document.querySelector(`.nav-item[data-tab="${tabName}"]`).classList.add('active');

  if (tabName === 'riwayat') loadHistory();
  if (tabName === 'cuti') loadLeaves();
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = './index.html';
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

document.getElementById('historyMonth').addEventListener('change', loadHistory);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredPrompt = e;
  const btn = document.getElementById('installPwaBtn');
  btn.classList.remove('hidden');
  btn.onclick = async () => {
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    btn.classList.add('hidden');
    state.deferredPrompt = null;
  };
});

// Service worker disabled in embedded static demo mode so it doesn't override root portfolio scope.

// Init
updateClock();
setInterval(updateClock, 1000);
const todayIso = new Date().toISOString().slice(0, 10);
document.getElementById('leaveStart').value = todayIso;
document.getElementById('leaveEnd').value = todayIso;
document.getElementById('historyMonth').value = todayIso.slice(0, 7);
loadDashboard();
refreshGPS();
