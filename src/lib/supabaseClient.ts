import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfig, SupabaseConnectionStatus } from '../types/market';

export const DEFAULT_SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://nfudejviyxyumzbfrpgi.supabase.co';

export const DEFAULT_SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_RDoHdCR_7MVgbo5BMgEZdQ_bvIzowfz';

const CONFIG_STORAGE_KEY = 'inhatc_supabase_config_v1';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSavedSupabaseConfig(): SupabaseConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      if (parsed.url && parsed.anonKey) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // Ignore storage read error
  }
  return {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
  };
}

export function saveSupabaseConfig(config: SupabaseConfig): SupabaseClient | null {
  const clean: SupabaseConfig = {
    url: config.url.trim(),
    anonKey: config.anonKey.trim(),
  };
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage write error
  }
  cachedClient = null;
  cachedSignature = '';
  return getSupabaseClient(clean);
}

export function getSupabaseClient(override?: SupabaseConfig): SupabaseClient | null {
  const cfg = override || getSavedSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) return null;

  const signature = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
    cachedSignature = signature;
    return cachedClient;
  } catch {
    return null;
  }
}

export async function checkSupabaseConnection(
  override?: SupabaseConfig
): Promise<SupabaseConnectionStatus> {
  const cfg = override || getSavedSupabaseConfig();
  const client = getSupabaseClient(cfg);
  const now = new Date().toLocaleTimeString('ko-KR');

  if (!client) {
    return {
      connected: false,
      tablesReady: false,
      bucketReady: false,
      mode: 'local-fallback',
      message: 'Supabase URL 또는 Anon Key가 입력되지 않았습니다.',
      checkedAt: now,
    };
  }

  let tablesReady = false;
  let bucketReady = false;
  let errorDetail = '';

  try {
    const { error: prodErr } = await client.from('products').select('id').limit(1);
    if (!prodErr) {
      tablesReady = true;
    } else {
      errorDetail = prodErr.message;
    }
  } catch (err) {
    errorDetail = err instanceof Error ? err.message : '네트워크 연결 오류';
  }

  try {
    // Check if market-images bucket exists by listing root (works with public policy)
    const { error: storErr } = await client.storage.from('market-images').list('', { limit: 1 });
    if (!storErr) {
      bucketReady = true;
    }
  } catch {
    bucketReady = false;
  }

  if (tablesReady && bucketReady) {
    return {
      connected: true,
      tablesReady: true,
      bucketReady: true,
      mode: 'supabase',
      message: 'Supabase DB(7개 테이블) 및 Storage(market-images) 실시간 연결 완료',
      checkedAt: now,
    };
  }

  if (tablesReady && !bucketReady) {
    return {
      connected: true,
      tablesReady: true,
      bucketReady: false,
      mode: 'supabase',
      message: '테이블은 연결되었으나 Storage 버킷(market-images) 권한/존재 확인이 필요합니다.',
      checkedAt: now,
    };
  }

  return {
    connected: true,
    tablesReady: false,
    bucketReady,
    mode: 'local-fallback',
    message: errorDetail
      ? `프로젝트 연결됨 · SQL 스키마 초기화 필요 (${errorDetail})`
      : '프로젝트 연결됨 · 아래 SQL 스크립트를 Supabase SQL Editor에서 실행해주세요.',
    checkedAt: now,
  };
}

export const SUPABASE_SCHEMA_SQL = `-- 인하공전 마켓 (InhaTC Market) Supabase 통합 스키마 & Storage 설정
-- Supabase Dashboard > SQL Editor 에서 전체 복사 후 Run 실행하세요.

create extension if not exists "pgcrypto";

-- 1. 재학생 프로필
create table if not exists public.profiles (
  id text primary key,
  student_id text not null,
  name text not null,
  department text not null,
  admission_year text not null,
  email text not null,
  avatar_url text not null default '',
  manner_gpa numeric(3,1) not null default 4.8,
  trade_temp integer not null default 99,
  promise_rate integer not null default 100,
  avg_response text not null default '5분 이내',
  trade_count integer not null default 21,
  verified boolean not null default true,
  badges jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. 캠퍼스 중고 물품
create table if not exists public.products (
  id text primary key,
  seller_id text not null,
  seller_name text not null,
  seller_dept text not null,
  seller_year text not null,
  seller_avatar text not null default '',
  seller_manner_gpa numeric(3,1) not null default 4.8,
  title text not null,
  category text not null,
  target_department text not null,
  price integer not null default 0,
  original_price integer,
  negotiable boolean not null default true,
  status text not null default '판매중',
  condition_badge text not null default '상태 A+',
  tags jsonb not null default '[]'::jsonb,
  description text not null,
  images jsonb not null default '[]'::jsonb,
  trade_locations jsonb not null default '[]'::jsonb,
  views integer not null default 1,
  likes_count integer not null default 0,
  chats_count integer not null default 0,
  is_urgent boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. 찜(좋아요)
create table if not exists public.likes (
  id text primary key,
  user_id text not null,
  product_id text not null,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

-- 4. 1:1 채팅방
create table if not exists public.chat_rooms (
  id text primary key,
  product_id text not null,
  buyer_id text not null,
  seller_id text not null,
  partner_name text not null,
  partner_dept text not null,
  partner_year text not null,
  partner_manner numeric(3,1) not null default 4.8,
  partner_avatar text not null default '',
  product_title text not null,
  product_price integer not null default 0,
  product_original_price integer,
  product_image text not null default '',
  product_status text not null default '판매중',
  selected_zone text not null default '학생회관 1층 로비',
  unread_count integer not null default 0,
  last_message text not null default '',
  updated_at timestamptz not null default now()
);

-- 5. 채팅 메시지
create table if not exists public.messages (
  id text primary key,
  room_id text not null,
  sender_id text not null,
  sender_name text not null,
  sender_dept text not null,
  content text not null default '',
  image_url text,
  type text not null default 'text',
  appointment_id text,
  is_read boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. 공강 직거래 약속
create table if not exists public.appointments (
  id text primary key,
  room_id text not null,
  product_id text not null,
  date_label text not null,
  time_slot text not null,
  location text not null,
  calendar_synced boolean not null default true,
  reminder_minutes integer not null default 15,
  status text not null default '확정됨',
  created_at timestamptz not null default now()
);

-- 7. 학우 거래 후기
create table if not exists public.reviews (
  id text primary key,
  target_user_id text not null,
  reviewer_name text not null,
  reviewer_dept text not null,
  reviewer_year text not null,
  rating integer not null default 5,
  content text not null,
  product_title text not null,
  location_label text not null,
  time_label text not null,
  helpful_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- RLS 활성화 및 캠퍼스 데모 공개 정책 (실시간 CRUD 허용)
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.likes enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.messages enable row level security;
alter table public.appointments enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "public_all_profiles" on public.profiles;
create policy "public_all_profiles" on public.profiles for all using (true) with check (true);
drop policy if exists "public_all_products" on public.products;
create policy "public_all_products" on public.products for all using (true) with check (true);
drop policy if exists "public_all_likes" on public.likes;
create policy "public_all_likes" on public.likes for all using (true) with check (true);
drop policy if exists "public_all_chat_rooms" on public.chat_rooms;
create policy "public_all_chat_rooms" on public.chat_rooms for all using (true) with check (true);
drop policy if exists "public_all_messages" on public.messages;
create policy "public_all_messages" on public.messages for all using (true) with check (true);
drop policy if exists "public_all_appointments" on public.appointments;
create policy "public_all_appointments" on public.appointments for all using (true) with check (true);
drop policy if exists "public_all_reviews" on public.reviews;
create policy "public_all_reviews" on public.reviews for all using (true) with check (true);

-- Storage 버킷 (market-images) 생성 및 공개 접근 정책
insert into storage.buckets (id, name, public)
values ('market-images', 'market-images', true)
on conflict (id) do update set public = true;

drop policy if exists "market_images_public_select" on storage.objects;
create policy "market_images_public_select" on storage.objects
  for select using (bucket_id = 'market-images');

drop policy if exists "market_images_public_insert" on storage.objects;
create policy "market_images_public_insert" on storage.objects
  for insert with check (bucket_id = 'market-images');

drop policy if exists "market_images_public_delete" on storage.objects;
create policy "market_images_public_delete" on storage.objects
  for delete using (bucket_id = 'market-images');

-- Realtime 구독 활성화
alter publication supabase_realtime add table public.products;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.appointments;
alter publication supabase_realtime add table public.likes;
`;
