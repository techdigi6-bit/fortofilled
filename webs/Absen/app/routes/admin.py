import csv
import io
from datetime import date, datetime, timedelta
from flask import Blueprint, Response, g, jsonify, render_template, request
from werkzeug.security import generate_password_hash
from app.db import get_db
from app.utils import hrd_required, serialize_user

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/admin")
@admin_bp.route("/admin/")
@hrd_required
def dashboard_page():
    return render_template("admin.html", user=serialize_user(g.current_user))


@admin_bp.route("/api/admin/overview", methods=["GET"])
@hrd_required
def admin_overview():
    db = get_db()
    today = date.today()
    today_str = today.isoformat()

    total_employees = db.execute(
        "SELECT COUNT(*) AS c FROM users WHERE is_active = 1 AND role = 'employee'"
    ).fetchone()["c"]

    today_attendance = db.execute(
        """SELECT a.*, u.employee_code, u.full_name, u.department, u.position,
                  s.name AS shift_name, o.name AS office_name
           FROM attendance_records a
           JOIN users u ON a.user_id = u.id
           LEFT JOIN shifts s ON a.shift_id = s.id
           LEFT JOIN office_locations o ON a.office_id = o.id
           WHERE a.work_date = ?
           ORDER BY a.clock_in_at DESC""",
        (today_str,),
    ).fetchall()

    hadir_count = sum(1 for r in today_attendance if r["status"] in ("hadir", "terlambat"))
    tepat_waktu_count = sum(1 for r in today_attendance if r["status"] == "hadir")
    terlambat_count = sum(1 for r in today_attendance if r["status"] == "terlambat")
    wfh_count = sum(1 for r in today_attendance if r["is_wfh"])

    on_leave_today = db.execute(
        """SELECT COUNT(DISTINCT user_id) AS c
           FROM leave_requests
           WHERE status = 'approved' AND start_date <= ? AND end_date >= ?""",
        (today_str, today_str),
    ).fetchone()["c"]

    pending_leaves = db.execute(
        "SELECT COUNT(*) AS c FROM leave_requests WHERE status = 'pending'"
    ).fetchone()["c"]

    belum_absen = max(0, total_employees - hadir_count - on_leave_today)

    # Last 7 days trend
    weekly = []
    day_names = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        d_str = d.isoformat()
        row = db.execute(
            """SELECT
                 SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) AS tepat_waktu,
                 SUM(CASE WHEN status = 'terlambat' THEN 1 ELSE 0 END) AS terlambat
               FROM attendance_records WHERE work_date = ?""",
            (d_str,),
        ).fetchone()
        weekly.append(
            {
                "date": d_str,
                "label": f"{day_names[d.weekday()]} {d.strftime('%d/%m')}",
                "tepat_waktu": row["tepat_waktu"] or 0,
                "terlambat": row["terlambat"] or 0,
            }
        )

    # Department breakdown for today
    dept_rows = db.execute(
        """SELECT u.department,
                  COUNT(u.id) AS total,
                  SUM(CASE WHEN a.id IS NOT NULL AND a.status IN ('hadir','terlambat') THEN 1 ELSE 0 END) AS hadir
           FROM users u
           LEFT JOIN attendance_records a ON u.id = a.user_id AND a.work_date = ?
           WHERE u.is_active = 1 AND u.role = 'employee'
           GROUP BY u.department
           ORDER BY u.department""",
        (today_str,),
    ).fetchall()

    return jsonify(
        {
            "today_date": today_str,
            "kpis": {
                "total_employees": total_employees,
                "hadir": hadir_count,
                "tepat_waktu": tepat_waktu_count,
                "terlambat": terlambat_count,
                "wfh": wfh_count,
                "cuti_izin": on_leave_today,
                "belum_absen": belum_absen,
                "pending_leaves": pending_leaves,
            },
            "weekly_trend": weekly,
            "departments": [dict(r) for r in dept_rows],
            "today_feed": [dict(r) for r in today_attendance],
        }
    )


@admin_bp.route("/api/admin/employees", methods=["GET", "POST"])
@hrd_required
def admin_employees():
    db = get_db()
    if request.method == "GET":
        q = (request.args.get("q") or "").strip().lower()
        dept = (request.args.get("department") or "").strip()
        sql = """
            SELECT u.id, u.employee_code, u.full_name, u.email, u.phone, u.role,
                   u.department, u.position, u.shift_id, u.office_id,
                   u.annual_leave_quota, u.is_active, u.created_at,
                   s.name AS shift_name, o.name AS office_name
            FROM users u
            LEFT JOIN shifts s ON u.shift_id = s.id
            LEFT JOIN office_locations o ON u.office_id = o.id
            WHERE 1=1
        """
        params = []
        if q:
            sql += " AND (lower(u.full_name) LIKE ? OR lower(u.employee_code) LIKE ? OR lower(u.email) LIKE ?)"
            like = f"%{q}%"
            params.extend([like, like, like])
        if dept:
            sql += " AND u.department = ?"
            params.append(dept)
        sql += " ORDER BY u.role DESC, u.employee_code ASC"
        rows = db.execute(sql, params).fetchall()
        return jsonify({"employees": [dict(r) for r in rows]})

    data = request.get_json(silent=True) or {}
    code = (data.get("employee_code") or "").strip().upper()
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or "karyawan123"
    phone = (data.get("phone") or "").strip()
    role = data.get("role") if data.get("role") in ("employee", "hrd") else "employee"
    department = (data.get("department") or "Operasional").strip()
    position = (data.get("position") or "Staff").strip()
    shift_id = data.get("shift_id") or 1
    office_id = data.get("office_id") or 1
    quota = int(data.get("annual_leave_quota") or 12)

    if not code or not full_name or not email:
        return jsonify({"error": "NIP/Kode, nama lengkap, dan email wajib diisi."}), 400

    exists = db.execute(
        "SELECT id FROM users WHERE lower(email) = ? OR upper(employee_code) = ?",
        (email, code),
    ).fetchone()
    if exists:
        return jsonify({"error": "Email atau kode karyawan sudah terdaftar."}), 409

    pw_hash = generate_password_hash(password)
    cur = db.execute(
        """INSERT INTO users
           (employee_code, full_name, email, phone, password_hash, role, department, position, shift_id, office_id, annual_leave_quota)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (code, full_name, email, phone, pw_hash, role, department, position, shift_id, office_id, quota),
    )
    db.commit()
    created = db.execute(
        "SELECT id, employee_code, full_name, email, phone, role, department, position, shift_id, office_id, annual_leave_quota, is_active FROM users WHERE id = ?",
        (cur.lastrowid,),
    ).fetchone()
    return jsonify({"message": "Karyawan berhasil ditambahkan.", "employee": dict(created)}), 201


@admin_bp.route("/api/admin/employees/<int:emp_id>", methods=["PUT", "DELETE"])
@hrd_required
def admin_employee_detail(emp_id):
    db = get_db()
    emp = db.execute("SELECT * FROM users WHERE id = ?", (emp_id,)).fetchone()
    if not emp:
        return jsonify({"error": "Karyawan tidak ditemukan."}), 404

    if request.method == "DELETE":
        if emp["id"] == g.current_user["id"]:
            return jsonify({"error": "Tidak dapat menonaktifkan akun Anda sendiri."}), 400
        db.execute("UPDATE users SET is_active = 0 WHERE id = ?", (emp_id,))
        db.commit()
        return jsonify({"message": f"Karyawan {emp['full_name']} dinonaktifkan."})

    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or emp["full_name"]).strip()
    phone = (data.get("phone") if data.get("phone") is not None else emp["phone"]).strip()
    role = data.get("role") if data.get("role") in ("employee", "hrd") else emp["role"]
    department = (data.get("department") or emp["department"]).strip()
    position = (data.get("position") or emp["position"]).strip()
    shift_id = data.get("shift_id") if data.get("shift_id") is not None else emp["shift_id"]
    office_id = data.get("office_id") if data.get("office_id") is not None else emp["office_id"]
    quota = int(data.get("annual_leave_quota") if data.get("annual_leave_quota") is not None else emp["annual_leave_quota"])
    is_active = int(data.get("is_active") if data.get("is_active") is not None else emp["is_active"])

    db.execute(
        """UPDATE users
           SET full_name = ?, phone = ?, role = ?, department = ?, position = ?,
               shift_id = ?, office_id = ?, annual_leave_quota = ?, is_active = ?
           WHERE id = ?""",
        (full_name, phone, role, department, position, shift_id, office_id, quota, is_active, emp_id),
    )
    if data.get("new_password"):
        db.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (generate_password_hash(data["new_password"]), emp_id),
        )
    db.commit()
    return jsonify({"message": "Data karyawan berhasil diperbarui."})


@admin_bp.route("/api/admin/attendance", methods=["GET"])
@hrd_required
def admin_attendance_list():
    db = get_db()
    start_date = (request.args.get("start_date") or (date.today() - timedelta(days=7)).isoformat()).strip()
    end_date = (request.args.get("end_date") or date.today().isoformat()).strip()
    department = (request.args.get("department") or "").strip()
    status = (request.args.get("status") or "").strip()
    q = (request.args.get("q") or "").strip().lower()

    sql = """
        SELECT a.*, u.employee_code, u.full_name, u.department, u.position,
               s.name AS shift_name, o.name AS office_name
        FROM attendance_records a
        JOIN users u ON a.user_id = u.id
        LEFT JOIN shifts s ON a.shift_id = s.id
        LEFT JOIN office_locations o ON a.office_id = o.id
        WHERE a.work_date BETWEEN ? AND ?
    """
    params = [start_date, end_date]
    if department:
        sql += " AND u.department = ?"
        params.append(department)
    if status:
        sql += " AND a.status = ?"
        params.append(status)
    if q:
        sql += " AND (lower(u.full_name) LIKE ? OR lower(u.employee_code) LIKE ?)"
        like = f"%{q}%"
        params.extend([like, like])

    sql += " ORDER BY a.work_date DESC, a.clock_in_at DESC"
    rows = db.execute(sql, params).fetchall()
    return jsonify({"records": [dict(r) for r in rows], "start_date": start_date, "end_date": end_date})


@admin_bp.route("/api/admin/attendance/<int:record_id>", methods=["PATCH"])
@hrd_required
def admin_attendance_correct(record_id):
    db = get_db()
    rec = db.execute("SELECT * FROM attendance_records WHERE id = ?", (record_id,)).fetchone()
    if not rec:
        return jsonify({"error": "Catatan absensi tidak ditemukan."}), 404

    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in ("hadir", "terlambat", "izin", "sakit", "cuti", "alpha"):
        return jsonify({"error": "Status absensi tidak valid."}), 400
    late_minutes = int(data.get("late_minutes") if data.get("late_minutes") is not None else rec["late_minutes"])
    note = (data.get("clock_in_note") if data.get("clock_in_note") is not None else rec["clock_in_note"]).strip()

    db.execute(
        """UPDATE attendance_records
           SET status = ?, late_minutes = ?, clock_in_note = ?, updated_by = ?
           WHERE id = ?""",
        (status, max(0, late_minutes), note, g.current_user["id"], record_id),
    )
    db.commit()
    return jsonify({"message": "Status absensi diperbarui oleh HRD."})


@admin_bp.route("/api/admin/attendance/export", methods=["GET"])
@hrd_required
def admin_attendance_export():
    db = get_db()
    start_date = (request.args.get("start_date") or date.today().replace(day=1).isoformat()).strip()
    end_date = (request.args.get("end_date") or date.today().isoformat()).strip()
    department = (request.args.get("department") or "").strip()

    sql = """
        SELECT a.work_date, u.employee_code, u.full_name, u.department, u.position,
               s.name AS shift_name, o.name AS office_name,
               a.clock_in_at, a.clock_out_at, a.status, a.late_minutes, a.work_minutes,
               a.is_wfh, a.clock_in_distance_m, a.clock_in_note
        FROM attendance_records a
        JOIN users u ON a.user_id = u.id
        LEFT JOIN shifts s ON a.shift_id = s.id
        LEFT JOIN office_locations o ON a.office_id = o.id
        WHERE a.work_date BETWEEN ? AND ?
    """
    params = [start_date, end_date]
    if department:
        sql += " AND u.department = ?"
        params.append(department)
    sql += " ORDER BY a.work_date DESC, u.employee_code ASC"
    rows = db.execute(sql, params).fetchall()

    buf = io.StringIO()
    # UTF-8 BOM for clean Microsoft Excel compatibility on Windows
    buf.write("\ufeff")
    writer = csv.writer(buf)
    writer.writerow(
        [
            "Tanggal",
            "NIP",
            "Nama Karyawan",
            "Departemen",
            "Jabatan",
            "Shift",
            "Lokasi Kantor",
            "Jam Masuk",
            "Jam Pulang",
            "Status",
            "Terlambat (Menit)",
            "Durasi Kerja (Menit)",
            "Mode WFH",
            "Jarak GPS (m)",
            "Catatan",
        ]
    )
    for r in rows:
        in_t = r["clock_in_at"][11:19] if r["clock_in_at"] else "-"
        out_t = r["clock_out_at"][11:19] if r["clock_out_at"] else "-"
        writer.writerow(
            [
                r["work_date"],
                r["employee_code"],
                r["full_name"],
                r["department"],
                r["position"],
                r["shift_name"] or "-",
                r["office_name"] or "-",
                in_t,
                out_t,
                r["status"].upper(),
                r["late_minutes"],
                r["work_minutes"],
                "Ya" if r["is_wfh"] else "Tidak",
                r["clock_in_distance_m"] if r["clock_in_distance_m"] is not None else "-",
                r["clock_in_note"] or "",
            ]
        )

    filename = f"rekap_absensi_{start_date}_sd_{end_date}.csv"
    return Response(
        buf.getvalue(),
        mimetype="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@admin_bp.route("/api/admin/leaves", methods=["GET"])
@hrd_required
def admin_leaves_list():
    db = get_db()
    status = (request.args.get("status") or "").strip()
    sql = """
        SELECT l.*, u.employee_code, u.full_name, u.department, u.position,
               rev.full_name AS reviewer_name
        FROM leave_requests l
        JOIN users u ON l.user_id = u.id
        LEFT JOIN users rev ON l.reviewed_by = rev.id
        WHERE 1=1
    """
    params = []
    if status:
        sql += " AND l.status = ?"
        params.append(status)
    sql += " ORDER BY CASE WHEN l.status = 'pending' THEN 0 ELSE 1 END, l.created_at DESC"
    rows = db.execute(sql, params).fetchall()
    return jsonify({"leaves": [dict(r) for r in rows]})


@admin_bp.route("/api/admin/leaves/<int:leave_id>/decision", methods=["POST"])
@hrd_required
def admin_leave_decision(leave_id):
    db = get_db()
    leave = db.execute("SELECT * FROM leave_requests WHERE id = ?", (leave_id,)).fetchone()
    if not leave:
        return jsonify({"error": "Pengajuan cuti/izin tidak ditemukan."}), 404

    data = request.get_json(silent=True) or {}
    decision = (data.get("decision") or "").strip().lower()
    review_note = (data.get("review_note") or "").strip()[:300]

    if decision not in ("approved", "rejected"):
        return jsonify({"error": "Keputusan harus 'approved' atau 'rejected'."}), 400

    reviewed_at = datetime.now().replace(microsecond=0).isoformat()
    db.execute(
        """UPDATE leave_requests
           SET status = ?, reviewed_by = ?, review_note = ?, reviewed_at = ?
           WHERE id = ?""",
        (decision, g.current_user["id"], review_note, reviewed_at, leave_id),
    )

    # If approved, create/update attendance records for each day in the leave range if not clocked in
    if decision == "approved":
        start_d = date.fromisoformat(leave["start_date"])
        end_d = date.fromisoformat(leave["end_date"])
        emp = db.execute("SELECT shift_id, office_id FROM users WHERE id = ?", (leave["user_id"],)).fetchone()
        cur_d = start_d
        while cur_d <= end_d:
            d_str = cur_d.isoformat()
            existing = db.execute(
                "SELECT id FROM attendance_records WHERE user_id = ? AND work_date = ?",
                (leave["user_id"], d_str),
            ).fetchone()
            if not existing:
                db.execute(
                    """INSERT INTO attendance_records
                       (user_id, work_date, shift_id, office_id, status, clock_in_note, updated_by)
                       VALUES (?, ?, ?, ?, ?, ?, ?)""",
                    (
                        leave["user_id"],
                        d_str,
                        emp["shift_id"] if emp else None,
                        emp["office_id"] if emp else None,
                        leave["leave_type"],
                        f"{leave['leave_type'].capitalize()} disetujui: {leave['reason']}",
                        g.current_user["id"],
                    ),
                )
            cur_d += timedelta(days=1)

    db.commit()
    label = "disetujui" if decision == "approved" else "ditolak"
    return jsonify({"message": f"Pengajuan berhasil {label}."})


@admin_bp.route("/api/admin/shifts", methods=["GET", "POST"])
@hrd_required
def admin_shifts():
    db = get_db()
    if request.method == "GET":
        rows = db.execute("SELECT * FROM shifts ORDER BY id ASC").fetchall()
        return jsonify({"shifts": [dict(r) for r in rows]})

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    start_time = (data.get("start_time") or "").strip()
    end_time = (data.get("end_time") or "").strip()
    grace_minutes = int(data.get("grace_minutes") if data.get("grace_minutes") is not None else 15)
    work_days = (data.get("work_days") or "Senin-Jumat").strip()

    if not name or not start_time or not end_time:
        return jsonify({"error": "Nama shift, jam masuk, dan jam pulang wajib diisi."}), 400

    cur = db.execute(
        """INSERT INTO shifts (name, start_time, end_time, grace_minutes, work_days)
           VALUES (?, ?, ?, ?, ?)""",
        (name, start_time, end_time, grace_minutes, work_days),
    )
    db.commit()
    created = db.execute("SELECT * FROM shifts WHERE id = ?", (cur.lastrowid,)).fetchone()
    return jsonify({"message": "Shift kerja ditambahkan.", "shift": dict(created)}), 201


@admin_bp.route("/api/admin/shifts/<int:shift_id>", methods=["PUT", "DELETE"])
@hrd_required
def admin_shift_detail(shift_id):
    db = get_db()
    shift = db.execute("SELECT * FROM shifts WHERE id = ?", (shift_id,)).fetchone()
    if not shift:
        return jsonify({"error": "Shift tidak ditemukan."}), 404

    if request.method == "DELETE":
        in_use = db.execute("SELECT COUNT(*) AS c FROM users WHERE shift_id = ? AND is_active = 1", (shift_id,)).fetchone()["c"]
        if in_use > 0:
            return jsonify({"error": f"Shift masih digunakan oleh {in_use} karyawan aktif."}), 400
        db.execute("DELETE FROM shifts WHERE id = ?", (shift_id,))
        db.commit()
        return jsonify({"message": "Shift dihapus."})

    data = request.get_json(silent=True) or {}
    db.execute(
        """UPDATE shifts SET name = ?, start_time = ?, end_time = ?, grace_minutes = ?, work_days = ?
           WHERE id = ?""",
        (
            (data.get("name") or shift["name"]).strip(),
            (data.get("start_time") or shift["start_time"]).strip(),
            (data.get("end_time") or shift["end_time"]).strip(),
            int(data.get("grace_minutes") if data.get("grace_minutes") is not None else shift["grace_minutes"]),
            (data.get("work_days") or shift["work_days"]).strip(),
            shift_id,
        ),
    )
    db.commit()
    return jsonify({"message": "Shift kerja diperbarui."})


@admin_bp.route("/api/admin/offices", methods=["GET", "POST"])
@hrd_required
def admin_offices():
    db = get_db()
    if request.method == "GET":
        rows = db.execute("SELECT * FROM office_locations ORDER BY id ASC").fetchall()
        return jsonify({"offices": [dict(r) for r in rows]})

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    address = (data.get("address") or "").strip()
    try:
        lat = float(data.get("latitude"))
        lng = float(data.get("longitude"))
        radius = int(data.get("radius_meters") or 150)
    except (TypeError, ValueError):
        return jsonify({"error": "Koordinat latitude/longitude dan radius harus berupa angka."}), 400

    if not name or not address:
        return jsonify({"error": "Nama dan alamat lokasi kantor wajib diisi."}), 400

    cur = db.execute(
        """INSERT INTO office_locations (name, address, latitude, longitude, radius_meters)
           VALUES (?, ?, ?, ?, ?)""",
        (name, address, lat, lng, max(20, radius)),
    )
    db.commit()
    created = db.execute("SELECT * FROM office_locations WHERE id = ?", (cur.lastrowid,)).fetchone()
    return jsonify({"message": "Lokasi kantor ditambahkan.", "office": dict(created)}), 201


@admin_bp.route("/api/admin/offices/<int:office_id>", methods=["PUT", "DELETE"])
@hrd_required
def admin_office_detail(office_id):
    db = get_db()
    office = db.execute("SELECT * FROM office_locations WHERE id = ?", (office_id,)).fetchone()
    if not office:
        return jsonify({"error": "Lokasi kantor tidak ditemukan."}), 404

    if request.method == "DELETE":
        in_use = db.execute("SELECT COUNT(*) AS c FROM users WHERE office_id = ? AND is_active = 1", (office_id,)).fetchone()["c"]
        if in_use > 0:
            return jsonify({"error": f"Lokasi masih menjadi kantor utama {in_use} karyawan aktif."}), 400
        db.execute("DELETE FROM office_locations WHERE id = ?", (office_id,))
        db.commit()
        return jsonify({"message": "Lokasi kantor dihapus."})

    data = request.get_json(silent=True) or {}
    db.execute(
        """UPDATE office_locations
           SET name = ?, address = ?, latitude = ?, longitude = ?, radius_meters = ?, is_active = ?
           WHERE id = ?""",
        (
            (data.get("name") or office["name"]).strip(),
            (data.get("address") or office["address"]).strip(),
            float(data.get("latitude") if data.get("latitude") is not None else office["latitude"]),
            float(data.get("longitude") if data.get("longitude") is not None else office["longitude"]),
            max(20, int(data.get("radius_meters") if data.get("radius_meters") is not None else office["radius_meters"])),
            int(data.get("is_active") if data.get("is_active") is not None else office["is_active"]),
            office_id,
        ),
    )
    db.commit()
    return jsonify({"message": "Lokasi kantor diperbarui."})
