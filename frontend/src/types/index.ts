// Shared TypeScript types matching backend schemas

export type UserRole = 'admin' | 'staff'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface Category {
  id: number
  name: string
  description: string | null
  image_url: string | null
  sort_order: number
  active: boolean
  product_count?: number
}

export interface Product {
  id: number
  category_id: number
  name: string
  description: string | null
  image_url: string | null
  price: number
  available: boolean
  created_at: string
  updated_at: string
  category?: Category
}

export interface Customer {
  id: number
  telegram_id: number | null
  full_name: string
  phone_number: string | null
  created_at: string
}

export type OrderStatus = 'new' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
export type OrderType = 'delivery' | 'pickup'

export interface OrderItem {
  id: number
  product_id: number
  quantity: number
  unit_price: number
  subtotal: number
  product?: Product
}

export interface Order {
  id: number
  customer_id: number
  status: OrderStatus
  order_type: OrderType
  total_amount: number
  notes: string | null
  created_at: string
  updated_at: string
  customer?: Customer
  items: OrderItem[]
}

export type ReservationStatus = 'pending' | 'confirmed' | 'rejected' | 'completed'

export interface Reservation {
  id: number
  customer_id: number
  reservation_date: string
  reservation_time: string
  guest_count: number
  status: ReservationStatus
  notes: string | null
  created_at: string
  customer?: Customer
}

export interface DashboardStats {
  orders_today: number
  active_orders: number
  reservations_today: number
  revenue_today: number
  revenue_total: number
}

export interface DailySale {
  date: string
  orders: number
  revenue: number
}

export interface TopProduct {
  id: number
  name: string
  total_sold: number
  total_revenue: number
}
