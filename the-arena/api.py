"""REST API blueprint for The Arena mobile app.

All endpoints return JSON. Authentication uses token-based sessions
via a simple token stored in the User model.
"""

import math
import os
import uuid

from flask import Blueprint, jsonify, request, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from functools import wraps

from models import db, User, Hub, Squad, Project, Event, Vote

api = Blueprint("api", __name__, url_prefix="/api")

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp", "pdf", "zip"}


def _allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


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


def _get_active_event():
    return Event.query.filter_by(is_active=True).first()


def _user_to_dict(user):
    return {
        "id": user.id,
        "username": user.username,
        "latitude": user.latitude,
        "longitude": user.longitude,
        "checked_in_hub_id": user.checked_in_hub_id,
    }


def _hub_to_dict(hub, distance=None, checked_in_count=None):
    d = {
        "id": hub.id,
        "name": hub.name,
        "description": hub.description,
        "latitude": hub.latitude,
        "longitude": hub.longitude,
        "address": hub.address,
        "capacity": hub.capacity,
        "is_active": hub.is_active,
    }
    if distance is not None:
        d["distance_km"] = distance
    if checked_in_count is not None:
        d["checked_in_count"] = checked_in_count
    return d


def _squad_to_dict(squad):
    return {
        "id": squad.id,
        "name": squad.name,
        "hub_id": squad.hub_id,
        "hub_name": squad.hub.name if squad.hub else None,
        "event_id": squad.event_id,
        "event_title": squad.event.title if squad.event else None,
        "event_ends_at": squad.event.ends_at.isoformat() if squad.event else None,
        "project_goal": squad.event.project_goal if squad.event else None,
        "members": [{"id": m.id, "username": m.username} for m in squad.members],
        "project": _project_to_dict(squad.project) if squad.project else None,
        "created_at": squad.created_at.isoformat(),
    }


def _project_to_dict(project):
    return {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "link": project.link,
        "asset_filename": project.asset_filename,
        "asset_url": f"/uploads/{project.asset_filename}" if project.asset_filename else None,
        "squad_id": project.squad_id,
        "squad_name": project.squad.name if project.squad else None,
        "votes": project.votes,
        "submitted_at": project.submitted_at.isoformat(),
    }


def _event_to_dict(event):
    return {
        "id": event.id,
        "title": event.title,
        "description": event.description,
        "theme": event.theme,
        "is_active": event.is_active,
        "starts_at": event.starts_at.isoformat(),
        "ends_at": event.ends_at.isoformat(),
        "project_goal": event.project_goal,
    }


# ── Auth decorator ───────────────────────────────────────────────────

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get("Authorization", "").replace("Bearer ", "")
        if not token:
            return jsonify({"error": "Missing authorization token"}), 401
        user = User.query.filter_by(api_token=token).first()
        if not user:
            return jsonify({"error": "Invalid or expired token"}), 401
        request.current_user = user
        return f(*args, **kwargs)
    return decorated


# ── Auth endpoints ───────────────────────────────────────────────────

@api.route("/auth/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    username = data.get("username", "").strip()
    password = data.get("password", "")
    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400
    if User.query.filter_by(username=username).first():
        return jsonify({"error": "Username already taken"}), 409
    token = uuid.uuid4().hex
    user = User(
        username=username,
        password_hash=generate_password_hash(password),
        api_token=token,
    )
    db.session.add(user)
    db.session.commit()
    return jsonify({"token": token, "user": _user_to_dict(user)}), 201


@api.route("/auth/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    username = data.get("username", "").strip()
    password = data.get("password", "")
    user = User.query.filter_by(username=username).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid credentials"}), 401
    token = uuid.uuid4().hex
    user.api_token = token
    db.session.commit()
    return jsonify({"token": token, "user": _user_to_dict(user)})


# ── Theme endpoint ───────────────────────────────────────────────────

THEME_CONFIGS = {
    "sports": {
        "name": "sports",
        "display_name": "Sports Mode",
        "colors": {
            "primary": "#ff4500",
            "secondary": "#ff6b35",
            "background": "#0d1117",
            "surface": "#161b22",
            "card": "#1c2333",
            "text": "#e6edf3",
            "textSecondary": "#8b949e",
            "accent": "#ff4500",
            "success": "#2ea44f",
            "error": "#f85149",
            "border": "#30363d",
            "navBackground": "#0d1117",
            "navText": "#ffffff",
            "badgeBackground": "#ff4500",
        },
        "fonts": {
            "heading": "System",
            "body": "System",
            "mono": "Courier",
        },
        "assets": {
            "logo_prefix": "sports",
        },
        "labels": {
            "checked_in": "checked in",
            "check_in_button": "Check In",
            "checkout_button": "Check Out",
            "vote_button": "Vote",
            "vote_label": "votes",
            "hub_header": "Nearby Hubs",
            "dashboard_header": "Your Arena Dashboard",
            "leaderboard_header": "Leaderboard",
        },
    },
    "terminal": {
        "name": "terminal",
        "display_name": "Terminal Mode",
        "colors": {
            "primary": "#00ff41",
            "secondary": "#00cc33",
            "background": "#0a0e0a",
            "surface": "#0d120d",
            "card": "#111611",
            "text": "#00ff41",
            "textSecondary": "#00cc33",
            "accent": "#00ff41",
            "success": "#00ff41",
            "error": "#ff3333",
            "border": "#00ff41",
            "navBackground": "#0a0e0a",
            "navText": "#00ff41",
            "badgeBackground": "#00ff41",
        },
        "fonts": {
            "heading": "Courier",
            "body": "Courier",
            "mono": "Courier",
        },
        "assets": {
            "logo_prefix": "terminal",
        },
        "labels": {
            "checked_in": "connected",
            "check_in_button": "$ checkin",
            "checkout_button": "$ checkout",
            "vote_button": "+1",
            "vote_label": "pts",
            "hub_header": "> ACTIVE_HUBS",
            "dashboard_header": "> DASHBOARD",
            "leaderboard_header": "> LEADERBOARD",
        },
    },
}


@api.route("/theme", methods=["GET"])
def api_theme():
    event = _get_active_event()
    theme_key = event.theme if event else "sports"
    config = THEME_CONFIGS.get(theme_key, THEME_CONFIGS["sports"]).copy()
    if event:
        config["event"] = _event_to_dict(event)
    return jsonify(config)


# ── Hub endpoints ────────────────────────────────────────────────────

@api.route("/hubs", methods=["GET"])
@token_required
def api_hubs():
    lat = request.args.get("latitude", type=float, default=request.current_user.latitude)
    lon = request.args.get("longitude", type=float, default=request.current_user.longitude)
    hubs = Hub.query.filter_by(is_active=True).all()
    result = []
    for h in hubs:
        dist = round(_haversine(lat, lon, h.latitude, h.longitude), 2)
        count = User.query.filter_by(checked_in_hub_id=h.id).count()
        result.append(_hub_to_dict(h, distance=dist, checked_in_count=count))
    result.sort(key=lambda x: x["distance_km"])
    return jsonify({"hubs": result, "user_location": {"latitude": lat, "longitude": lon}})


@api.route("/hubs/<int:hub_id>/checkin", methods=["POST"])
@token_required
def api_checkin(hub_id):
    hub = db.session.get(Hub, hub_id)
    if not hub:
        return jsonify({"error": "Hub not found"}), 404
    user = request.current_user
    user.checked_in_hub_id = hub.id
    db.session.commit()
    squad_formed = _api_try_form_squad(hub)
    user_squad = None
    event = _get_active_event()
    if event:
        sq = (
            Squad.query.filter_by(hub_id=hub.id, event_id=event.id)
            .filter(Squad.members.any(id=user.id))
            .first()
        )
        if sq:
            user_squad = _squad_to_dict(sq)
    return jsonify({
        "message": f"Checked in to {hub.name}",
        "hub": _hub_to_dict(hub),
        "squad_formed": squad_formed,
        "squad": user_squad,
        "user": _user_to_dict(user),
    })


@api.route("/checkout", methods=["POST"])
@token_required
def api_checkout():
    user = request.current_user
    user.checked_in_hub_id = None
    db.session.commit()
    return jsonify({"message": "Checked out", "user": _user_to_dict(user)})


@api.route("/location", methods=["POST"])
@token_required
def api_set_location():
    data = request.get_json(silent=True) or {}
    lat = data.get("latitude")
    lon = data.get("longitude")
    if lat is None or lon is None:
        return jsonify({"error": "latitude and longitude required"}), 400
    user = request.current_user
    user.latitude = float(lat)
    user.longitude = float(lon)
    db.session.commit()
    return jsonify({"message": "Location updated", "user": _user_to_dict(user)})


def _api_try_form_squad(hub):
    event = _get_active_event()
    if not event:
        return False
    checked_in = User.query.filter_by(checked_in_hub_id=hub.id).all()
    existing = Squad.query.filter_by(hub_id=hub.id, event_id=event.id).first()
    if existing:
        for u in checked_in:
            if u not in existing.members:
                existing.members.append(u)
        db.session.commit()
        return False
    if len(checked_in) >= 3:
        squad_name = f"Squad {hub.name[:12]}#{uuid.uuid4().hex[:4].upper()}"
        squad = Squad(name=squad_name, hub_id=hub.id, event_id=event.id)
        db.session.add(squad)
        db.session.flush()
        for u in checked_in:
            squad.members.append(u)
        db.session.commit()
        return True
    return False


# ── Squad endpoints ──────────────────────────────────────────────────

@api.route("/squad/me", methods=["GET"])
@token_required
def api_my_squad():
    user = request.current_user
    if not user.checked_in_hub_id:
        return jsonify({"squad": None, "message": "Not checked in to any hub"})
    event = _get_active_event()
    if not event:
        return jsonify({"squad": None, "message": "No active event"})
    squad = (
        Squad.query.filter_by(hub_id=user.checked_in_hub_id, event_id=event.id)
        .filter(Squad.members.any(id=user.id))
        .first()
    )
    if not squad:
        return jsonify({"squad": None, "message": "No squad formed yet"})
    return jsonify({"squad": _squad_to_dict(squad)})


@api.route("/squad/<int:squad_id>", methods=["GET"])
@token_required
def api_squad_detail(squad_id):
    squad = db.session.get(Squad, squad_id)
    if not squad:
        return jsonify({"error": "Squad not found"}), 404
    return jsonify({"squad": _squad_to_dict(squad)})


# ── Project endpoints ────────────────────────────────────────────────

@api.route("/squad/<int:squad_id>/project", methods=["POST"])
@token_required
def api_submit_project(squad_id):
    squad = db.session.get(Squad, squad_id)
    if not squad:
        return jsonify({"error": "Squad not found"}), 404
    name = request.form.get("name", "").strip()
    description = request.form.get("description", "").strip()
    link = request.form.get("link", "").strip()
    if not name:
        return jsonify({"error": "Project name is required"}), 400
    asset_filename = ""
    file = request.files.get("asset")
    if file and file.filename and _allowed_file(file.filename):
        fname = secure_filename(file.filename)
        unique_name = f"{uuid.uuid4().hex}_{fname}"
        upload_dir = current_app.config["UPLOAD_FOLDER"]
        os.makedirs(upload_dir, exist_ok=True)
        file.save(os.path.join(upload_dir, unique_name))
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
    return jsonify({
        "message": "Project submitted",
        "project": _project_to_dict(squad.project),
    }), 201


# ── Leaderboard & Voting ────────────────────────────────────────────

@api.route("/leaderboard", methods=["GET"])
@token_required
def api_leaderboard():
    projects = Project.query.order_by(Project.votes.desc()).all()
    result = []
    for i, p in enumerate(projects):
        d = _project_to_dict(p)
        if i == 0:
            d["badge"] = "gold"
        elif i == 1:
            d["badge"] = "silver"
        elif i == 2:
            d["badge"] = "bronze"
        else:
            d["badge"] = None
        result.append(d)
    return jsonify({"projects": result})


@api.route("/vote/<int:project_id>", methods=["POST"])
@token_required
def api_vote(project_id):
    project = db.session.get(Project, project_id)
    if not project:
        return jsonify({"error": "Project not found"}), 404
    user = request.current_user
    existing = Vote.query.filter_by(user_id=user.id, project_id=project_id).first()
    if existing:
        return jsonify({"error": "You already voted for this project"}), 409
    db.session.add(Vote(user_id=user.id, project_id=project_id))
    project.votes += 1
    db.session.commit()
    return jsonify({
        "message": "Vote recorded",
        "project": _project_to_dict(project),
    })


# ── Events (admin) ──────────────────────────────────────────────────

@api.route("/events", methods=["GET"])
@token_required
def api_events():
    events = Event.query.all()
    return jsonify({"events": [_event_to_dict(e) for e in events]})


@api.route("/events/<int:event_id>/activate", methods=["POST"])
@token_required
def api_activate_event(event_id):
    ev = db.session.get(Event, event_id)
    if not ev:
        return jsonify({"error": "Event not found"}), 404
    Event.query.update({"is_active": False})
    ev.is_active = True
    db.session.commit()
    return jsonify({
        "message": f"Active event set to: {ev.title}",
        "event": _event_to_dict(ev),
    })


# ── User status ──────────────────────────────────────────────────────

@api.route("/me", methods=["GET"])
@token_required
def api_me():
    user = request.current_user
    hub = None
    if user.checked_in_hub_id:
        h = db.session.get(Hub, user.checked_in_hub_id)
        if h:
            hub = _hub_to_dict(h)
    squad = None
    event = _get_active_event()
    if event and user.checked_in_hub_id:
        sq = (
            Squad.query.filter_by(hub_id=user.checked_in_hub_id, event_id=event.id)
            .filter(Squad.members.any(id=user.id))
            .first()
        )
        if sq:
            squad = _squad_to_dict(sq)
    return jsonify({
        "user": _user_to_dict(user),
        "checked_in_hub": hub,
        "squad": squad,
        "active_event": _event_to_dict(event) if event else None,
    })
