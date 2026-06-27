from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from datetime import datetime, timezone

db = SQLAlchemy()


squad_members = db.Table(
    "squad_members",
    db.Column("user_id", db.Integer, db.ForeignKey("user.id"), primary_key=True),
    db.Column("squad_id", db.Integer, db.ForeignKey("squad.id"), primary_key=True),
)


class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    api_token = db.Column(db.String(64), unique=True, nullable=True)
    latitude = db.Column(db.Float, default=40.7128)
    longitude = db.Column(db.Float, default=-74.0060)
    checked_in_hub_id = db.Column(db.Integer, db.ForeignKey("hub.id"), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    checked_in_hub = db.relationship("Hub", backref="checked_in_users")
    squads = db.relationship("Squad", secondary=squad_members, backref="members")


class Hub(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.String(300), default="")
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    address = db.Column(db.String(250), default="")
    capacity = db.Column(db.Integer, default=20)
    is_active = db.Column(db.Boolean, default=True)


class Squad(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    hub_id = db.Column(db.Integer, db.ForeignKey("hub.id"), nullable=False)
    event_id = db.Column(db.Integer, db.ForeignKey("event.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    hub = db.relationship("Hub", backref="squads")
    event = db.relationship("Event", backref="squads")


class Project(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, default="")
    link = db.Column(db.String(500), default="")
    asset_filename = db.Column(db.String(250), default="")
    squad_id = db.Column(db.Integer, db.ForeignKey("squad.id"), nullable=False)
    votes = db.Column(db.Integer, default=0)
    submitted_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    squad = db.relationship("Squad", backref=db.backref("project", uselist=False))


class Event(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, default="")
    theme = db.Column(db.String(30), nullable=False, default="sports")
    is_active = db.Column(db.Boolean, default=False)
    starts_at = db.Column(db.DateTime, nullable=False)
    ends_at = db.Column(db.DateTime, nullable=False)
    project_goal = db.Column(db.String(300), default="Build something amazing!")


class Vote(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    project_id = db.Column(db.Integer, db.ForeignKey("project.id"), nullable=False)

    __table_args__ = (db.UniqueConstraint("user_id", "project_id"),)
