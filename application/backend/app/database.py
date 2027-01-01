
import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker


DATABASE_PASSWORD_FILE = os.getenv("DATABASE_PASSWORD_FILE")

if DATABASE_PASSWORD_FILE:
    database_password = Path(DATABASE_PASSWORD_FILE).read_text().strip()

    database_url = URL.create(
        drivername="postgresql+psycopg",
        username=os.getenv("DB_USER", "taskflow_user"),
        password=database_password,
        host=os.getenv("DB_HOST", "postgres"),
        port=int(os.getenv("DB_PORT", "5432")),
        database=os.getenv("DB_NAME", "taskflow"),
    )

    engine = create_engine(
        database_url,
        pool_pre_ping=True,
    )

else:
    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "sqlite:///./taskflow.db"
    )

    connect_args = {}

    if DATABASE_URL.startswith("sqlite"):
        connect_args = {"check_same_thread": False}

    engine = create_engine(
        DATABASE_URL,
        connect_args=connect_args,
        pool_pre_ping=True,
    )


SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
