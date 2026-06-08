from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.reservation import ReservationCreate, ReservationUpdate, ReservationOut
from app.models.reservation import ReservationStatus
from app.api.deps import get_current_user
from app import crud

router = APIRouter(prefix="/reservations", tags=["Reservations"])


@router.get("", response_model=List[ReservationOut], dependencies=[Depends(get_current_user)])
def list_reservations(
    skip: int = 0,
    limit: int = 50,
    status: Optional[ReservationStatus] = None,
    for_date: Optional[date] = None,
    customer_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    return crud.get_reservations(db, skip=skip, limit=limit, status=status,
                                 for_date=for_date, customer_id=customer_id)


@router.post("", response_model=ReservationOut)
def create_reservation(reservation_in: ReservationCreate, db: Session = Depends(get_db)):
    customer = crud.get_customer(db, reservation_in.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return crud.create_reservation(db, reservation_in)


@router.get("/{reservation_id}", response_model=ReservationOut, dependencies=[Depends(get_current_user)])
def get_reservation(reservation_id: int, db: Session = Depends(get_db)):
    reservation = crud.get_reservation(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservation


@router.put("/{reservation_id}", response_model=ReservationOut, dependencies=[Depends(get_current_user)])
def update_reservation(reservation_id: int, reservation_in: ReservationUpdate, db: Session = Depends(get_db)):
    reservation = crud.get_reservation(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return crud.update_reservation(db, reservation, reservation_in)
