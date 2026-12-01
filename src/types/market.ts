export type ScreenName =
  | 'onboarding'
  | 'home'
  | 'categories'
  | 'detail'
  | 'write'
  | 'chatList'
  | 'chatRoom'
  | 'profile';

export type ProductStatus = '판매중' | '예약중' | '거래완료';

export type ProductCategory =
  | '전체'
  | '전공서적'
  | '실습 기자재/노트북'
  | '자취용품'
  | '학과 잠바/굿즈'
  | '무료나눔';

export interface Profile {
  id: string;
  student_id: string;
  name: string;
  department: string;
  admission_year: string;
  email: string;
  avatar_url: string;
  manner_gpa: number;
  trade_temp: number;
  promise_rate: number;
  avg_response: string;
  trade_count: number;
  verified: boolean;
  badges: string[];
  created_at: string;
}

export interface Product {
  id: string;
  seller_id: string;
  seller_name: string;
  seller_dept: string;
  seller_year: string;
  seller_avatar: string;
  seller_manner_gpa: number;
  title: string;
  category: Exclude<ProductCategory, '전체'>;
  target_department: string;
  price: number;
  original_price?: number | null;
  negotiable: boolean;
  status: ProductStatus;
  condition_badge: string;
  tags: string[];
  description: string;
  images: string[];
  trade_locations: string[];
  views: number;
  likes_count: number;
  chats_count: number;
  is_urgent?: boolean;
  created_at: string;
}

export interface LikeRecord {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}

export interface ChatRoom {
  id: string;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  partner_name: string;
  partner_dept: string;
  partner_year: string;
  partner_manner: number;
  partner_avatar: string;
  product_title: string;
  product_price: number;
  product_original_price?: number | null;
  product_image: string;
  product_status: ProductStatus;
  selected_zone: string;
  unread_count: number;
  last_message: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  room_id: string;
  product_id: string;
  date_label: string;
  time_slot: string;
  location: string;
  calendar_synced: boolean;
  reminder_minutes: number;
  status: '확정됨' | '완료됨' | '취소됨';
  created_at: string;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_name: string;
  sender_dept: string;
  content: string;
  image_url?: string | null;
  type: 'text' | 'image' | 'appointment' | 'system';
  appointment?: Appointment | null;
  is_read: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  target_user_id: string;
  reviewer_name: string;
  reviewer_dept: string;
  reviewer_year: string;
  rating: number;
  content: string;
  product_title: string;
  location_label: string;
  time_label: string;
  helpful_count: number;
  created_at: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface SupabaseConnectionStatus {
  connected: boolean;
  tablesReady: boolean;
  bucketReady: boolean;
  mode: 'supabase' | 'local-fallback';
  message: string;
  checkedAt: string;
}
