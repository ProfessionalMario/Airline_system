import logging
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from database import SessionLocal, init_db
from models import Airline, FuelProvider

logger = logging.getLogger("TarmacBackend")

app = FastAPI(
    title="Airport Fuel Management Core Engine",
    version="1.0.0"
)

# =====================================================================
# CORS INFRASTRUCTURE SETUP
# =====================================================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =====================================================================
# UTILITY CONTRACT ENGINE: HARDENED TIMELINE EXPIRATION EVALUATOR
# =====================================================================
def sync_and_compute_status(record, db: Session):
    """
    Parses the explicit DD/MM/YYYY string payload framework.
    Gracefully handles structural date variations and calculates real-time 
    expiration state, ensuring PostgreSQL and React stay perfectly aligned.
    """
    if not record.contract_end or not record.contract_start:
        record.renewal_status = "Malformed"
        return record

    try:
        # Flexible cleaning framework to eliminate hidden string anomalies
        clean_end_date = record.contract_end.strip()
        
        # Safe Multi-format Fallback Parsing Array
        parsed_date = None
        for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y"):
            try:
                parsed_date = datetime.strptime(clean_end_date, fmt).date()
                break
            except ValueError:
                continue

        if not parsed_date:
            raise ValueError(f"Unable to resolve date structure for entry: {clean_end_date}")

        current_date = datetime.now().date()
        computed_status = "Expired" if parsed_date < current_date else "Active"
        
        # Perform dynamic commit if status sync mismatch is caught
        if record.renewal_status != computed_status:
            record.renewal_status = computed_status
            db.add(record)
            db.commit()
            db.refresh(record)
            
    except Exception as e:
        logger.error(f"Time validation breakdown on record ID {record.id}: {str(e)}")
        # Graceful degradation state injection to preserve React render pipeline stability
        record.renewal_status = "Invalid Date Format"
    
    return record

# =====================================================================
# PYDANTIC INCOMING PAYLOAD SCHEMAS (Request/Response Validation)
# =====================================================================

# Creation Schemas (Requires complete payload data profiles)
class AirlineCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    code: str = Field(..., min_length=2, max_length=10)
    hq: str = Field(..., min_length=2, max_length=100)
    gstin: str = Field(..., min_length=15, max_length=15)
    contract_start: str = Field(..., min_length=10, max_length=10) 
    contract_end: str = Field(..., min_length=10, max_length=10)   
    renewal_status: Optional[str] = Field("Active", max_length=20)

class ProviderCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    price: float = Field(..., gt=0)
    gst: float = Field(..., ge=0)
    contract_start: str = Field(..., min_length=10, max_length=10) 
    contract_end: str = Field(..., min_length=10, max_length=10)   
    renewal_status: Optional[str] = Field("Active", max_length=20)


# Separation of Concerns: Dedicated Update Schemas (Prevents 422 mismatch validation drops)
class AirlineUpdate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    hq: str = Field(..., min_length=2, max_length=100)
    gstin: str = Field(..., min_length=15, max_length=15)
    contract_start: str = Field(..., min_length=8, max_length=15) # Relaxed bounds to allow sanitized modifications
    contract_end: str = Field(..., min_length=8, max_length=15)
    renewal_status: Optional[str] = Field("Active", max_length=20)

class ProviderUpdate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    price: float = Field(..., gt=0)
    gst: float = Field(..., ge=0)
    contract_start: str = Field(..., min_length=8, max_length=15)
    contract_end: str = Field(..., min_length=8, max_length=15)
    renewal_status: Optional[str] = Field("Active", max_length=20)


# Database Session Dependency Management
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.on_event("startup")
def startup_populate():
    logger.info("FastAPI service initialization triggered.")
    init_db()

# =====================================================================
# CORE OPERATIONS ROUTE HOOKS (API Endpoints)
# =====================================================================

@app.get("/api/v1/airlines")
def fetch_all_registered_airlines(db: Session = Depends(get_db)):
    logger.info("GET /api/v1/airlines called.")
    records = db.query(Airline).all()
    return [sync_and_compute_status(airline, db) for airline in records]

@app.post("/api/v1/airlines", status_code=status.HTTP_201_CREATED)
def register_new_airline(payload: AirlineCreate, db: Session = Depends(get_db)):
    logger.info(f"POST /api/v1/airlines triggered for: {payload.name}")
    
    existing = db.query(Airline).filter((Airline.code == payload.code) | (Airline.gstin == payload.gstin)).first()
    if existing:
        logger.warning(f"Aborting insert: Airline code/GSTIN uniqueness collision caught.")
        raise HTTPException(status_code=400, detail="Data Integrity Violation: Carrier profile already exists.")
    
    new_carrier = Airline(
        name=payload.name,
        code=payload.code,
        hq=payload.hq,
        gstin=payload.gstin,
        contract_start=payload.contract_start,
        contract_end=payload.contract_end,
        renewal_status=payload.renewal_status
    )
    
    db.add(new_carrier)
    db.commit() 
    db.refresh(new_carrier) 
    
    sync_and_compute_status(new_carrier, db)
    logger.info(f"Successfully committed row ID {new_carrier.id} to PostgreSQL.")
    return new_carrier

@app.get("/api/v1/providers")
def fetch_all_fuel_providers(db: Session = Depends(get_db)):
    logger.info("GET /api/v1/providers called.")
    records = db.query(FuelProvider).all()
    return [sync_and_compute_status(provider, db) for provider in records]

@app.post("/api/v1/providers", status_code=status.HTTP_201_CREATED)
def register_new_fuel_provider(payload: ProviderCreate, db: Session = Depends(get_db)):
    logger.info(f"POST /api/v1/providers triggered for: {payload.name}")
    
    new_supplier = FuelProvider(
        name=payload.name,
        price=payload.price,
        gst=payload.gst,
        contract_start=payload.contract_start,
        contract_end=payload.contract_end,
        renewal_status=payload.renewal_status
    )
    
    db.add(new_supplier)
    db.commit()
    db.refresh(new_supplier)
    
    sync_and_compute_status(new_supplier, db)
    logger.info(f"Successfully committed row ID {new_supplier.id} to PostgreSQL.")
    return new_supplier

@app.put("/api/v1/airlines/{airline_id}")
def update_airline(airline_id: int, payload: AirlineUpdate, db: Session = Depends(get_db)):
    logger.info(f"PUT /api/v1/airlines/{airline_id} triggered.")
    db_airline = db.query(Airline).filter(Airline.id == airline_id).first()
    if not db_airline:
        raise HTTPException(status_code=404, detail="Airline record not found.")
    
    db_airline.name = payload.name
    db_airline.hq = payload.hq
    db_airline.gstin = payload.gstin
    db_airline.contract_start = payload.contract_start
    db_airline.contract_end = payload.contract_end
    if payload.renewal_status:
        db_airline.renewal_status = payload.renewal_status
    
    db.commit()
    db.refresh(db_airline)
    
    sync_and_compute_status(db_airline, db)
    logger.info(f"Successfully updated airline ID {airline_id} in PostgreSQL.")
    return db_airline

@app.delete("/api/v1/airlines/{airline_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_airline(airline_id: int, db: Session = Depends(get_db)):
    logger.info(f"DELETE /api/v1/airlines/{airline_id} triggered.")
    db_airline = db.query(Airline).filter(Airline.id == airline_id).first()
    if not db_airline:
        raise HTTPException(status_code=404, detail="Airline record not found.")
    
    db.delete(db_airline)
    db.commit()
    logger.info(f"Successfully purged airline ID {airline_id} from PostgreSQL.")
    return None

@app.put("/api/v1/providers/{provider_id}")
def update_provider(provider_id: int, payload: ProviderUpdate, db: Session = Depends(get_db)):
    logger.info(f"PUT /api/v1/providers/{provider_id} triggered.")
    db_provider = db.query(FuelProvider).filter(FuelProvider.id == provider_id).first()
    if not db_provider:
        raise HTTPException(status_code=404, detail="Fuel provider record not found.")
    
    db_provider.name = payload.name
    db_provider.price = payload.price
    db_provider.gst = payload.gst
    db_provider.contract_start = payload.contract_start
    db_provider.contract_end = payload.contract_end
    if payload.renewal_status:
        db_provider.renewal_status = payload.renewal_status
    
    db.commit()
    db.refresh(db_provider)
    
    sync_and_compute_status(db_provider, db)
    logger.info(f"Successfully updated provider ID {provider_id} in PostgreSQL.")
    return db_provider

@app.delete("/api/v1/providers/{provider_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_provider(provider_id: int, db: Session = Depends(get_db)):
    logger.info(f"DELETE /api/v1/providers/{provider_id} triggered.")
    db_provider = db.query(FuelProvider).filter(FuelProvider.id == provider_id).first()
    if not db_provider:
        raise HTTPException(status_code=404, detail="Fuel provider record not found.")
    
    db.delete(db_provider)
    db.commit()
    logger.info(f"Successfully purged provider ID {provider_id} from PostgreSQL.")