import os
from datetime import datetime, date
from flask import (
    Blueprint,
    current_app,
    g,
    jsonify,
    render_template,
    request,
    send_from_directory,
)
from app.db import get_db
from app.utils import (
    compute_late_minutes,
    haversine_distance_m,
    login_required,
    save_selfie_data_url,
    serialize_user,
)

mobile_bp = Blueprint("mobile", __name__)


@mobile_bp.route("/m")
@mobile_bp.route("/m/")
@login_required
def mobile_app():
    return render_template("mobile.html", user=serialize_user(g.current_user))


@mobile_bp.route("/manifest.json")
def pwa_manifest():
    return current_app.send_static_file("manifest.json")


@mobile_bp.route("/sw.js")
def pwa_sw():
    resp = current_app.send_static_file("sw.js")
    resp.headers["Content-Type"] = "application/javascript"
    resp.headers["Service-Worker-Allowed"] = "/"
    return resp


@mobile_bp.route("/uploads/selfies/<path:filename>")
@login_required
def serve_selfie(filename):
    user = g.current_user
    # Employees can only view their own selfies; HRD can view all
    if user["role"] != "hrd":
        prefix = f"u{user['id']}_"
        if not filename.startswith(prefix):
            return jsonify({"error": "Tidak diizinkan mengakses foto ini."}), 403
    upload_dir = current_app.config["UPLOAD_FOLDER"]
    if not os.path.exists(os.path.join(upload_dir, filename)):
        return jsonify({"error": "Foto tidak ditemukan."}), 404
    return send_from_directory(upload_dir, filename)


@mobile_bp.route("/api/mobile/dashboard", methods=["GET"])
@login_required
def mobile_dashboard():
    user = g.current_user
    db = get_db()
    today_str = date.today().isoformat()
    month_prefix = today_str[:7]  # YYYY-MM

    today_record = db.execute(
        "SELECT * FROM attendance_records WHERE user_id = ? AND work_date = ?",
        (user["id"], today_str),
    ).fetchone()

    month_rows = db.execute(
        """SELECT status, late_minutes, work_minutes
           FROM attendance_records
           WHERE user_id = ? AND work_date LIKE ?""",
        (user["id"], f"{month_prefix}%"),
    ).fetchall()

    stats = {
        "hadir": sum(1 for r in month_rows if r["status"] in ("hadir", "terlambat")),
        "tepat_waktu": sum(1 for r in month_rows if r["status"] == "hadir"),
        "terlambat": sum(1 for r in month_rows if r["status"] == "terlambat"),
        "total_menit_kerja": sum(r["work_minutes"] or 0 for r in month_rows),
    }

    approved_leave_days = db.execute(
        """SELECT COALESCE(SUM(total_days), 0) AS used
           FROM leave_requests
           WHERE user_id = ? AND leave_type = 'cuti' AND status = 'approved'
             AND strftime('%Y', start_date) = ?""",
        (user["id"], today_str[:4]),
    ).fetchone()["used"]

    pending_leaves = db.execute(
        "SELECT COUNT(*) AS c FROM leave_requests WHERE user_id = ? AND status = 'pending'",
        (user["id"],),
    ).fetchone()["c"]

    offices = [
        dict(r)
        for r in db.execute(
            "SELECT id, name, address, latitude, longitude, radius_meters FROM office_locations WHERE is_active = 1 ORDER BY id"
        ).fetchall()
    ]

    return jsonify(
        {
            "user": serialize_user(user),
            "today_date": today_str,
            "today_record": dict(today_record) if today_record else None,
            "monthly_stats": stats,
            "leave_balance": max(0, (user["annual_leave_quota"] or 12) - approved_leave_days),
            "leave_used": approved_leave_days,
            "pending_leaves": pending_leaves,
            "offices": offices,
        }
    )


def _evaluate_geofence(user, lat, lng):
    """Evaluate distance to assigned office (or nearest active office)."""
    if lat is None or lng is None:
        return None, None, 0
    if user["office_lat"] is not None and user["office_lng"] is not None:
        dist = haversine_distance_m(lat, lng, user["office_lat"], user["office_lng"])
        radius = user["office_radius"] or 150
        return user["office_id"], dist, 1 if dist <= radius else 0
    return None, None, 1


@mobile_bp.route("/api/mobile/clock-in", methods=["POST"])
@login_required
def clock_in():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    lat = data.get("lat")
    lng = data.get("lng")
    selfie_data = data.get("selfie_data")
    note = (data.get("note") or "").strip()[:300]
    is_wfh = 1 if data.get("is_wfh") else 0

    if lat is None or lng is None:
        return jsonify({"error": "Lokasi GPS diperlukan untuk melakukan absen masuk."}), 400

    try:
        lat = float(lat)
        lng = float(lng)
    except (TypeError, ValueError):
        return jsonify({"error": "Koordinat GPS tidak valid."}), 400

    if not selfie_data:
        return jsonify({"error": "Foto selfie wajib diambil saat absen masuk."}), 400

    db = get_db()
    now = datetime.now()
    today_str = now.date().isoformat()

    existing = db.execute(
        "SELECT id, clock_in_at FROM attendance_records WHERE user_id = ? AND work_date = ?",
        (user["id"], today_str),
    ).fetchone()
    if existing and existing["clock_in_at"]:
        return jsonify({"error": "Anda sudah melakukan absen masuk hari ini."}), 409

    office_id, dist_m, within_radius = _evaluate_geofence(user, lat, lng)
    if not is_wfh and not within_radius:
        radius = user["office_radius"] or 150
        return (
            jsonify(
                {
                    "error": f"Anda berada di luar radius kantor ({dist_m:.0f} m dari {user['office_name']}, batas {radius} m). Aktifkan mode WFH / Dinas Luar jika bekerja di luar kantor.",
                    "distance_m": dist_m,
                    "radius_m": radius,
                    "within_radius": False,
                }
            ),
            400,
        )

    try:
        selfie_filename = save_selfie_data_url(selfie_data, user["id"], kind="in")
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    shift_start = user["shift_start"] or "08:30"
    grace = user["grace_minutes"] if user["grace_minutes"] is not None else 15
    status, late_minutes = compute_late_minutes(now, shift_start, grace)

    clock_in_iso = now.replace(microsecond=0).isoformat()
    db.execute(
        """INSERT INTO attendance_records
           (user_id, work_date, shift_id, office_id, clock_in_at, clock_in_lat, clock_in_lng,
            clock_in_distance_m, clock_in_within_radius, clock_in_selfie, clock_in_note,
            status, late_minutes, is_wfh)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            user["id"],
            today_str,
            user["shift_id"],
            office_id,
            clock_in_iso,
            lat,
            lng,
            dist_m,
            within_radius,
            selfie_filename,
            note,
            status,
            late_minutes,
            is_wfh,
        ),
    )
    db.commit()

    record = db.execute(
        "SELECT * FROM attendance_records WHERE user_id = ? AND work_date = ?",
        (user["id"], today_str),
    ).fetchone()

    msg = (
        f"Absen masuk berhasil ({status.upper()}, terlambat {late_minutes} menit)."
        if late_minutes > 0
        else "Absen masuk berhasil tepat waktu!"
    )
    return jsonify({"message": msg, "record": dict(record)}), 201


@mobile_bp.route("/api/mobile/clock-out", methods=["POST"])
@login_required
def clock_out():
    user = g.current_user
    data = request.get_json(silent=True) or {}
    lat = data.get("lat")
    lng = data.get("lng")
    selfie_data = data.get("selfie_data")
    note = (data.get("note") or "").strip()[:300]

    if lat is None or lng is None:
        return jsonify({"error": "Lokasi GPS diperlukan untuk absen pulang."}), 400

    try:
        lat = float(lat)
        lng = float(lng)
    except (TypeError, ValueError):
        return jsonify({"error": "Koordinat GPS tidak valid."}), 400

    db = get_db()
    now = datetime.now()
    today_str = now.date().isoformat()

    record = db.execute(
        "SELECT * FROM attendance_records WHERE user_id = ? AND work_date = ?",
        (user["id"], today_str),
    ).fetchone()

    if not record or not record["clock_in_at"]:
        return jsonify({"error": "Anda belum melakukan absen masuk hari ini."}), 400
    if record["clock_out_at"]:
        return jsonify({"error": "Anda sudah melakukan absen pulang hari ini."}), 409

    _, dist_m, within_radius = _evaluate_geofence(user, lat, lng)
    selfie_filename = None
    if selfie_data:
        try:
            selfie_filename = save_selfie_data_url(selfie_data, user["id"], kind="out")
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

    clock_in_dt = datetime.fromisoformat(record["clock_in_at"])
    work_minutes = max(0, int((now - clock_in_dt).total_seconds() // 60))
    clock_out_iso = now.replace(microsecond=0).isoformat()

    db.execute(
        """UPDATE attendance_records
           SET clock_out_at = ?, clock_out_lat = ?, clock_out_lng = ?,
               clock_out_distance_m = ?, clock_out_within_radius = ?,
               clock_out_selfie = ?, clock_out_note = ?, work_minutes = ?
           WHERE id = ?""",
        (
            clock_out_iso,
            lat,
            lng,
            dist_m,
            within_radius,
            selfie_filename,
            note,
            work_minutes,
            record["id"],
        ),
    )
    db.commit()

    updated = db.execute(
        "SELECT * FROM attendance_records WHERE id = ?", (record["id"],)
    ).fetchone()
    hours, mins = divmod(work_minutes, 60)
    return jsonify(
        {
            "message": f"Absen pulang tercatat! Durasi kerja: {hours} jam {mins} menit.",
            "record": dict(updated),
        }
    )


@mobile_bp.route("/api/mobile/attendance", methods=["GET"])
@login_required
def mobile_attendance_history():
    user = g.current_user
    month = (request.args.get("month") or date.today().strftime("%Y-%m")).strip()
    db = get_db()
    rows = db.execute(
        """SELECT a.*, o.name AS office_name, s.name AS shift_name
           FROM attendance_records a
           LEFT JOIN office_locations o ON a.office_id = o.id
           LEFT JOIN shifts s ON a.shift_id = s.id
           WHERE a.user_id = ? AND a.work_date LIKE ?
           ORDER BY a.work_date DESC""",
        (user["id"], f"{month}%"),
    ).fetchall()
    return jsonify({"month": month, "records": [dict(r) for r in rows]})


@mobile_bp.route("/api/mobile/leaves", methods=["GET", "POST"])
@login_required
def mobile_leaves():
    user = g.current_user
    db = get_db()

    if request.method == "GET":
        rows = db.execute(
            """SELECT l.*, rev.full_name AS reviewer_name
               FROM leave_requests l
               LEFT JOIN users rev ON l.reviewed_by = rev.id
               WHERE l.user_id = ?
               ORDER BY l.created_at DESC, l.id DESC""",
            (user["id"],),
        ).fetchall()
        return jsonify({"leaves": [dict(r) for r in rows]})

    data = request.get_json(silent=True) or {}
    leave_type = (data.get("leave_type") or "").strip().lower()
    start_str = (data.get("start_date") or "").strip()
    end_str = (data.get("end_date") or "").strip()
    reason = (data.get("reason") or "").strip()

    if leave_type not in ("cuti", "izin", "sakit"):
        return jsonify({"error": "Jenis pengajuan harus cuti, izin, atau sakit."}), 400
    if not start_str or not end_str or not reason:
        return jsonify({"error": "Tanggal mulai, tanggal selesai, dan alasan wajib diisi."}), 400

    try:
        start_d = date.fromisoformat(start_str)
        end_d = date.fromisoformat(end_str)
    except ValueError:
        return jsonify({"error": "Format tanggal tidak valid (YYYY-MM-DD)."}), 400

    if end_d < start_d:
        return jsonify({"error": "Tanggal selesai tidak boleh sebelum tanggal mulai."}), 400

    total_days = (end_d - start_d).days + 1
    if total_days > 30:
        return jsonify({"error": "Pengajuan maksimal 30 hari per formulir."}), 400

    cur = db.execute(
        """INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, total_days, reason)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (user["id"], leave_type, start_str, end_str, total_days, reason[:500]),
    )
    db.commit()
    created = db.execute(
        "SELECT * FROM leave_requests WHERE id = ?", (cur.lastrowid,)
    ).fetchone()
    return jsonify(
        {
            "message": f"Pengajuan {leave_type} ({total_days} hari) berhasil dikirim ke HRD.",
            "leave": dict(created),
        }
    ), 201
