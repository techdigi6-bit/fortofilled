from flask import Blueprint, g, jsonify, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash
from app.db import get_db
from app.utils import load_current_user, serialize_user

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/")
def root_redirect():
    user = load_current_user()
    if not user:
        return redirect(url_for("auth.login_page"))
    if user["role"] == "hrd":
        return redirect(url_for("admin.dashboard_page"))
    return redirect(url_for("mobile.mobile_app"))


@auth_bp.route("/login", methods=["GET"])
def login_page():
    user = load_current_user()
    if user:
        if user["role"] == "hrd":
            return redirect(url_for("admin.dashboard_page"))
        return redirect(url_for("mobile.mobile_app"))
    return render_template("login.html")


@auth_bp.route("/api/auth/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email dan kata sandi wajib diisi."}), 400

    db = get_db()
    user = db.execute(
        "SELECT * FROM users WHERE lower(email) = ? OR lower(employee_code) = ?",
        (email, email),
    ).fetchone()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Email/NIP atau kata sandi salah."}), 401

    if not user["is_active"]:
        return jsonify({"error": "Akun Anda dinonaktifkan. Hubungi HRD."}), 403

    session.clear()
    session["user_id"] = user["id"]
    session["role"] = user["role"]
    loaded = load_current_user()
    redirect_to = "/admin" if user["role"] == "hrd" else "/m"
    return jsonify(
        {
            "message": "Login berhasil.",
            "user": serialize_user(loaded),
            "redirect": redirect_to,
        }
    )


@auth_bp.route("/api/auth/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"message": "Logout berhasil.", "redirect": "/login"})


@auth_bp.route("/logout", methods=["GET"])
def logout_page():
    session.clear()
    return redirect(url_for("auth.login_page"))


@auth_bp.route("/api/auth/me", methods=["GET"])
def api_me():
    user = getattr(g, "current_user", None) or load_current_user()
    if not user:
        return jsonify({"error": "Belum login."}), 401
    return jsonify({"user": serialize_user(user)})
