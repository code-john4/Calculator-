import os
import sys
import math
import uuid
from datetime import datetime, timezone

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from flask import (
    Flask,
    render_template,
    redirect,
    url_for,
    request,
    flash,
    g,
    send_from_directory,
)
from flask_login import (
    LoginManager,
    login_user,
    logout_user,
    login_required,
    current_user,
)
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

from flask_cors import CORS

from models import db, User, Hub, Squad, Project, Event, Vote, squad_members
from api import api as api_blueprint

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp", "pdf", "zip"}

app = Flask(__name__)
app.config["SECRET_KEY"] = "arena-secret-key-change-in-production"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///" + os.path.join(BASE_DIR, "arena.db")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024

db.init_app(app)
CORS(app, resources={r"/api/*": {"origins": "*"}})
app.register_blueprint(api_blueprint)
login_manager = LoginManager(app)
login_manager.login_view = "login"
login_manager.login_message_category = "info"


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


def _haversine(lat1, lon1, lat2, lon2):
    R = 6371
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def _get_active_event():
    return Event.query.filter_by(is_active=True).first()


@app.before_request
def inject_theme():
    event = _get_active_event()
    g.active_event = event
    g.theme = event.theme if event else "sports"


@app.context_processor
def theme_context():
    return {"active_event": g.active_event, "theme": g.theme}


# ── Auth ─────────────────────────────────────────────────────────────

@app.route("/")
def index():
    if current_user.is_authenticated:
        return redirect(url_for("dashboard"))
    return render_template("index.html")


@app.route("/register", methods=["GET", "POST"])
def register():
    if current_user.is_authenticated:
        return redirect(url_for("dashboard"))
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        if not username or not password:
            flash("Username and password are required.", "error")
            return redirect(url_for("register"))
        if User.query.filter_by(username=username).first():
            flash("Username already taken.", "error")
            return redirect(url_for("register"))
        user = User(
            username=username,
            password_hash=generate_password_hash(password),
        )
        db.session.add(user)
        db.session.commit()
        login_user(user)
        flash("Welcome to The Arena!", "success")
        return redirect(url_for("dashboard"))
    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if current_user.is_authenticated:
        return redirect(url_for("dashboard"))
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        user = User.query.filter_by(username=username).first()
        if user and check_password_hash(user.password_hash, password):
            login_user(user)
            flash("Logged in.", "success")
            return redirect(url_for("dashboard"))
        flash("Invalid credentials.", "error")
        return redirect(url_for("login"))
    return render_template("login.html")


@app.route("/logout")
@login_required
def logout():
    logout_user()
    flash("Logged out.", "info")
    return redirect(url_for("index"))


# ── Dashboard & Hubs ─────────────────────────────────────────────────

@app.route("/dashboard")
@login_required
def dashboard():
    hubs = Hub.query.filter_by(is_active=True).all()
    user_lat = current_user.latitude
    user_lon = current_user.longitude
    hubs_with_dist = []
    for h in hubs:
        dist = _haversine(user_lat, user_lon, h.latitude, h.longitude)
        count = User.query.filter_by(checked_in_hub_id=h.id).count()
        hubs_with_dist.append((h, round(dist, 2), count))
    hubs_with_dist.sort(key=lambda x: x[1])

    user_squad = None
    if current_user.checked_in_hub_id:
        event = _get_active_event()
        if event:
            user_squad = (
                Squad.query.filter_by(hub_id=current_user.checked_in_hub_id, event_id=event.id)
                .filter(Squad.members.any(id=current_user.id))
                .first()
            )
    return render_template("dashboard.html", hubs=hubs_with_dist, user_squad=user_squad)


@app.route("/set-location", methods=["POST"])
@login_required
def set_location():
    lat = request.form.get("latitude", type=float)
    lon = request.form.get("longitude", type=float)
    if lat is not None and lon is not None:
        current_user.latitude = lat
        current_user.longitude = lon
        db.session.commit()
        flash("Location updated.", "success")
    return redirect(url_for("dashboard"))


@app.route("/checkin/<int:hub_id>", methods=["POST"])
@login_required
def checkin(hub_id):
    hub = db.session.get(Hub, hub_id)
    if not hub:
        flash("Hub not found.", "error")
        return redirect(url_for("dashboard"))

    current_user.checked_in_hub_id = hub.id
    db.session.commit()
    flash(f"Checked in to {hub.name}!", "success")

    _try_form_squad(hub)
    return redirect(url_for("dashboard"))


@app.route("/checkout", methods=["POST"])
@login_required
def checkout():
    current_user.checked_in_hub_id = None
    db.session.commit()
    flash("Checked out.", "info")
    return redirect(url_for("dashboard"))


def _try_form_squad(hub):
    event = _get_active_event()
    if not event:
        return

    checked_in = User.query.filter_by(checked_in_hub_id=hub.id).all()
    existing_squad = Squad.query.filter_by(hub_id=hub.id, event_id=event.id).first()

    if existing_squad:
        for u in checked_in:
            if u not in existing_squad.members:
                existing_squad.members.append(u)
        db.session.commit()
        return

    if len(checked_in) >= 3:
        squad_name = f"Squad {hub.name[:12]}#{uuid.uuid4().hex[:4].upper()}"
        squad = Squad(name=squad_name, hub_id=hub.id, event_id=event.id)
        db.session.add(squad)
        db.session.flush()
        for u in checked_in:
            squad.members.append(u)
        db.session.commit()
        flash("A new Squad has been formed!", "success")


# ── Squad Dashboard ──────────────────────────────────────────────────

@app.route("/squad/<int:squad_id>")
@login_required
def squad_view(squad_id):
    squad = db.session.get(Squad, squad_id)
    if not squad:
        flash("Squad not found.", "error")
        return redirect(url_for("dashboard"))
    return render_template("squad.html", squad=squad)


# ── Project Submission ───────────────────────────────────────────────

@app.route("/squad/<int:squad_id>/submit", methods=["GET", "POST"])
@login_required
def submit_project(squad_id):
    squad = db.session.get(Squad, squad_id)
    if not squad:
        flash("Squad not found.", "error")
        return redirect(url_for("dashboard"))

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        description = request.form.get("description", "").strip()
        link = request.form.get("link", "").strip()
        if not name:
            flash("Project name is required.", "error")
            return redirect(url_for("submit_project", squad_id=squad_id))

        asset_filename = ""
        file = request.files.get("asset")
        if file and file.filename and _allowed_file(file.filename):
            fname = secure_filename(file.filename)
            unique_name = f"{uuid.uuid4().hex}_{fname}"
            os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
            file.save(os.path.join(app.config["UPLOAD_FOLDER"], unique_name))
            asset_filename = unique_name

        if squad.project:
            squad.project.name = name
            squad.project.description = description
            squad.project.link = link
            if asset_filename:
                squad.project.asset_filename = asset_filename
        else:
            project = Project(
                name=name,
                description=description,
                link=link,
                asset_filename=asset_filename,
                squad_id=squad.id,
            )
            db.session.add(project)
        db.session.commit()
        flash("Project submitted!", "success")
        return redirect(url_for("squad_view", squad_id=squad.id))

    return render_template("project_form.html", squad=squad)


@app.route("/uploads/<filename>")
def uploaded_file(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)


# ── Voting ───────────────────────────────────────────────────────────

@app.route("/vote/<int:project_id>", methods=["POST"])
@login_required
def vote(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        flash("Project not found.", "error")
        return redirect(url_for("leaderboard"))

    existing = Vote.query.filter_by(user_id=current_user.id, project_id=project_id).first()
    if existing:
        flash("You already voted for this project.", "info")
    else:
        db.session.add(Vote(user_id=current_user.id, project_id=project_id))
        project.votes += 1
        db.session.commit()
        flash("Vote recorded!", "success")
    return redirect(url_for("leaderboard"))


# ── Leaderboard ──────────────────────────────────────────────────────

@app.route("/leaderboard")
def leaderboard():
    projects = Project.query.order_by(Project.votes.desc()).all()
    badges = {}
    for i, p in enumerate(projects):
        if i == 0:
            badges[p.id] = ("gold", "Trophy")
        elif i == 1:
            badges[p.id] = ("silver", "2nd Place")
        elif i == 2:
            badges[p.id] = ("bronze", "3rd Place")
    return render_template("leaderboard.html", projects=projects, badges=badges)


# ── Admin: Theme Switch ─────────────────────────────────────────────

@app.route("/admin/theme", methods=["GET", "POST"])
@login_required
def admin_theme():
    events = Event.query.all()
    if request.method == "POST":
        event_id = request.form.get("event_id", type=int)
        if event_id:
            Event.query.update({"is_active": False})
            ev = db.session.get(Event, event_id)
            if ev:
                ev.is_active = True
                db.session.commit()
                flash(f"Active event set to: {ev.title} ({ev.theme} mode)", "success")
        return redirect(url_for("admin_theme"))
    return render_template("admin_theme.html", events=events)


# ── Bootstrap ────────────────────────────────────────────────────────

with app.app_context():
    db.create_all()
    from seed import seed_database
    seed_database()


if __name__ == "__main__":
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    app.run(debug=True, host="0.0.0.0", port=5000)
