from fastapi import APIRouter
from app.api.v1 import auth, categories, products, customers, orders, reservations, analytics

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(categories.router)
api_router.include_router(products.router)
api_router.include_router(customers.router)
api_router.include_router(orders.router)
api_router.include_router(reservations.router)
api_router.include_router(analytics.router)
