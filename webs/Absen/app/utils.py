import base64
import math
import os
import re
import uuid
from datetime import datetime
from functools import wraps
from flask import current_app, g, jsonify, redirect, request, session, url_for
from app.db import get_db

DATA_URL_RE = re.compile(r"^data:image/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$", re.IGNORECASE)


def haversine_distance_m(lat1, lon1, lat2, lon2):
    """Calculate distance in meters between two WGS84 coordinates."""
    r = 6371000.0
    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    dphi = math.radians(float(lat2) - float(lat1))
    dlambda = math.radians(float(lon2) - float(lon1))
    a = (
        math.sin(dphi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(r * c, 1)


def compute_late_minutes(clock_in_dt, shift_start_str, grace_minutes=15):
    """Return (status, late_minutes) compared against shift start + grace period."""
    hour, minute = map(int, shift_start_str.split(":"))
    shift_start_dt = clock_in_dt.replace(hour=hour, minute=minute, second=0, microsecond=0)
    diff_seconds = (clock_in_dt - shift_start_dt).total_seconds()
    raw_late = max(0, int(diff_seconds // 60))
    if raw_late > int(grace_minutes):
        return "terlambat", raw_late
    return "hadir", 0


def save_selfie_data_url(data_url, user_id, kind="in"):
    """Validate and save base64 data URL image to UPLOAD_FOLDER, returning filename."""
    if not data_url:
        return None
    match = DATA_URL_RE.match(data_url.strip())
    if not match:
        raise ValueError("Format foto selfie harus berupa gambar PNG, JPG, atau WEBP.")
    ext = match.group(1).lower()
    if ext == "jpeg":
        ext = "jpg"
    raw_b64 = re.sub(r"\s+", "", match.group(2))
    try:
        image_bytes = base64.b64decode(raw_b64, validate=True)
    except Exception as exc:
        raise ValueError("Data foto selfie tidak valid.") from exc

    max_bytes = current_app.config.get("MAX_SELFIE_BYTES", 5 * 1024 * 1024)
    if len(image_bytes) > max_bytes:
        raise ValueError("Ukuran foto selfie melebihi batas maksimal 5 MB.")
    if len(image_bytes) < 32:
        raise ValueError("Foto selfie kosong atau rusak.")

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_dir, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"u{user_id}_{kind}_{stamp}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = os.path.join(upload_dir, filename)
    with open(filepath, "wb") as f:
        f.write(image_bytes)
    return filename


def load_current_user():
    user_id = session.get("user_id")
    if not user_id:
        g.current_user = None
        return None
    db = get_db()
    user = db.execute(
        """SELECT u.*, s.name AS shift_name, s.start_time AS shift_start,
                  s.end_time AS shift_end, s.grace_minutes, s.work_days,
                  o.name AS office_name, o.address AS office_address,
                  o.latitude AS office_lat, o.longitude AS office_lng,
                  o.radius_meters AS office_radius
           FROM users u
           LEFT JOIN shifts s ON u.shift_id = s.id
           LEFT JOIN office_locations o ON u.office_id = o.id
           WHERE u.id = ? AND u.is_active = 1""",
        (user_id,),
    ).fetchone()
    g.current_user = user
    return user


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = getattr(g, "current_user", None) or load_current_user()
        if not user:
            if request.path.startswith("/api/"):
                return jsonify({"error": "Silakan login terlebih dahulu."}), 401
            return redirect(url_for("auth.login_page"))
        return fn(*args, **kwargs)

    return wrapper


def hrd_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = getattr(g, "current_user", None) or load_current_user()
        if not user:
            if request.path.startswith("/api/"):
                return jsonify({"error": "Silakan login terlebih dahulu."}), 401
            return redirect(url_for("auth.login_page"))
        if user["role"] != "hrd":
            if request.path.startswith("/api/"):
                return jsonify({"error": "Akses ditolak. Khusus admin HRD."}), 403
            return redirect(url_for("mobile.mobile_app"))
        return fn(*args, **kwargs)

    return wrapper


def serialize_user(row):
    if not row:
        return None
    d = dict(row)
    d.pop("password_hash", None)
    return d
