/* ==========================================================================
   AbsenKu Static Demo Adapter (localStorage + fetch interceptor)
   Memungkinkan AbsenKu berjalan 100% statis di Vercel / GitHub Pages / lokal
   persis seperti 3 proyek demo lainnya, tanpa mengubah backend Python asli
   di webs/Absen/.
   ========================================================================== */
(function () {
  'use strict';

  const DB_KEY = 'absenku_demo_db_v1';
  const SESSION_KEY = 'absenku_demo_session_v1';
  const SELFIE_KEY = 'absenku_demo_selfies_v1';

  const originalFetch = window.fetch.bind(window);

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function formatLocalDate(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function formatLocalIso(d) {
    return `${formatLocalDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function parseIsoDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(dateObj, days) {
    const d = new Date(dateObj.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function haversineDistanceM(lat1, lon1, lat2, lon2) {
    const r = 6371000.0;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const phi1 = toRad(Number(lat1));
    const phi2 = toRad(Number(lat2));
    const dphi = toRad(Number(lat2) - Number(lat1));
    const dlambda = toRad(Number(lon2) - Number(lon1));
    const a =
      Math.sin(dphi / 2) ** 2 +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(dlambda / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(r * c * 10) / 10;
  }

  function computeLateMinutes(clockInDt, shiftStartStr, graceMinutes) {
    const [hh, mm] = (shiftStartStr || '08:30').split(':').map(Number);
    const shiftStart = new Date(clockInDt.getTime());
    shiftStart.setHours(hh, mm, 0, 0);
    const diffSeconds = (clockInDt.getTime() - shiftStart.getTime()) / 1000;
    const rawLate = Math.max(0, Math.floor(diffSeconds / 60));
    if (rawLate > Number(graceMinutes ?? 15)) {
      return { status: 'terlambat', late_minutes: rawLate };
    }
    return { status: 'hadir', late_minutes: 0 };
  }

  function createSeedDb() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const nowIso = formatLocalIso(now);

    const shifts = [
      { id: 1, name: 'Shift Reguler (Pagi)', start_time: '08:30', end_time: '17:30', grace_minutes: 15, work_days: 'Senin-Jumat', is_active: 1, created_at: nowIso },
      { id: 2, name: 'Shift Siang', start_time: '13:00', end_time: '21:00', grace_minutes: 15, work_days: 'Senin-Sabtu', is_active: 1, created_at: nowIso },
      { id: 3, name: 'Shift Operasional Awal', start_time: '07:00', end_time: '16:00', grace_minutes: 10, work_days: 'Senin-Jumat', is_active: 1, created_at: nowIso },
    ];

    const offices = [
      { id: 1, name: 'Kantor Pusat Jakarta', address: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan', latitude: -6.2246, longitude: 106.8095, radius_meters: 200, is_active: 1, created_at: nowIso },
      { id: 2, name: 'Cabang Teknologi Bandung', address: 'Jl. Dago No. 102, Bandung', latitude: -6.8904, longitude: 107.6108, radius_meters: 150, is_active: 1, created_at: nowIso },
    ];

    const users = [
      { id: 1, employee_code: 'HRD-001', full_name: 'Rina Kusuma', email: 'hrd@perusahaan.id', phone: '081210001001', password: 'hrd12345', role: 'hrd', department: 'Human Resources', position: 'HRD Manager', shift_id: 1, office_id: 1, annual_leave_quota: 12, is_active: 1, created_at: nowIso },
      { id: 2, employee_code: 'EMP-001', full_name: 'Budi Santoso', email: 'budi@perusahaan.id', phone: '081210002001', password: 'karyawan123', role: 'employee', department: 'Engineering', position: 'Software Engineer', shift_id: 1, office_id: 1, annual_leave_quota: 12, is_active: 1, created_at: nowIso },
      { id: 3, employee_code: 'EMP-002', full_name: 'Siti Nurhaliza', email: 'siti@perusahaan.id', phone: '081210002002', password: 'karyawan123', role: 'employee', department: 'Product & Design', position: 'UI/UX Designer', shift_id: 1, office_id: 1, annual_leave_quota: 12, is_active: 1, created_at: nowIso },
      { id: 4, employee_code: 'EMP-003', full_name: 'Andi Pratama', email: 'andi@perusahaan.id', phone: '081210002003', password: 'karyawan123', role: 'employee', department: 'Finance', position: 'Finance Analyst', shift_id: 1, office_id: 1, annual_leave_quota: 12, is_active: 1, created_at: nowIso },
      { id: 5, employee_code: 'EMP-004', full_name: 'Dewi Lestari', email: 'dewi@perusahaan.id', phone: '081210002004', password: 'karyawan123', role: 'employee', department: 'Marketing', position: 'Digital Marketer', shift_id: 2, office_id: 1, annual_leave_quota: 12, is_active: 1, created_at: nowIso },
      { id: 6, employee_code: 'EMP-005', full_name: 'Reza Mahendra', email: 'reza@perusahaan.id', phone: '081210002005', password: 'karyawan123', role: 'employee', department: 'Engineering', position: 'Backend Developer', shift_id: 1, office_id: 2, annual_leave_quota: 12, is_active: 1, created_at: nowIso },
      { id: 7, employee_code: 'EMP-006', full_name: 'Nadia Putri', email: 'nadia@perusahaan.id', phone: '081210002006', password: 'karyawan123', role: 'employee', department: 'Operasional', position: 'Operations Lead', shift_id: 3, office_id: 1, annual_leave_quota: 12, is_active: 1, created_at: nowIso },
    ];

    const patterns = [
      [2, 5, '08:22', '17:35', 'hadir', 0, 553, 0],
      [3, 5, '08:49', '17:45', 'terlambat', 19, 536, 0],
      [4, 5, '08:28', '17:30', 'hadir', 0, 542, 0],
      [5, 5, '12:55', '21:05', 'hadir', 0, 490, 0],
      [2, 4, '08:20', '17:40', 'hadir', 0, 560, 0],
      [3, 4, '08:25', '17:32', 'hadir', 0, 547, 0],
      [4, 4, '09:05', '18:00', 'terlambat', 35, 535, 0],
      [6, 4, '08:15', '17:30', 'hadir', 0, 555, 1],
      [2, 3, '08:29', '17:38', 'hadir', 0, 549, 0],
      [3, 3, '08:26', '17:35', 'hadir', 0, 549, 0],
      [5, 3, '13:25', '21:10', 'terlambat', 25, 465, 0],
      [7, 3, '06:58', '16:05', 'hadir', 0, 547, 0],
      [2, 2, '08:27', '17:42', 'hadir', 0, 555, 0],
      [3, 2, '08:29', '17:30', 'hadir', 0, 541, 0],
      [4, 2, '08:24', '17:31', 'hadir', 0, 547, 0],
      [6, 2, '08:52', '17:55', 'terlambat', 22, 543, 0],
      [2, 1, '08:25', '17:33', 'hadir', 0, 548, 0],
      [3, 1, '08:21', '17:36', 'hadir', 0, 555, 0],
      [4, 1, '08:29', '17:31', 'hadir', 0, 542, 0],
      [7, 1, '07:02', '16:10', 'hadir', 0, 548, 0],
      // Hari ini (Budi sengaja belum absen agar bisa langsung dicoba)
      [3, 0, '08:24', null, 'hadir', 0, 0, 0],
      [4, 0, '08:56', null, 'terlambat', 26, 0, 0],
      [6, 0, '08:28', null, 'hadir', 0, 0, 1],
    ];

    const attendance = patterns.map(([uid, daysAgo, inT, outT, status, lateM, workM, isWfh], idx) => {
      const dStr = formatLocalDate(addDays(today, -daysAgo));
      const inIso = `${dStr}T${inT}:00`;
      const outIso = outT ? `${dStr}T${outT}:00` : null;
      const dist = isWfh ? 1850.0 : 32.5;
      const within = isWfh ? 0 : 1;
      return {
        id: idx + 1,
        user_id: uid,
        work_date: dStr,
        shift_id: 1,
        office_id: 1,
        clock_in_at: inIso,
        clock_in_lat: -6.2247,
        clock_in_lng: 106.8096,
        clock_in_distance_m: dist,
        clock_in_within_radius: within,
        clock_in_selfie: null,
        clock_in_note: isWfh ? 'WFH terjadwal' : 'Absen masuk di area kantor',
        clock_out_at: outIso,
        clock_out_lat: outIso ? -6.2247 : null,
        clock_out_lng: outIso ? 106.8096 : null,
        clock_out_distance_m: outIso ? dist : null,
        clock_out_within_radius: outIso ? within : null,
        clock_out_selfie: null,
        clock_out_note: '',
        status,
        late_minutes: lateM,
        work_minutes: workM,
        is_wfh: isWfh,
        updated_by: null,
        created_at: inIso,
      };
    });

    const tomorrow = formatLocalDate(addDays(today, 1));
    const nextWeek = formatLocalDate(addDays(today, 5));
    const nextWeekEnd = formatLocalDate(addDays(today, 6));
    const lastWeek = formatLocalDate(addDays(today, -6));

    const leaves = [
      { id: 1, user_id: 5, leave_type: 'cuti', start_date: nextWeek, end_date: nextWeekEnd, total_days: 2, reason: 'Keperluan acara keluarga di luar kota', status: 'pending', reviewed_by: null, review_note: '', reviewed_at: null, created_at: nowIso },
      { id: 2, user_id: 7, leave_type: 'izin', start_date: tomorrow, end_date: tomorrow, total_days: 1, reason: 'Mengurus perpanjangan SIM dan administrasi', status: 'pending', reviewed_by: null, review_note: '', reviewed_at: null, created_at: nowIso },
      { id: 3, user_id: 2, leave_type: 'sakit', start_date: lastWeek, end_date: lastWeek, total_days: 1, reason: 'Demam ringan, istirahat di rumah', status: 'approved', reviewed_by: 1, review_note: 'Semoga lekas sembuh', reviewed_at: `${lastWeek}T09:15:00`, created_at: `${lastWeek}T08:00:00` },
    ];

    return {
      shifts,
      offices,
      users,
      attendance,
      leaves,
      seq: {
        shifts: shifts.length + 1,
        offices: offices.length + 1,
        users: users.length + 1,
        attendance: attendance.length + 1,
        leaves: leaves.length + 1,
      },
    };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const seed = createSeedDb();
    saveDb(seed);
    return seed;
  }

  function saveDb(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {}
  }

  function loadSelfies() {
    try {
      const raw = localStorage.getItem(SELFIE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  }

  function saveSelfie(dataUrl, userId, kind) {
    if (!dataUrl) return null;
    const stamp = Date.now();
    const filename = `u${userId}_${kind}_${stamp}_${Math.random().toString(36).slice(2, 8)}.jpg`;
    const map = loadSelfies();
    map[filename] = dataUrl;
    try {
      localStorage.setItem(SELFIE_KEY, JSON.stringify(map));
    } catch (e) {
      // If quota exceeded, keep only the 4 most recent selfies
      const keys = Object.keys(map).slice(-4);
      const trimmed = {};
      keys.forEach((k) => { trimmed[k] = map[k]; });
      trimmed[filename] = dataUrl;
      try {
        localStorage.setItem(SELFIE_KEY, JSON.stringify(trimmed));
      } catch (err) {}
    }
    return filename;
  }

  function resolveSelfie(filename) {
    if (!filename) return '';
    if (filename.startsWith('data:')) return filename;
    const map = loadSelfies();
    return map[filename] || '';
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  function setSession(userId, role) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ user_id: userId, role }));
    } catch (e) {}
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function hydrateUser(db, userRow) {
    if (!userRow) return null;
    const shift = db.shifts.find((s) => s.id === userRow.shift_id) || {};
    const office = db.offices.find((o) => o.id === userRow.office_id) || {};
    const { password, ...safe } = userRow;
    return {
      ...safe,
      shift_name: shift.name || null,
      shift_start: shift.start_time || null,
      shift_end: shift.end_time || null,
      grace_minutes: shift.grace_minutes ?? 15,
      work_days: shift.work_days || 'Senin-Jumat',
      office_name: office.name || null,
      office_address: office.address || null,
      office_lat: office.latitude ?? null,
      office_lng: office.longitude ?? null,
      office_radius: office.radius_meters ?? 150,
    };
  }

  function getCurrentUser(dbArg) {
    const sess = getSession();
    if (!sess || !sess.user_id) return null;
    const db = dbArg || loadDb();
    const row = db.users.find((u) => u.id === sess.user_id && u.is_active === 1);
    return row ? hydrateUser(db, row) : null;
  }

  function jsonRes(body, status = 200) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  function requireLogin(db) {
    const user = getCurrentUser(db);
    if (!user) return { error: jsonRes({ error: 'Silakan login terlebih dahulu.' }, 401) };
    return { user };
  }

  function requireHrd(db) {
    const check = requireLogin(db);
    if (check.error) return check;
    if (check.user.role !== 'hrd') {
      return { error: jsonRes({ error: 'Akses ditolak. Khusus admin HRD.' }, 403) };
    }
    return check;
  }

  function evaluateGeofence(user, lat, lng) {
    if (lat == null || lng == null) return { office_id: null, dist_m: null, within: 0 };
    if (user.office_lat != null && user.office_lng != null) {
      const dist = haversineDistanceM(lat, lng, user.office_lat, user.office_lng);
      const radius = user.office_radius || 150;
      return { office_id: user.office_id, dist_m: dist, within: dist <= radius ? 1 : 0 };
    }
    return { office_id: null, dist_m: null, within: 1 };
  }

  function enrichAttendance(db, row) {
    const emp = db.users.find((u) => u.id === row.user_id) || {};
    const shift = db.shifts.find((s) => s.id === row.shift_id) || {};
    const office = db.offices.find((o) => o.id === row.office_id) || {};
    return {
      ...row,
      employee_code: emp.employee_code || '-',
      full_name: emp.full_name || '-',
      department: emp.department || '-',
      position: emp.position || '-',
      shift_name: shift.name || null,
      office_name: office.name || null,
    };
  }

  function enrichLeave(db, row) {
    const emp = db.users.find((u) => u.id === row.user_id) || {};
    const rev = row.reviewed_by ? db.users.find((u) => u.id === row.reviewed_by) : null;
    return {
      ...row,
      employee_code: emp.employee_code || '-',
      full_name: emp.full_name || '-',
      department: emp.department || '-',
      position: emp.position || '-',
      reviewer_name: rev ? rev.full_name : null,
    };
  }

  async function handleApi(urlObj, init) {
    const method = (init.method || 'GET').toUpperCase();
    const path = urlObj.pathname;
    const params = urlObj.searchParams;
    let body = {};
    if (init.body && typeof init.body === 'string') {
      try { body = JSON.parse(init.body); } catch (e) {}
    }

    const db = loadDb();
    const now = new Date();
    const todayStr = formatLocalDate(now);

    // AUTH
    if (path === '/api/auth/login' && method === 'POST') {
      const email = (body.email || '').trim().toLowerCase();
      const password = body.password || '';
      if (!email || !password) return jsonRes({ error: 'Email dan kata sandi wajib diisi.' }, 400);
      const userRow = db.users.find(
        (u) => u.email.toLowerCase() === email || u.employee_code.toLowerCase() === email
      );
      if (!userRow || userRow.password !== password) {
        return jsonRes({ error: 'Email/NIP atau kata sandi salah.' }, 401);
      }
      if (!userRow.is_active) {
        return jsonRes({ error: 'Akun Anda dinonaktifkan. Hubungi HRD.' }, 403);
      }
      setSession(userRow.id, userRow.role);
      const loaded = hydrateUser(db, userRow);
      return jsonRes({
        message: 'Login berhasil.',
        user: loaded,
        redirect: userRow.role === 'hrd' ? './admin.html' : './mobile.html',
      });
    }

    if (path === '/api/auth/logout' && method === 'POST') {
      clearSession();
      return jsonRes({ message: 'Logout berhasil.', redirect: './index.html' });
    }

    if (path === '/api/auth/me' && method === 'GET') {
      const user = getCurrentUser(db);
      if (!user) return jsonRes({ error: 'Belum login.' }, 401);
      return jsonRes({ user });
    }

    // MOBILE
    if (path === '/api/mobile/dashboard' && method === 'GET') {
      const auth = requireLogin(db);
      if (auth.error) return auth.error;
      const user = auth.user;
      const monthPrefix = todayStr.slice(0, 7);
      const todayRecord = db.attendance.find((r) => r.user_id === user.id && r.work_date === todayStr) || null;
      const monthRows = db.attendance.filter((r) => r.user_id === user.id && r.work_date.startsWith(monthPrefix));
      const monthly_stats = {
        hadir: monthRows.filter((r) => r.status === 'hadir' || r.status === 'terlambat').length,
        tepat_waktu: monthRows.filter((r) => r.status === 'hadir').length,
        terlambat: monthRows.filter((r) => r.status === 'terlambat').length,
        total_menit_kerja: monthRows.reduce((acc, r) => acc + (r.work_minutes || 0), 0),
      };
      const yearPrefix = todayStr.slice(0, 4);
      const leave_used = db.leaves
        .filter((l) => l.user_id === user.id && l.leave_type === 'cuti' && l.status === 'approved' && l.start_date.startsWith(yearPrefix))
        .reduce((acc, l) => acc + (l.total_days || 0), 0);
      const pending_leaves = db.leaves.filter((l) => l.user_id === user.id && l.status === 'pending').length;
      const offices = db.offices.filter((o) => o.is_active === 1);
      return jsonRes({
        user,
        today_date: todayStr,
        today_record: todayRecord,
        monthly_stats,
        leave_balance: Math.max(0, (user.annual_leave_quota || 12) - leave_used),
        leave_used,
        pending_leaves,
        offices,
      });
    }

    if (path === '/api/mobile/clock-in' && method === 'POST') {
      const auth = requireLogin(db);
      if (auth.error) return auth.error;
      const user = auth.user;
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      const isWfh = body.is_wfh ? 1 : 0;
      const note = (body.note || '').trim().slice(0, 300);

      if (body.lat == null || body.lng == null || Number.isNaN(lat) || Number.isNaN(lng)) {
        return jsonRes({ error: 'Lokasi GPS diperlukan untuk melakukan absen masuk.' }, 400);
      }
      if (!body.selfie_data) {
        return jsonRes({ error: 'Foto selfie wajib diambil saat absen masuk.' }, 400);
      }
      const existing = db.attendance.find((r) => r.user_id === user.id && r.work_date === todayStr);
      if (existing && existing.clock_in_at) {
        return jsonRes({ error: 'Anda sudah melakukan absen masuk hari ini.' }, 409);
      }
      const geo = evaluateGeofence(user, lat, lng);
      if (!isWfh && !geo.within) {
        const radius = user.office_radius || 150;
        return jsonRes({
          error: `Anda berada di luar radius kantor (${geo.dist_m.toFixed(0)} m dari ${user.office_name}, batas ${radius} m). Aktifkan mode WFH / Dinas Luar jika bekerja di luar kantor.`,
          distance_m: geo.dist_m,
          radius_m: radius,
          within_radius: false,
        }, 400);
      }
      const selfieFile = saveSelfie(body.selfie_data, user.id, 'in');
      const lateRes = computeLateMinutes(now, user.shift_start || '08:30', user.grace_minutes ?? 15);
      const clockInIso = formatLocalIso(now);
      const rec = {
        id: db.seq.attendance++,
        user_id: user.id,
        work_date: todayStr,
        shift_id: user.shift_id,
        office_id: geo.office_id,
        clock_in_at: clockInIso,
        clock_in_lat: lat,
        clock_in_lng: lng,
        clock_in_distance_m: geo.dist_m,
        clock_in_within_radius: geo.within,
        clock_in_selfie: selfieFile,
        clock_in_note: note,
        clock_out_at: null,
        clock_out_lat: null,
        clock_out_lng: null,
        clock_out_distance_m: null,
        clock_out_within_radius: null,
        clock_out_selfie: null,
        clock_out_note: '',
        status: lateRes.status,
        late_minutes: lateRes.late_minutes,
        work_minutes: 0,
        is_wfh: isWfh,
        updated_by: null,
        created_at: clockInIso,
      };
      db.attendance.push(rec);
      saveDb(db);
      const msg = lateRes.late_minutes > 0
        ? `Absen masuk berhasil (${lateRes.status.toUpperCase()}, terlambat ${lateRes.late_minutes} menit).`
        : 'Absen masuk berhasil tepat waktu!';
      return jsonRes({ message: msg, record: rec }, 201);
    }

    if (path === '/api/mobile/clock-out' && method === 'POST') {
      const auth = requireLogin(db);
      if (auth.error) return auth.error;
      const user = auth.user;
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      if (body.lat == null || body.lng == null || Number.isNaN(lat) || Number.isNaN(lng)) {
        return jsonRes({ error: 'Lokasi GPS diperlukan untuk absen pulang.' }, 400);
      }
      const rec = db.attendance.find((r) => r.user_id === user.id && r.work_date === todayStr);
      if (!rec || !rec.clock_in_at) {
        return jsonRes({ error: 'Anda belum melakukan absen masuk hari ini.' }, 400);
      }
      if (rec.clock_out_at) {
        return jsonRes({ error: 'Anda sudah melakukan absen pulang hari ini.' }, 409);
      }
      const geo = evaluateGeofence(user, lat, lng);
      const selfieFile = body.selfie_data ? saveSelfie(body.selfie_data, user.id, 'out') : null;
      const inDt = new Date(rec.clock_in_at);
      const workMinutes = Math.max(0, Math.floor((now.getTime() - inDt.getTime()) / 60000));
      rec.clock_out_at = formatLocalIso(now);
      rec.clock_out_lat = lat;
      rec.clock_out_lng = lng;
      rec.clock_out_distance_m = geo.dist_m;
      rec.clock_out_within_radius = geo.within;
      rec.clock_out_selfie = selfieFile;
      rec.clock_out_note = (body.note || '').trim().slice(0, 300);
      rec.work_minutes = workMinutes;
      saveDb(db);
      const hrs = Math.floor(workMinutes / 60);
      const mins = workMinutes % 60;
      return jsonRes({ message: `Absen pulang tercatat! Durasi kerja: ${hrs} jam ${mins} menit.`, record: rec });
    }

    if (path === '/api/mobile/attendance' && method === 'GET') {
      const auth = requireLogin(db);
      if (auth.error) return auth.error;
      const month = (params.get('month') || todayStr.slice(0, 7)).trim();
      const records = db.attendance
        .filter((r) => r.user_id === auth.user.id && r.work_date.startsWith(month))
        .sort((a, b) => b.work_date.localeCompare(a.work_date))
        .map((r) => enrichAttendance(db, r));
      return jsonRes({ month, records });
    }

    if (path === '/api/mobile/leaves' && method === 'GET') {
      const auth = requireLogin(db);
      if (auth.error) return auth.error;
      const leaves = db.leaves
        .filter((l) => l.user_id === auth.user.id)
        .sort((a, b) => b.id - a.id)
        .map((l) => enrichLeave(db, l));
      return jsonRes({ leaves });
    }

    if (path === '/api/mobile/leaves' && method === 'POST') {
      const auth = requireLogin(db);
      if (auth.error) return auth.error;
      const leaveType = (body.leave_type || '').trim().toLowerCase();
      const startStr = (body.start_date || '').trim();
      const endStr = (body.end_date || '').trim();
      const reason = (body.reason || '').trim();
      if (!['cuti', 'izin', 'sakit'].includes(leaveType)) {
        return jsonRes({ error: 'Jenis pengajuan harus cuti, izin, atau sakit.' }, 400);
      }
      if (!startStr || !endStr || !reason) {
        return jsonRes({ error: 'Tanggal mulai, tanggal selesai, dan alasan wajib diisi.' }, 400);
      }
      const sD = parseIsoDate(startStr);
      const eD = parseIsoDate(endStr);
      if (eD < sD) return jsonRes({ error: 'Tanggal selesai tidak boleh sebelum tanggal mulai.' }, 400);
      const totalDays = Math.round((eD - sD) / 86400000) + 1;
      if (totalDays > 30) return jsonRes({ error: 'Pengajuan maksimal 30 hari per formulir.' }, 400);
      const leave = {
        id: db.seq.leaves++,
        user_id: auth.user.id,
        leave_type: leaveType,
        start_date: startStr,
        end_date: endStr,
        total_days: totalDays,
        reason: reason.slice(0, 500),
        status: 'pending',
        reviewed_by: null,
        review_note: '',
        reviewed_at: null,
        created_at: formatLocalIso(now),
      };
      db.leaves.push(leave);
      saveDb(db);
      return jsonRes({ message: `Pengajuan ${leaveType} (${totalDays} hari) berhasil dikirim ke HRD.`, leave }, 201);
    }

    // ADMIN
    if (path === '/api/admin/overview' && method === 'GET') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const activeEmployees = db.users.filter((u) => u.is_active === 1 && u.role === 'employee');
      const todayRows = db.attendance
        .filter((r) => r.work_date === todayStr)
        .sort((a, b) => (b.clock_in_at || '').localeCompare(a.clock_in_at || ''))
        .map((r) => enrichAttendance(db, r));

      const hadir = todayRows.filter((r) => r.status === 'hadir' || r.status === 'terlambat').length;
      const tepat_waktu = todayRows.filter((r) => r.status === 'hadir').length;
      const terlambat = todayRows.filter((r) => r.status === 'terlambat').length;
      const wfh = todayRows.filter((r) => r.is_wfh).length;

      const leaveUserSet = new Set(
        db.leaves
          .filter((l) => l.status === 'approved' && l.start_date <= todayStr && l.end_date >= todayStr)
          .map((l) => l.user_id)
      );
      const cuti_izin = leaveUserSet.size;
      const pending_leaves = db.leaves.filter((l) => l.status === 'pending').length;
      const belum_absen = Math.max(0, activeEmployees.length - hadir - cuti_izin);

      const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      const weekly_trend = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), -i);
        const dStr = formatLocalDate(d);
        const dayRows = db.attendance.filter((r) => r.work_date === dStr);
        weekly_trend.push({
          date: dStr,
          label: `${dayNames[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
          tepat_waktu: dayRows.filter((r) => r.status === 'hadir').length,
          terlambat: dayRows.filter((r) => r.status === 'terlambat').length,
        });
      }

      const deptMap = {};
      activeEmployees.forEach((emp) => {
        if (!deptMap[emp.department]) deptMap[emp.department] = { department: emp.department, total: 0, hadir: 0 };
        deptMap[emp.department].total++;
        if (todayRows.some((r) => r.user_id === emp.id && (r.status === 'hadir' || r.status === 'terlambat'))) {
          deptMap[emp.department].hadir++;
        }
      });
      const departments = Object.values(deptMap).sort((a, b) => a.department.localeCompare(b.department));

      return jsonRes({
        today_date: todayStr,
        kpis: {
          total_employees: activeEmployees.length,
          hadir,
          tepat_waktu,
          terlambat,
          wfh,
          cuti_izin,
          belum_absen,
          pending_leaves,
        },
        weekly_trend,
        departments,
        today_feed: todayRows,
      });
    }

    if (path === '/api/admin/employees' && method === 'GET') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const q = (params.get('q') || '').trim().toLowerCase();
      const dept = (params.get('department') || '').trim();
      const employees = db.users
        .filter((u) => {
          if (dept && u.department !== dept) return false;
          if (q && !(u.full_name.toLowerCase().includes(q) || u.employee_code.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))) {
            return false;
          }
          return true;
        })
        .sort((a, b) => (a.role === b.role ? a.employee_code.localeCompare(b.employee_code) : b.role.localeCompare(a.role)))
        .map((u) => hydrateUser(db, u));
      return jsonRes({ employees });
    }

    if (path === '/api/admin/employees' && method === 'POST') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const code = (body.employee_code || '').trim().toUpperCase();
      const full_name = (body.full_name || '').trim();
      const email = (body.email || '').trim().toLowerCase();
      if (!code || !full_name || !email) {
        return jsonRes({ error: 'NIP/Kode, nama lengkap, dan email wajib diisi.' }, 400);
      }
      if (db.users.some((u) => u.email.toLowerCase() === email || u.employee_code.toUpperCase() === code)) {
        return jsonRes({ error: 'Email atau kode karyawan sudah terdaftar.' }, 409);
      }
      const created = {
        id: db.seq.users++,
        employee_code: code,
        full_name,
        email,
        phone: (body.phone || '').trim(),
        password: body.password || 'karyawan123',
        role: body.role === 'hrd' ? 'hrd' : 'employee',
        department: (body.department || 'Operasional').trim(),
        position: (body.position || 'Staff').trim(),
        shift_id: Number(body.shift_id || 1),
        office_id: Number(body.office_id || 1),
        annual_leave_quota: Number(body.annual_leave_quota || 12),
        is_active: 1,
        created_at: formatLocalIso(now),
      };
      db.users.push(created);
      saveDb(db);
      return jsonRes({ message: 'Karyawan berhasil ditambahkan.', employee: hydrateUser(db, created) }, 201);
    }

    const empMatch = path.match(/^\/api\/admin\/employees\/(\d+)$/);
    if (empMatch) {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const empId = Number(empMatch[1]);
      const emp = db.users.find((u) => u.id === empId);
      if (!emp) return jsonRes({ error: 'Karyawan tidak ditemukan.' }, 404);
      if (method === 'DELETE') {
        if (emp.id === auth.user.id) return jsonRes({ error: 'Tidak dapat menonaktifkan akun Anda sendiri.' }, 400);
        emp.is_active = 0;
        saveDb(db);
        return jsonRes({ message: `Karyawan ${emp.full_name} dinonaktifkan.` });
      }
      if (method === 'PUT') {
        if (body.full_name) emp.full_name = body.full_name.trim();
        if (body.phone != null) emp.phone = String(body.phone).trim();
        if (body.role === 'hrd' || body.role === 'employee') emp.role = body.role;
        if (body.department) emp.department = body.department.trim();
        if (body.position) emp.position = body.position.trim();
        if (body.shift_id != null) emp.shift_id = Number(body.shift_id);
        if (body.office_id != null) emp.office_id = Number(body.office_id);
        if (body.annual_leave_quota != null) emp.annual_leave_quota = Number(body.annual_leave_quota);
        if (body.is_active != null) emp.is_active = Number(body.is_active);
        if (body.new_password) emp.password = body.new_password;
        saveDb(db);
        return jsonRes({ message: 'Data karyawan berhasil diperbarui.' });
      }
    }

    if (path === '/api/admin/attendance' && method === 'GET') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const start = (params.get('start_date') || formatLocalDate(addDays(now, -7))).trim();
      const end = (params.get('end_date') || todayStr).trim();
      const dept = (params.get('department') || '').trim();
      const status = (params.get('status') || '').trim();
      const q = (params.get('q') || '').trim().toLowerCase();
      const records = db.attendance
        .filter((r) => r.work_date >= start && r.work_date <= end)
        .map((r) => enrichAttendance(db, r))
        .filter((r) => {
          if (dept && r.department !== dept) return false;
          if (status && r.status !== status) return false;
          if (q && !(r.full_name.toLowerCase().includes(q) || r.employee_code.toLowerCase().includes(q))) return false;
          return true;
        })
        .sort((a, b) => (b.work_date === a.work_date ? (b.clock_in_at || '').localeCompare(a.clock_in_at || '') : b.work_date.localeCompare(a.work_date)));
      return jsonRes({ records, start_date: start, end_date: end });
    }

    const attMatch = path.match(/^\/api\/admin\/attendance\/(\d+)$/);
    if (attMatch && method === 'PATCH') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const rec = db.attendance.find((r) => r.id === Number(attMatch[1]));
      if (!rec) return jsonRes({ error: 'Catatan absensi tidak ditemukan.' }, 404);
      if (!['hadir', 'terlambat', 'izin', 'sakit', 'cuti', 'alpha'].includes(body.status)) {
        return jsonRes({ error: 'Status absensi tidak valid.' }, 400);
      }
      rec.status = body.status;
      if (body.late_minutes != null) rec.late_minutes = Math.max(0, Number(body.late_minutes));
      if (body.clock_in_note != null) rec.clock_in_note = String(body.clock_in_note).trim();
      rec.updated_by = auth.user.id;
      saveDb(db);
      return jsonRes({ message: 'Status absensi diperbarui oleh HRD.' });
    }

    if (path === '/api/admin/leaves' && method === 'GET') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const status = (params.get('status') || '').trim();
      const leaves = db.leaves
        .filter((l) => !status || l.status === status)
        .sort((a, b) => {
          const ap = a.status === 'pending' ? 0 : 1;
          const bp = b.status === 'pending' ? 0 : 1;
          if (ap !== bp) return ap - bp;
          return (b.created_at || '').localeCompare(a.created_at || '');
        })
        .map((l) => enrichLeave(db, l));
      return jsonRes({ leaves });
    }

    const leaveDecMatch = path.match(/^\/api\/admin\/leaves\/(\d+)\/decision$/);
    if (leaveDecMatch && method === 'POST') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const leave = db.leaves.find((l) => l.id === Number(leaveDecMatch[1]));
      if (!leave) return jsonRes({ error: 'Pengajuan cuti/izin tidak ditemukan.' }, 404);
      const decision = (body.decision || '').trim().toLowerCase();
      if (!['approved', 'rejected'].includes(decision)) {
        return jsonRes({ error: "Keputusan harus 'approved' atau 'rejected'." }, 400);
      }
      leave.status = decision;
      leave.reviewed_by = auth.user.id;
      leave.review_note = (body.review_note || '').trim().slice(0, 300);
      leave.reviewed_at = formatLocalIso(now);

      if (decision === 'approved') {
        const emp = db.users.find((u) => u.id === leave.user_id);
        let curD = parseIsoDate(leave.start_date);
        const endD = parseIsoDate(leave.end_date);
        while (curD <= endD) {
          const dStr = formatLocalDate(curD);
          if (!db.attendance.some((r) => r.user_id === leave.user_id && r.work_date === dStr)) {
            db.attendance.push({
              id: db.seq.attendance++,
              user_id: leave.user_id,
              work_date: dStr,
              shift_id: emp ? emp.shift_id : null,
              office_id: emp ? emp.office_id : null,
              clock_in_at: null,
              clock_in_lat: null,
              clock_in_lng: null,
              clock_in_distance_m: null,
              clock_in_within_radius: 1,
              clock_in_selfie: null,
              clock_in_note: `${leave.leave_type[0].toUpperCase() + leave.leave_type.slice(1)} disetujui: ${leave.reason}`,
              clock_out_at: null,
              clock_out_lat: null,
              clock_out_lng: null,
              clock_out_distance_m: null,
              clock_out_within_radius: 1,
              clock_out_selfie: null,
              clock_out_note: '',
              status: leave.leave_type,
              late_minutes: 0,
              work_minutes: 0,
              is_wfh: 0,
              updated_by: auth.user.id,
              created_at: formatLocalIso(now),
            });
          }
          curD = addDays(curD, 1);
        }
      }
      saveDb(db);
      return jsonRes({ message: `Pengajuan berhasil ${decision === 'approved' ? 'disetujui' : 'ditolak'}.` });
    }

    if (path === '/api/admin/shifts' && method === 'GET') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      return jsonRes({ shifts: [...db.shifts].sort((a, b) => a.id - b.id) });
    }

    if (path === '/api/admin/shifts' && method === 'POST') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const name = (body.name || '').trim();
      if (!name || !body.start_time || !body.end_time) {
        return jsonRes({ error: 'Nama shift, jam masuk, dan jam pulang wajib diisi.' }, 400);
      }
      const created = {
        id: db.seq.shifts++,
        name,
        start_time: body.start_time.trim(),
        end_time: body.end_time.trim(),
        grace_minutes: Number(body.grace_minutes ?? 15),
        work_days: (body.work_days || 'Senin-Jumat').trim(),
        is_active: 1,
        created_at: formatLocalIso(now),
      };
      db.shifts.push(created);
      saveDb(db);
      return jsonRes({ message: 'Shift kerja ditambahkan.', shift: created }, 201);
    }

    const shiftMatch = path.match(/^\/api\/admin\/shifts\/(\d+)$/);
    if (shiftMatch) {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const sid = Number(shiftMatch[1]);
      const idx = db.shifts.findIndex((s) => s.id === sid);
      if (idx === -1) return jsonRes({ error: 'Shift tidak ditemukan.' }, 404);
      if (method === 'DELETE') {
        const inUse = db.users.filter((u) => u.shift_id === sid && u.is_active === 1).length;
        if (inUse > 0) return jsonRes({ error: `Shift masih digunakan oleh ${inUse} karyawan aktif.` }, 400);
        db.shifts.splice(idx, 1);
        saveDb(db);
        return jsonRes({ message: 'Shift dihapus.' });
      }
      if (method === 'PUT') {
        const s = db.shifts[idx];
        s.name = (body.name || s.name).trim();
        s.start_time = (body.start_time || s.start_time).trim();
        s.end_time = (body.end_time || s.end_time).trim();
        if (body.grace_minutes != null) s.grace_minutes = Number(body.grace_minutes);
        s.work_days = (body.work_days || s.work_days).trim();
        saveDb(db);
        return jsonRes({ message: 'Shift kerja diperbarui.' });
      }
    }

    if (path === '/api/admin/offices' && method === 'GET') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      return jsonRes({ offices: [...db.offices].sort((a, b) => a.id - b.id) });
    }

    if (path === '/api/admin/offices' && method === 'POST') {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const name = (body.name || '').trim();
      const address = (body.address || '').trim();
      const lat = Number(body.latitude);
      const lng = Number(body.longitude);
      const radius = Math.max(20, Number(body.radius_meters || 150));
      if (!name || !address) return jsonRes({ error: 'Nama dan alamat lokasi kantor wajib diisi.' }, 400);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return jsonRes({ error: 'Koordinat harus berupa angka.' }, 400);
      const created = { id: db.seq.offices++, name, address, latitude: lat, longitude: lng, radius_meters: radius, is_active: 1, created_at: formatLocalIso(now) };
      db.offices.push(created);
      saveDb(db);
      return jsonRes({ message: 'Lokasi kantor ditambahkan.', office: created }, 201);
    }

    const officeMatch = path.match(/^\/api\/admin\/offices\/(\d+)$/);
    if (officeMatch) {
      const auth = requireHrd(db);
      if (auth.error) return auth.error;
      const oid = Number(officeMatch[1]);
      const idx = db.offices.findIndex((o) => o.id === oid);
      if (idx === -1) return jsonRes({ error: 'Lokasi kantor tidak ditemukan.' }, 404);
      if (method === 'DELETE') {
        const inUse = db.users.filter((u) => u.office_id === oid && u.is_active === 1).length;
        if (inUse > 0) return jsonRes({ error: `Lokasi masih menjadi kantor utama ${inUse} karyawan aktif.` }, 400);
        db.offices.splice(idx, 1);
        saveDb(db);
        return jsonRes({ message: 'Lokasi kantor dihapus.' });
      }
      if (method === 'PUT') {
        const o = db.offices[idx];
        o.name = (body.name || o.name).trim();
        o.address = (body.address || o.address).trim();
        if (body.latitude != null) o.latitude = Number(body.latitude);
        if (body.longitude != null) o.longitude = Number(body.longitude);
        if (body.radius_meters != null) o.radius_meters = Math.max(20, Number(body.radius_meters));
        if (body.is_active != null) o.is_active = Number(body.is_active);
        saveDb(db);
        return jsonRes({ message: 'Lokasi kantor diperbarui.' });
      }
    }

    return jsonRes({ error: 'Endpoint demo tidak ditemukan.' }, 404);
  }

  // Intercept /api/* requests and handle via localStorage backend
  window.fetch = function (input, init) {
    const rawUrl = typeof input === 'string' ? input : input.url;
    const urlObj = new URL(rawUrl, window.location.origin);
    if (urlObj.pathname.startsWith('/api/')) {
      return handleApi(urlObj, init || {});
    }
    return originalFetch(input, init);
  };

  function exportAttendanceCSV(startDate, endDate, department) {
    const db = loadDb();
    const start = startDate || formatLocalDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const end = endDate || formatLocalDate(new Date());
    const rows = db.attendance
      .filter((r) => r.work_date >= start && r.work_date <= end)
      .map((r) => enrichAttendance(db, r))
      .filter((r) => !department || r.department === department)
      .sort((a, b) => (b.work_date === a.work_date ? a.employee_code.localeCompare(b.employee_code) : b.work_date.localeCompare(a.work_date)));

    const header = [
      'Tanggal', 'NIP', 'Nama Karyawan', 'Departemen', 'Jabatan', 'Shift',
      'Lokasi Kantor', 'Jam Masuk', 'Jam Pulang', 'Status', 'Terlambat (Menit)',
      'Durasi Kerja (Menit)', 'Mode WFH', 'Jarak GPS (m)', 'Catatan',
    ];
    const csvCell = (val) => {
      const s = String(val ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [header.map(csvCell).join(',')];
    rows.forEach((r) => {
      lines.push([
        r.work_date, r.employee_code, r.full_name, r.department, r.position,
        r.shift_name || '-', r.office_name || '-',
        r.clock_in_at ? r.clock_in_at.slice(11, 19) : '-',
        r.clock_out_at ? r.clock_out_at.slice(11, 19) : '-',
        r.status.toUpperCase(), r.late_minutes, r.work_minutes,
        r.is_wfh ? 'Ya' : 'Tidak',
        r.clock_in_distance_m != null ? r.clock_in_distance_m : '-',
        r.clock_in_note || '',
      ].map(csvCell).join(','));
    });

    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap_absensi_${start}_sd_${end}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.AbsenDemo = {
    getCurrentUser: () => getCurrentUser(),
    resolveSelfie,
    exportAttendanceCSV,
    resetDemoData: () => {
      localStorage.removeItem(DB_KEY);
      localStorage.removeItem(SELFIE_KEY);
      localStorage.removeItem(SESSION_KEY);
      window.location.href = './index.html';
    },
    requireAuth: (role) => {
      const user = getCurrentUser();
      if (!user) {
        window.location.replace('./index.html');
        return null;
      }
      if (role === 'hrd' && user.role !== 'hrd') {
        window.location.replace('./mobile.html');
        return null;
      }
      window.INITIAL_USER = user;
      return user;
    },
  };
})();
