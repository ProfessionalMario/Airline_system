from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import declarative_base, relationship
import datetime

Base = declarative_base()

class Airline(Base):
    __tablename__ = 'airlines'

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    code = Column(String(10), unique=True, nullable=False)
    hq = Column(String(100), nullable=False)
    gstin = Column(String(15), unique=True, nullable=False)
    
    # Contract Lifecycle & Compliance Extensions
    contract_start = Column(String(20), nullable=True)   # Stores date in DD/MM/YYYY string format
    contract_end = Column(String(20), nullable=True)     # Stores date in DD/MM/YYYY string format
    renewal_status = Column(String(20), nullable=True, default="Active") # Active / Expired
    
    # Relationships
    invoices = relationship("Invoice", back_populates="airline")


class FuelProvider(Base):
    __tablename__ = 'fuel_providers'

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    price = Column(Float, nullable=False)  # Baseline rate
    gst = Column(Float, nullable=False)    # Tax baseline
    
    # Contract Lifecycle & Compliance Extensions
    contract_start = Column(String(20), nullable=True)   # Stores date in DD/MM/YYYY string format
    contract_end = Column(String(20), nullable=True)     # Stores date in DD/MM/YYYY string format
    renewal_status = Column(String(20), nullable=True, default="Active") # Active / Expired


class Invoice(Base):
    """
    INVOICE GENERATION ENGINE: Captures transaction history
    and logs final compiled costs.
    """
    __tablename__ = 'invoices'

    id = Column(Integer, primary_key=True, autoincrement=True)
    flight_number = Column(String(20), nullable=False)
    airline_id = Column(Integer, ForeignKey('airlines.id'), nullable=False)
    provider_name = Column(String(100), nullable=False) # Hardcoded snapshot at billing time
    volume_liters = Column(Float, nullable=False)
    calculated_rate = Column(Float, nullable=False)
    tax_applied = Column(Float, nullable=False)
    total_cost = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    airline = relationship("Airline", back_populates="invoices")