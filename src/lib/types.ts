export interface SubcategoryItem {
  name: string;
  slug: string;
}

export interface ProductSpecGroup {
  group: string;
  items: Array<{
    name: string;
    value: string;
  }>;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  full_description?: string | null;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  subcategory_slug?: string | null;
  brand?: string | null;
  price: number;
  compare_price: number | null;
  sku: string | null;
  stock: number;
  low_stock_threshold: number;
  image_url: string;
  gallery_urls?: string;
  key_features?: string;
  specs_json?: string | null;
  source_url?: string | null;
  status_text?: string | null;
  is_featured: number;
  is_published: number;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  icon_name?: string | null;
  subcategories_json?: string | null;
  sort_order: number;
  product_count?: number;
}

export interface OrderItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  quantity: number;
  image_url: string;
  sku?: string;
}

export interface Order {
  id: string;
  order_reference: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  delivery_address: string;
  district: string;
  delivery_notes?: string | null;
  items: OrderItem[];
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total_amount: number;
  coupon_code?: string | null;
  payment_method: string;
  payment_status: string;
  payment_details?: string | null;
  order_status: string;
  courier_tracking?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount: number | null;
  usage_limit: number | null;
  usage_count: number;
  is_active: number;
  expires_at?: string | null;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  details: string;
  ip_address?: string | null;
  ipAddress?: string | null;
  created_at?: string;
  createdAt?: string;
}
