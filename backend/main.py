# backend/main.py
import os
import logging
from database import init_db, SessionLocal
from models import Airline

# 1. ENSURE LOGS DIRECTORY EXISTS
LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "logs")
os.makedirs(LOG_DIR, exist_ok=True)
LOG_FILE_PATH = os.path.join(LOG_DIR, "backend.log")

# 2. CONFIGURE PRODUCTION-GRADE FILE LOGGER
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [Module: %(module)s] -> %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    handlers=[
        # This handler pipes logs straight into a persistent file
        logging.FileHandler(LOG_FILE_PATH, encoding="utf-8")
    ]
)
logger = logging.getLogger("TarmacBackend")

def test_run():
    # Now these strings will be cleanly written to your log file, not spilled onto the console
    logger.info("Initializing system nodes...")
    
    # Boot up the database and map PostgreSQL tables
    init_db()
    
    session = SessionLocal()
    
    try:
        logger.info("Attempting verification insert against PostgreSQL instance...")
        
        existing = session.query(Airline).filter_by(code="AI").first()
        if not existing:
            test_carrier = Airline(
                name="Air India",
                code="AI",
                hq="New Delhi",
                gstin="07AAAAC1234A1Z1"
            )
            session.add(test_carrier)
            session.commit()
            logger.info(f"Successfully committed test record to database: {test_carrier.name} [{test_carrier.code}]")
        else:
            logger.info(f"Test record already verified in PostgreSQL storage: {existing.name}")
            
    except Exception as e:
        session.rollback()
        logger.error(f"Critical Database operation failed: {str(e)}", exc_info=True)
        
    finally:
        session.close()
        logger.info("System loop test finalized. Session safely terminated.")

if __name__ == "__main__":
    test_run()