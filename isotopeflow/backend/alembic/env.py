"""
Alembic environment configuration for IsotopeFlow.

Reads DATABASE_URL from the environment (via app.config.settings) so that
no credentials are ever hardcoded. Supports both online (live DB) and
offline (SQL script generation) migration modes.
"""

import os
import sys
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from alembic import context

# ---------------------------------------------------------------------------
# Make sure 'app' is importable from alembic/
# ---------------------------------------------------------------------------
# Alembic runs from isotopeflow/backend/, so this resolves correctly.
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# Import Base *after* sys.path is patched so all models are registered.
from app.database import Base  # noqa: E402
import app.models  # noqa: F401, E402  — registers all ORM models on Base.metadata

# ---------------------------------------------------------------------------
# Alembic Config object (wraps alembic.ini values)
# ---------------------------------------------------------------------------
config = context.config

# Inject DATABASE_URL from environment, overriding the empty placeholder in alembic.ini.
# Fall back to SQLite for local dev/testing without Docker.
database_url = os.environ.get("DATABASE_URL", "sqlite:///./test.db")
config.set_main_option("sqlalchemy.url", database_url)

# Interpret the config file for Python logging.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# This is the metadata object used for 'autogenerate' support.
target_metadata = Base.metadata


# ---------------------------------------------------------------------------
# Migration runner helpers
# ---------------------------------------------------------------------------

def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode (generates SQL script without a live DB).
    Useful for review before applying to production.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """
    Run migrations in 'online' mode against a live database connection.
    """
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
