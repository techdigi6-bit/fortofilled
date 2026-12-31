import os
import sqlite3
from datetime import datetime, timedelta
from flask import current_app, g
from werkzeug.security import generate_password_hash


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    start_time TEXT NOT NULL,       -- HH:MM
    end_time TEXT NOT NULL,         -- HH:MM
    grace_minutes INTEGER NOT NULL DEFAULT 15,
    work_days TEXT NOT NULL DEFAULT 'Senin-Jumat',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS office_locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    radius_meters INTEGER NOT NULL DEFAULT 150,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_code TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('employee', 'hrd')) DEFAULT 'employee',
    department TEXT NOT NULL DEFAULT 'Operasional',
    position TEXT NOT NULL DEFAULT 'Staff',
    shift_id INTEGER REFERENCES shifts(id),
    office_id INTEGER REFERENCES office_locations(id),
    annual_leave_quota INTEGER NOT NULL DEFAULT 12,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    work_date TEXT NOT NULL,        -- YYYY-MM-DD
    shift_id INTEGER REFERENCES shifts(id),
    office_id INTEGER REFERENCES office_locations(id),
    clock_in_at TEXT,               -- ISO timestamp
    clock_in_lat REAL,
    clock_in_lng REAL,
    clock_in_distance_m REAL,
    clock_in_within_radius INTEGER NOT NULL DEFAULT 1,
    clock_in_selfie TEXT,
    clock_in_note TEXT DEFAULT '',
    clock_out_at TEXT,              -- ISO timestamp
    clock_out_lat REAL,
    clock_out_lng REAL,
    clock_out_distance_m REAL,
    clock_out_within_radius INTEGER DEFAULT 1,
    clock_out_selfie TEXT,
    clock_out_note TEXT DEFAULT '',
    status TEXT NOT NULL CHECK(status IN ('hadir', 'terlambat', 'izin', 'sakit', 'cuti', 'alpha')) DEFAULT 'hadir',
    late_minutes INTEGER NOT NULL DEFAULT 0,
    work_minutes INTEGER NOT NULL DEFAULT 0,
    is_wfh INTEGER NOT NULL DEFAULT 0,
    updated_by INTEGER REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, work_date)
);

CREATE TABLE IF NOT EXISTS leave_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    leave_type TEXT NOT NULL CHECK(leave_type IN ('cuti', 'izin', 'sakit')),
    start_date TEXT NOT NULL,       -- YYYY-MM-DD
    end_date TEXT NOT NULL,         -- YYYY-MM-DD
    total_days INTEGER NOT NULL DEFAULT 1,
    reason TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
    reviewed_by INTEGER REFERENCES users(id),
    review_note TEXT DEFAULT '',
    reviewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""


def get_db():
    if "db" not in g:
        db_path = current_app.config["DATABASE"]
        db_dir = os.path.dirname(db_path)
        if db_dir:
            os.makedirs(db_dir, exist_ok=True)
        conn = sqlite3.connect(db_path, detect_types=sqlite3.PARSE_DECLTYPES)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        g.db = conn
    return g.db


def close_db(e=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    db = get_db()
    db.executescript(SCHEMA_SQL)
    db.commit()


def seed_db():
    db = get_db()
    count = db.execute("SELECT COUNT(*) AS c FROM users").fetchone()["c"]
    if count > 0:
        return

    # 1. Default Shifts
    db.execute(
        """INSERT INTO shifts (name, start_time, end_time, grace_minutes, work_days)
           VALUES (?, ?, ?, ?, ?)""",
        ("Shift Reguler (Pagi)", "08:30", "17:30", 15, "Senin-Jumat"),
    )
    db.execute(
        """INSERT INTO shifts (name, start_time, end_time, grace_minutes, work_days)
           VALUES (?, ?, ?, ?, ?)""",
        ("Shift Siang", "13:00", "21:00", 15, "Senin-Sabtu"),
    )
    db.execute(
        """INSERT INTO shifts (name, start_time, end_time, grace_minutes, work_days)
           VALUES (?, ?, ?, ?, ?)""",
        ("Shift Operasional Awal", "07:00", "16:00", 10, "Senin-Jumat"),
    )

    # 2. Default Office Locations (Jakarta Pusat & Bandung)
    db.execute(
        """INSERT INTO office_locations (name, address, latitude, longitude, radius_meters)
           VALUES (?, ?, ?, ?, ?)""",
        (
            "Kantor Pusat Jakarta",
            "Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan",
            -6.2246,
            106.8095,
            200,
        ),
    )
    db.execute(
        """INSERT INTO office_locations (name, address, latitude, longitude, radius_meters)
           VALUES (?, ?, ?, ?, ?)""",
        (
            "Cabang Teknologi Bandung",
            "Jl. Dago No. 102, Bandung",
            -6.8904,
            107.6108,
            150,
        ),
    )

    # 3. Users (1 HRD Admin + 6 Employees)
    hrd_pw = generate_password_hash("hrd12345")
    emp_pw = generate_password_hash("karyawan123")

    users = [
        ("HRD-001", "Rina Kusuma", "hrd@perusahaan.id", "081210001001", hrd_pw, "hrd", "Human Resources", "HRD Manager", 1, 1),
        ("EMP-001", "Budi Santoso", "budi@perusahaan.id", "081210002001", emp_pw, "employee", "Engineering", "Software Engineer", 1, 1),
        ("EMP-002", "Siti Nurhaliza", "siti@perusahaan.id", "081210002002", emp_pw, "employee", "Product & Design", "UI/UX Designer", 1, 1),
        ("EMP-003", "Andi Pratama", "andi@perusahaan.id", "081210002003", emp_pw, "employee", "Finance", "Finance Analyst", 1, 1),
        ("EMP-004", "Dewi Lestari", "dewi@perusahaan.id", "081210002004", emp_pw, "employee", "Marketing", "Digital Marketer", 2, 1),
        ("EMP-005", "Reza Mahendra", "reza@perusahaan.id", "081210002005", emp_pw, "employee", "Engineering", "Backend Developer", 1, 2),
        ("EMP-006", "Nadia Putri", "nadia@perusahaan.id", "081210002006", emp_pw, "employee", "Operasional", "Operations Lead", 3, 1),
    ]
    db.executemany(
        """INSERT INTO users (employee_code, full_name, email, phone, password_hash, role, department, position, shift_id, office_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        users,
    )

    # 4. Seed last 6 days + today sample attendance for rich dashboard view
    now = datetime.now()
    today = now.date()
    sample_patterns = [
        # (user_id, days_ago, in_time, out_time, status, late_min, work_min, is_wfh)
        (2, 5, "08:22", "17:35", "hadir", 0, 553, 0),
        (3, 5, "08:49", "17:45", "terlambat", 19, 536, 0),
        (4, 5, "08:28", "17:30", "hadir", 0, 542, 0),
        (5, 5, "12:55", "21:05", "hadir", 0, 490, 0),
        (2, 4, "08:20", "17:40", "hadir", 0, 560, 0),
        (3, 4, "08:25", "17:32", "hadir", 0, 547, 0),
        (4, 4, "09:05", "18:00", "terlambat", 35, 535, 0),
        (6, 4, "08:15", "17:30", "hadir", 0, 555, 1),
        (2, 3, "08:29", "17:38", "hadir", 0, 549, 0),
        (3, 3, "08:26", "17:35", "hadir", 0, 549, 0),
        (5, 3, "13:25", "21:10", "terlambat", 25, 465, 0),
        (7, 3, "06:58", "16:05", "hadir", 0, 547, 0),
        (2, 2, "08:27", "17:42", "hadir", 0, 555, 0),
        (3, 2, "08:29", "17:30", "hadir", 0, 541, 0),
        (4, 2, "08:24", "17:31", "hadir", 0, 547, 0),
        (6, 2, "08:52", "17:55", "terlambat", 22, 543, 0),
        (2, 1, "08:25", "17:33", "hadir", 0, 548, 0),
        (3, 1, "08:21", "17:36", "hadir", 0, 555, 0),
        (4, 1, "08:29", "17:31", "hadir", 0, 542, 0),
        (7, 1, "07:02", "16:10", "hadir", 0, 548, 0),
        # Today (some employees already clocked in so HRD dashboard immediately shows live data,
        # while Budi (user_id=2) has NOT clocked in today so user can test live Check-In as Budi!)
        (3, 0, "08:24", None, "hadir", 0, 0, 0),
        (4, 0, "08:56", None, "terlambat", 26, 0, 0),
        (6, 0, "08:28", None, "hadir", 0, 0, 1),
    ]

    for uid, days_ago, in_t, out_t, status, late_m, work_m, is_wfh in sample_patterns:
        d = today - timedelta(days=days_ago)
        d_str = d.isoformat()
        in_iso = f"{d_str}T{in_t}:00"
        out_iso = f"{d_str}T{out_t}:00" if out_t else None
        dist = 32.5 if not is_wfh else 1850.0
        within = 1 if not is_wfh else 0
        db.execute(
            """INSERT INTO attendance_records
               (user_id, work_date, shift_id, office_id, clock_in_at, clock_in_lat, clock_in_lng,
                clock_in_distance_m, clock_in_within_radius, clock_in_note,
                clock_out_at, clock_out_lat, clock_out_lng, clock_out_distance_m, clock_out_within_radius,
                status, late_minutes, work_minutes, is_wfh)
               VALUES (?, ?, 1, 1, ?, -6.2247, 106.8096, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                uid,
                d_str,
                in_iso,
                dist,
                within,
                "WFH terjadwal" if is_wfh else "Absen masuk di area kantor",
                out_iso,
                -6.2247 if out_iso else None,
                106.8096 if out_iso else None,
                dist if out_iso else None,
                within if out_iso else None,
                status,
                late_m,
                work_m,
                is_wfh,
            ),
        )

    # 5. Sample Leave Requests
    tomorrow = (today + timedelta(days=1)).isoformat()
    next_week = (today + timedelta(days=5)).isoformat()
    next_week_end = (today + timedelta(days=6)).isoformat()
    yesterday = (today - timedelta(days=1)).isoformat()
    last_week = (today - timedelta(days=6)).isoformat()

    db.execute(
        """INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, total_days, reason, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (5, "cuti", next_week, next_week_end, 2, "Keperluan acara keluarga di luar kota", "pending"),
    )
    db.execute(
        """INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, total_days, reason, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (7, "izin", tomorrow, tomorrow, 1, "Mengurus perpanjangan SIM dan administrasi", "pending"),
    )
    db.execute(
        """INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, total_days, reason, status, reviewed_by, review_note, reviewed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (2, "sakit", last_week, last_week, 1, "Demam ringan, istirahat di rumah", "approved", 1, "Semoga lekas sembuh", f"{last_week}T09:15:00"),
    )

    db.commit()
