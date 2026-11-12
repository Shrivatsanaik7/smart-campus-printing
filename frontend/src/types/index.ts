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
  status: 'uploaded' | 'processing' | 'analyzed' | 'error';
  error_message?: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}
