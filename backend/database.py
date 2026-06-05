# backend/database.py
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from models import Base

# =====================================================================
# POSTGRESQL CONNECTION STRING
# Format: postgresql://[user]:[password]@[host]:[port]/[database_name]
# =====================================================================
DATABASE_URL = "postgresql://postgres:open@localhost:5432/rooster_fuel_db"

# Create the Engine configured explicitly for PostgreSQL dialect processing
engine = create_engine(
    DATABASE_URL,
    pool_size=10,         # Keeps up to 10 active connection pipelines open
    max_overflow=20       # Allows bursting up to 20 extra pipelines during heavy loads
)

# Create our transaction session manager bound to the Postgres engine
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    """
    Looks at 'Base' in models.py, finds all defined schemas,
    and physically provisions the tables directly inside PostgreSQL.
    """
    print("Connecting to PostgreSQL database engine...")
    Base.metadata.create_all(bind=engine)
    print("PostgreSQL Schemas successfully mapped and tables created.")