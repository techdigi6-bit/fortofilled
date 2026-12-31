from flask import Flask
from app.config import Config
from app.db import close_db, init_db, seed_db
from app.routes.auth import auth_bp
from app.routes.mobile import mobile_bp
from app.routes.admin import admin_bp


def create_app(test_config=None):
    app = Flask(__name__, static_folder="static", template_folder="templates")
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    app.teardown_appcontext(close_db)

    app.register_blueprint(auth_bp)
    app.register_blueprint(mobile_bp)
    app.register_blueprint(admin_bp)

    with app.app_context():
        init_db()
        if not app.config.get("TESTING"):
            seed_db()

    return app
