export interface User {
  id: string;
  email: string;
  phone?: string;
  full_name: string;
  role: 'student' | 'operator' | 'admin';
  college_id?: string;
  shop_id?: string;
  is_active: boolean;
  created_at: string;
}

export interface College {
  id: string;
  name: string;
  code: string;
  address?: string;
  domain?: string;
  is_active: boolean;
  shops?: Shop[];
}

export interface Shop {
  id: string;
  college_id: string;
  name: string;
  location: string;
  contact_phone?: string;
  is_active: boolean;
  auto_print_enabled: boolean;
}

export interface DocumentItem {
  id: string;
  original_name: string;
  stored_name: string;
  file_size: number;
  mime_type: string;
  total_pages: number;
  bw_pages_count: number;
  color_pages_count: number;
  page_details?: Array<{ page: number; is_color: boolean }>;
  status: 'uploaded' | 'processing' | 'analyzed' | 'error';
  error_message?: string;
  created_at: string;
}

export interface OrderItem {
  id: string;
  document_id: string;
  original_name?: string;
  copies: number;
  pages_to_print: string;
  selected_pages_count: number;
  color_mode: string;
  duplex: string;
  paper_size: string;
  orientation: string;
  bw_pages_printed: number;
  color_pages_printed: number;
  item_subtotal: number;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  student_name?: string;
  student_email?: string;
  student_phone?: string;
  shop_id: string;
  shop_name?: string;
  total_amount: number;
  currency: string;
  status: 'uploaded' | 'awaiting_payment' | 'paid' | 'queued' | 'printing' | 'printed' | 'ready_for_pickup' | 'collected' | 'cancelled';
  pickup_otp?: string;
  is_collected: boolean;
  collected_at?: string;
  created_at: string;
  items: OrderItem[];
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}
