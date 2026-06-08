from datetime import datetime, date, time
from typing import Optional
from pydantic import BaseModel
from app.models.reservation import ReservationStatus
from app.schemas.customer import CustomerOut


class ReservationCreate(BaseModel):
    customer_id: int
    reservation_date: date
    reservation_time: time
    guest_count: int
    notes: Optional[str] = None


class ReservationUpdate(BaseModel):
    status: Optional[ReservationStatus] = None
    reservation_date: Optional[date] = None
    reservation_time: Optional[time] = None
    guest_count: Optional[int] = None
    notes: Optional[str] = None


class ReservationOut(BaseModel):
    id: int
    customer_id: int
    reservation_date: date
    reservation_time: time
    guest_count: int
    status: ReservationStatus
    notes: Optional[str] = None
    created_at: datetime
    customer: Optional[CustomerOut] = None

    class Config:
        from_attributes = True
