import base64
from datetime import date, datetime, timedelta
import os
import pytest

from app import create_app
from app.db import seed_db
from app.utils import compute_late_minutes, haversine_distance_m

# Minimal valid 1x1 PNG data URL for selfie upload tests
SAMPLE_PNG_B64 = base64.b64encode(
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    b"\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
).decode("ascii")
SAMPLE_SELFIE = f"data:image/png;base64,{SAMPLE_PNG_B64}"


@pytest.fixture
def app(tmp_path):
    db_file = tmp_path / "test_absen.db"
    upload_dir = tmp_path / "selfies"
    app = create_app(
        {
            "TESTING": True,
            "DATABASE": str(db_file),
            "UPLOAD_FOLDER": str(upload_dir),
            "SECRET_KEY": "test-secret",
        }
    )
    with app.app_context():
        seed_db()
    return app


@pytest.fixture
def client(app):
    return app.test_client()


def login(client, email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_geofence_and_late_helpers():
    # Same point => 0m
    assert haversine_distance_m(-6.2246, 106.8095, -6.2246, 106.8095) == 0.0
    # ~111m per 0.001 deg lat
    d = haversine_distance_m(-6.2246, 106.8095, -6.2256, 106.8095)
    assert 100 < d < 125

    on_time = datetime(2026, 12, 10, 8, 40, 0)
    status, late = compute_late_minutes(on_time, "08:30", grace_minutes=15)
    assert status == "hadir"
    assert late == 0

    late_dt = datetime(2026, 12, 10, 8, 52, 0)
    status2, late2 = compute_late_minutes(late_dt, "08:30", grace_minutes=15)
    assert status2 == "terlambat"
    assert late2 == 22


def test_auth_and_rbac(client):
    # Unauthenticated API returns 401
    assert client.get("/api/mobile/dashboard").status_code == 401
    assert client.get("/api/admin/overview").status_code == 401

    # Wrong password
    r = login(client, "budi@perusahaan.id", "wrong")
    assert r.status_code == 401

    # Employee login succeeds & blocked from admin API
    r = login(client, "budi@perusahaan.id", "karyawan123")
    assert r.status_code == 200
    assert r.get_json()["redirect"] == "/m"
    assert client.get("/api/admin/overview").status_code == 403

    # HRD login succeeds & can access admin API
    login(client, "hrd@perusahaan.id", "hrd12345")
    r_ov = client.get("/api/admin/overview")
    assert r_ov.status_code == 200
    assert "kpis" in r_ov.get_json()


def test_mobile_clock_in_geofence_selfie_and_clock_out(client, app):
    login(client, "budi@perusahaan.id", "karyawan123")

    # Outside geofence without WFH -> 400
    r_far = client.post(
        "/api/mobile/clock-in",
        json={"lat": -6.3000, "lng": 106.9000, "selfie_data": SAMPLE_SELFIE, "is_wfh": False},
    )
    assert r_far.status_code == 400
    assert "luar radius" in r_far.get_json()["error"].lower()

    # Inside office radius -> 201
    r_ok = client.post(
        "/api/mobile/clock-in",
        json={"lat": -6.2246, "lng": 106.8095, "selfie_data": SAMPLE_SELFIE, "note": "Masuk kantor"},
    )
    assert r_ok.status_code == 201
    rec = r_ok.get_json()["record"]
    assert rec["clock_in_within_radius"] == 1
    assert rec["clock_in_selfie"].endswith(".png")
    selfie_path = os.path.join(app.config["UPLOAD_FOLDER"], rec["clock_in_selfie"])
    assert os.path.exists(selfie_path)

    # Employee can download own selfie
    assert client.get(f"/uploads/selfies/{rec['clock_in_selfie']}").status_code == 200

    # Duplicate clock-in -> 409
    r_dup = client.post(
        "/api/mobile/clock-in",
        json={"lat": -6.2246, "lng": 106.8095, "selfie_data": SAMPLE_SELFIE},
    )
    assert r_dup.status_code == 409

    # Clock-out -> 200
    r_out = client.post(
        "/api/mobile/clock-out",
        json={"lat": -6.2246, "lng": 106.8095, "note": "Selesai kerja"},
    )
    assert r_out.status_code == 200
    assert r_out.get_json()["record"]["clock_out_at"] is not None

    # Another employee cannot view Budi's selfie (403)
    login(client, "siti@perusahaan.id", "karyawan123")
    assert client.get(f"/uploads/selfies/{rec['clock_in_selfie']}").status_code == 403

    # HRD can view Budi's selfie (200)
    login(client, "hrd@perusahaan.id", "hrd12345")
    assert client.get(f"/uploads/selfies/{rec['clock_in_selfie']}").status_code == 200


def test_leave_request_and_hrd_approval_flow(client):
    login(client, "budi@perusahaan.id", "karyawan123")
    future_start = (date.today() + timedelta(days=10)).isoformat()
    future_end = (date.today() + timedelta(days=11)).isoformat()

    # Invalid date range
    r_bad = client.post(
        "/api/mobile/leaves",
        json={"leave_type": "cuti", "start_date": future_end, "end_date": future_start, "reason": "Tes"},
    )
    assert r_bad.status_code == 400

    # Valid leave request
    r_create = client.post(
        "/api/mobile/leaves",
        json={"leave_type": "cuti", "start_date": future_start, "end_date": future_end, "reason": "Liburan keluarga"},
    )
    assert r_create.status_code == 201
    leave_id = r_create.get_json()["leave"]["id"]
    assert r_create.get_json()["leave"]["total_days"] == 2

    # HRD approves leave
    login(client, "hrd@perusahaan.id", "hrd12345")
    r_dec = client.post(
        f"/api/admin/leaves/{leave_id}/decision",
        json={"decision": "approved", "review_note": "Oke silakan"},
    )
    assert r_dec.status_code == 200

    # Verify attendance records were auto-generated for the approved dates
    r_att = client.get(f"/api/admin/attendance?start_date={future_start}&end_date={future_end}&status=cuti")
    assert r_att.status_code == 200
    assert len(r_att.get_json()["records"]) == 2


def test_hrd_crud_and_csv_export(client):
    login(client, "hrd@perusahaan.id", "hrd12345")

    # Create shift
    r_shift = client.post(
        "/api/admin/shifts",
        json={"name": "Shift Malam", "start_time": "21:00", "end_time": "05:00", "grace_minutes": 10},
    )
    assert r_shift.status_code == 201
    shift_id = r_shift.get_json()["shift"]["id"]

    # Create office
    r_off = client.post(
        "/api/admin/offices",
        json={"name": "Cabang Surabaya", "address": "Jl. Basuki Rahmat", "latitude": -7.265, "longitude": 112.742, "radius_meters": 200},
    )
    assert r_off.status_code == 201
    office_id = r_off.get_json()["office"]["id"]

    # Create employee
    r_emp = client.post(
        "/api/admin/employees",
        json={
            "employee_code": "EMP-099",
            "full_name": "Tari Anggraini",
            "email": "tari@perusahaan.id",
            "department": "Sales",
            "position": "Account Executive",
            "shift_id": shift_id,
            "office_id": office_id,
        },
    )
    assert r_emp.status_code == 201
    emp_id = r_emp.get_json()["employee"]["id"]

    # Update employee
    r_upd = client.put(f"/api/admin/employees/{emp_id}", json={"position": "Senior AE"})
    assert r_upd.status_code == 200

    # Cannot delete shift while in use
    assert client.delete(f"/api/admin/shifts/{shift_id}").status_code == 400

    # Export CSV with UTF-8 BOM
    today_str = date.today().isoformat()
    start_str = (date.today() - timedelta(days=7)).isoformat()
    r_csv = client.get(f"/api/admin/attendance/export?start_date={start_str}&end_date={today_str}")
    assert r_csv.status_code == 200
    text = r_csv.data.decode("utf-8")
    assert text.startswith("\ufeffTanggal,NIP,Nama Karyawan")
