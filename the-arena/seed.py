"""Seed the database with mock hubs, a default event, and test users."""

from datetime import datetime, timezone, timedelta
from werkzeug.security import generate_password_hash
from models import db, Hub, Event, User


def seed_database():
    if Hub.query.first():
        return

    hubs = [
        Hub(
            name="ByteBrew Coffee",
            description="A cozy coffee shop with fast WiFi and plenty of outlets.",
            latitude=40.7128,
            longitude=-74.0060,
            address="123 Broadway, New York, NY",
            capacity=15,
        ),
        Hub(
            name="CodePark Central",
            description="Open-air co-working in the heart of the park.",
            latitude=40.7282,
            longitude=-73.7949,
            address="Central Park West, New York, NY",
            capacity=30,
        ),
        Hub(
            name="Hack Haven Library",
            description="Quiet, focused library space for deep work sessions.",
            latitude=40.7489,
            longitude=-73.9680,
            address="476 Fifth Ave, New York, NY",
            capacity=25,
        ),
        Hub(
            name="Pixel Pub",
            description="A lively pub with big screens and a hacker-friendly vibe.",
            latitude=40.7580,
            longitude=-73.9855,
            address="1515 Broadway, New York, NY",
            capacity=40,
        ),
        Hub(
            name="The Forge Makerspace",
            description="Equipped makerspace with 3D printers and electronics.",
            latitude=40.6892,
            longitude=-74.0445,
            address="10 South St, New York, NY",
            capacity=20,
        ),
        Hub(
            name="Rooftop Devs",
            description="Rooftop workspace with a stunning skyline view.",
            latitude=40.7061,
            longitude=-74.0087,
            address="250 Vesey St, New York, NY",
            capacity=12,
        ),
    ]
    db.session.add_all(hubs)

    now = datetime.now(timezone.utc)
    events = [
        Event(
            title="NYC Sports Hackathon 2026",
            description="Build real-time sports analytics dashboards while tracking live match data.",
            theme="sports",
            is_active=True,
            starts_at=now,
            ends_at=now + timedelta(hours=8),
            project_goal="Build a live sports stats tracker!",
        ),
        Event(
            title="Terminal Takeover",
            description="A CLI-themed hackathon. Build the coolest terminal tool in 4 hours.",
            theme="terminal",
            is_active=False,
            starts_at=now + timedelta(days=7),
            ends_at=now + timedelta(days=7, hours=4),
            project_goal="Create an innovative CLI utility!",
        ),
    ]
    db.session.add_all(events)

    demo_users = [
        User(
            username="alice",
            password_hash=generate_password_hash("password"),
            latitude=40.7130,
            longitude=-74.0062,
        ),
        User(
            username="bob",
            password_hash=generate_password_hash("password"),
            latitude=40.7135,
            longitude=-74.0058,
        ),
        User(
            username="charlie",
            password_hash=generate_password_hash("password"),
            latitude=40.7125,
            longitude=-74.0065,
        ),
    ]
    db.session.add_all(demo_users)

    db.session.commit()
    print("Database seeded successfully.")
