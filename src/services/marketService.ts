import {
  DEFAULT_PROFILE,
  SEED_APPOINTMENTS,
  SEED_CHAT_ROOMS,
  SEED_LIKES,
  SEED_MESSAGES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from '../data/seedData';
import { getSupabaseClient } from '../lib/supabaseClient';
import type {
  Appointment,
  ChatMessage,
  ChatRoom,
  LikeRecord,
  Product,
  ProductStatus,
  Profile,
  Review,
} from '../types/market';

const LOCAL_KEYS = {
  profile: 'inhatc_profile_v1',
  products: 'inhatc_products_v1',
  likes: 'inhatc_likes_v1',
  rooms: 'inhatc_chat_rooms_v1',
  messages: 'inhatc_messages_v1',
  appointments: 'inhatc_appointments_v1',
  reviews: 'inhatc_reviews_v1',
  verified: 'inhatc_verified_v1',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function isUserOnboarded(): boolean {
  return readLocal<boolean>(LOCAL_KEYS.verified, false);
}

export function setUserOnboarded(value: boolean): void {
  writeLocal(LOCAL_KEYS.verified, value);
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}

export function formatKoreanClock(isoString: string): string {
  const d = new Date(isoString);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const period = h < 12 ? '오전' : '오후';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${hour12}:${m}`;
}

export function formatWon(price: number): string {
  if (price === 0) return '무료나눔';
  return `${price.toLocaleString('ko-KR')}원`;
}

export function getDiscountPercent(price: number, original?: number | null): number | null {
  if (!original || original <= price || price <= 0) return null;
  return Math.round(((original - price) / original) * 100);
}

/**
 * Uploads an image File to Supabase Storage bucket `market-images` and returns the Public URL.
 * Throws explicit error if upload fails (no silent Base64 fallback).
 */
export async function uploadMarketImage(file: File, folder = 'products'): Promise<string> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase 클라이언트가 연결되지 않았습니다. 우측 상단 설정에서 URL과 Anon Key를 확인해주세요.');
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `${folder}/${safeName}`;

  const { error: uploadError } = await client.storage
    .from('market-images')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'image/jpeg',
    });

  if (uploadError) {
    throw new Error(
      `Storage 업로드 실패 (${uploadError.message}). Supabase에 'market-images' 퍼블릭 버킷 및 업로드 정책이 생성되어 있는지 확인해주세요.`
    );
  }

  const { data } = client.storage.from('market-images').getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error('업로드된 이미지의 Public URL을 가져오지 못했습니다.');
  }

  return data.publicUrl;
}

export async function upsertProfile(profile: Profile, tablesReady: boolean): Promise<Profile> {
  writeLocal(LOCAL_KEYS.profile, profile);
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client
        .from('profiles')
        .upsert(profile, { onConflict: 'id' })
        .select()
        .single();
      if (!error && data) {
        writeLocal(LOCAL_KEYS.profile, data as Profile);
        return data as Profile;
      }
    }
  }
  return profile;
}

export async function fetchProfile(studentId?: string, tablesReady?: boolean): Promise<Profile> {
  const localProfile = readLocal<Profile>(LOCAL_KEYS.profile, DEFAULT_PROFILE);
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      const targetId = studentId ? `user-${studentId}` : localProfile.id;
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (!error && data) {
        const fetched = data as Profile;
        writeLocal(LOCAL_KEYS.profile, fetched);
        return fetched;
      }
    }
  }
  return localProfile;
}

export async function fetchProducts(tablesReady: boolean): Promise<Product[]> {
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        if (data.length === 0) {
          // Seed initial campus items into empty Supabase products table
          const { error: seedErr } = await client.from('products').upsert(SEED_PRODUCTS, { onConflict: 'id' });
          if (!seedErr) {
            writeLocal(LOCAL_KEYS.products, SEED_PRODUCTS);
            return SEED_PRODUCTS;
          }
        } else {
          const list = data as Product[];
          writeLocal(LOCAL_KEYS.products, list);
          return list;
        }
      }
    }
  }

  const local = readLocal<Product[]>(LOCAL_KEYS.products, SEED_PRODUCTS);
  if (local.length === 0) {
    writeLocal(LOCAL_KEYS.products, SEED_PRODUCTS);
    return SEED_PRODUCTS;
  }
  return local;
}

export async function createProduct(product: Product, tablesReady: boolean): Promise<Product> {
  if (tablesReady) {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase 연결을 찾을 수 없습니다.');

    const { data, error } = await client
      .from('products')
      .insert(product)
      .select()
      .single();

    if (error) {
      throw new Error(`상품 등록 DB 오류: ${error.message}`);
    }

    const created = (data as Product) || product;
    const current = readLocal<Product[]>(LOCAL_KEYS.products, SEED_PRODUCTS);
    writeLocal(LOCAL_KEYS.products, [created, ...current]);
    return created;
  }

  // When tables aren't created yet in Supabase, if user didn't fail storage upload (no images), keep local state
  const current = readLocal<Product[]>(LOCAL_KEYS.products, SEED_PRODUCTS);
  const next = [product, ...current];
  writeLocal(LOCAL_KEYS.products, next);
  return product;
}

export async function updateProductStatus(
  productId: string,
  status: ProductStatus,
  tablesReady: boolean
): Promise<void> {
  const current = readLocal<Product[]>(LOCAL_KEYS.products, SEED_PRODUCTS);
  const updated = current.map((p) => (p.id === productId ? { ...p, status } : p));
  writeLocal(LOCAL_KEYS.products, updated);

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('products').update({ status }).eq('id', productId);
    }
  }
}

export async function incrementProductView(productId: string, tablesReady: boolean): Promise<void> {
  const current = readLocal<Product[]>(LOCAL_KEYS.products, SEED_PRODUCTS);
  const target = current.find((p) => p.id === productId);
  if (!target) return;

  const nextViews = (target.views || 0) + 1;
  const updated = current.map((p) => (p.id === productId ? { ...p, views: nextViews } : p));
  writeLocal(LOCAL_KEYS.products, updated);

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('products').update({ views: nextViews }).eq('id', productId);
    }
  }
}

export async function fetchLikes(userId: string, tablesReady: boolean): Promise<LikeRecord[]> {
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client
        .from('likes')
        .select('*')
        .eq('user_id', userId);
      if (!error && data) {
        const list = data as LikeRecord[];
        writeLocal(LOCAL_KEYS.likes, list);
        return list;
      }
    }
  }
  return readLocal<LikeRecord[]>(LOCAL_KEYS.likes, SEED_LIKES);
}

export async function toggleProductLike(
  userId: string,
  product: Product,
  currentlyLiked: boolean,
  tablesReady: boolean
): Promise<{ likes: LikeRecord[]; nextCount: number }> {
  const currentLikes = readLocal<LikeRecord[]>(LOCAL_KEYS.likes, SEED_LIKES);
  const nextCount = Math.max(0, product.likes_count + (currentlyLiked ? -1 : 1));
  let nextLikes: LikeRecord[];

  if (currentlyLiked) {
    nextLikes = currentLikes.filter(
      (l) => !(l.user_id === userId && l.product_id === product.id)
    );
  } else {
    const newLike: LikeRecord = {
      id: `like-${Date.now()}`,
      user_id: userId,
      product_id: product.id,
      created_at: new Date().toISOString(),
    };
    nextLikes = [...currentLikes, newLike];
  }

  writeLocal(LOCAL_KEYS.likes, nextLikes);
  const currentProducts = readLocal<Product[]>(LOCAL_KEYS.products, SEED_PRODUCTS);
  writeLocal(
    LOCAL_KEYS.products,
    currentProducts.map((p) => (p.id === product.id ? { ...p, likes_count: nextCount } : p))
  );

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      if (currentlyLiked) {
        await client
          .from('likes')
          .delete()
          .eq('user_id', userId)
          .eq('product_id', product.id);
      } else {
        await client.from('likes').upsert(
          {
            id: `like-${userId}-${product.id}`,
            user_id: userId,
            product_id: product.id,
            created_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,product_id' }
        );
      }
      await client.from('products').update({ likes_count: nextCount }).eq('id', product.id);
    }
  }

  return { likes: nextLikes, nextCount };
}

export async function fetchChatRooms(tablesReady: boolean): Promise<ChatRoom[]> {
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client
        .from('chat_rooms')
        .select('*')
        .order('updated_at', { ascending: false });
      if (!error && data) {
        if (data.length === 0) {
          await client.from('chat_rooms').upsert(SEED_CHAT_ROOMS, { onConflict: 'id' });
          await client.from('appointments').upsert(SEED_APPOINTMENTS, { onConflict: 'id' });
          const rawMsgs = SEED_MESSAGES.map((m) => ({
            id: m.id,
            room_id: m.room_id,
            sender_id: m.sender_id,
            sender_name: m.sender_name,
            sender_dept: m.sender_dept,
            content: m.content,
            image_url: m.image_url || null,
            type: m.type,
            appointment_id: m.appointment?.id || null,
            is_read: m.is_read,
            created_at: m.created_at,
          }));
          await client.from('messages').upsert(rawMsgs, { onConflict: 'id' });
          writeLocal(LOCAL_KEYS.rooms, SEED_CHAT_ROOMS);
          return SEED_CHAT_ROOMS;
        }
        const list = data as ChatRoom[];
        writeLocal(LOCAL_KEYS.rooms, list);
        return list;
      }
    }
  }
  return readLocal<ChatRoom[]>(LOCAL_KEYS.rooms, SEED_CHAT_ROOMS);
}

export async function createOrOpenChatRoom(
  product: Product,
  buyer: Profile,
  selectedZone: string,
  autoReserve: boolean,
  tablesReady: boolean
): Promise<ChatRoom> {
  const existingRooms = readLocal<ChatRoom[]>(LOCAL_KEYS.rooms, SEED_CHAT_ROOMS);
  const existing = existingRooms.find((r) => r.product_id === product.id);

  if (existing) {
    const updatedRoom: ChatRoom = {
      ...existing,
      selected_zone: selectedZone || existing.selected_zone,
      product_status: autoReserve ? '예약중' : existing.product_status,
      unread_count: 0,
      updated_at: new Date().toISOString(),
    };
    const nextRooms = existingRooms.map((r) => (r.id === existing.id ? updatedRoom : r));
    writeLocal(LOCAL_KEYS.rooms, nextRooms);

    if (tablesReady) {
      const client = getSupabaseClient();
      if (client) {
        await client
          .from('chat_rooms')
          .update({
            selected_zone: updatedRoom.selected_zone,
            product_status: updatedRoom.product_status,
            unread_count: 0,
            updated_at: updatedRoom.updated_at,
          })
          .eq('id', updatedRoom.id);
      }
    }
    if (autoReserve) {
      await updateProductStatus(product.id, '예약중', tablesReady);
    }
    return updatedRoom;
  }

  const newRoom: ChatRoom = {
    id: `room-${Date.now()}`,
    product_id: product.id,
    buyer_id: buyer.id,
    seller_id: product.seller_id,
    partner_name: product.seller_name,
    partner_dept: product.seller_dept,
    partner_year: product.seller_year,
    partner_manner: product.seller_manner_gpa,
    partner_avatar: product.seller_avatar,
    product_title: product.title,
    product_price: product.price,
    product_original_price: product.original_price,
    product_image: product.images[0] || '',
    product_status: autoReserve ? '예약중' : product.status,
    selected_zone: selectedZone || product.trade_locations[0] || '학생회관 1층 로비',
    unread_count: 0,
    last_message: autoReserve
      ? `${selectedZone}에서 안전 직거래 예약을 요청했습니다.`
      : '1:1 캠퍼스 채팅이 시작되었습니다.',
    updated_at: new Date().toISOString(),
  };

  writeLocal(LOCAL_KEYS.rooms, [newRoom, ...existingRooms]);

  const introMsg: ChatMessage = {
    id: `msg-${Date.now()}`,
    room_id: newRoom.id,
    sender_id: buyer.id,
    sender_name: buyer.name,
    sender_dept: buyer.department,
    content: autoReserve
      ? `안녕하세요! '${product.title}' ${selectedZone}에서 안전 직거래 예약 희망합니다. 공강 시간 맞춰 뵐 수 있을까요?`
      : `안녕하세요! '${product.title}' 구매 문의드립니다 :)`,
    type: 'text',
    is_read: true,
    created_at: new Date().toISOString(),
  };

  const currentMsgs = readLocal<ChatMessage[]>(LOCAL_KEYS.messages, SEED_MESSAGES);
  writeLocal(LOCAL_KEYS.messages, [...currentMsgs, introMsg]);

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('chat_rooms').insert(newRoom);
      await client.from('messages').insert({
        id: introMsg.id,
        room_id: introMsg.room_id,
        sender_id: introMsg.sender_id,
        sender_name: introMsg.sender_name,
        sender_dept: introMsg.sender_dept,
        content: introMsg.content,
        type: introMsg.type,
        is_read: true,
        created_at: introMsg.created_at,
      });
    }
  }

  if (autoReserve) {
    await updateProductStatus(product.id, '예약중', tablesReady);
  }

  return newRoom;
}

export async function fetchMessages(roomId: string, tablesReady: boolean): Promise<ChatMessage[]> {
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      const [{ data: msgsData, error: msgsErr }, { data: apptData }] = await Promise.all([
        client
          .from('messages')
          .select('*')
          .eq('room_id', roomId)
          .order('created_at', { ascending: true }),
        client.from('appointments').select('*').eq('room_id', roomId),
      ]);

      if (!msgsErr && msgsData) {
        const apptMap = new Map<string, Appointment>();
        (apptData || []).forEach((a) => apptMap.set(a.id, a as Appointment));

        const hydrated: ChatMessage[] = msgsData.map((m) => ({
          id: m.id,
          room_id: m.room_id,
          sender_id: m.sender_id,
          sender_name: m.sender_name,
          sender_dept: m.sender_dept,
          content: m.content,
          image_url: m.image_url,
          type: m.type,
          appointment: m.appointment_id ? apptMap.get(m.appointment_id) || null : null,
          is_read: m.is_read,
          created_at: m.created_at,
        }));
        return hydrated;
      }
    }
  }

  const allMsgs = readLocal<ChatMessage[]>(LOCAL_KEYS.messages, SEED_MESSAGES);
  return allMsgs.filter((m) => m.room_id === roomId);
}

export async function sendChatMessage(
  roomId: string,
  sender: Profile,
  content: string,
  imageUrl: string | null,
  tablesReady: boolean
): Promise<ChatMessage> {
  const newMsg: ChatMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    room_id: roomId,
    sender_id: sender.id,
    sender_name: sender.name,
    sender_dept: sender.department,
    content,
    image_url: imageUrl,
    type: imageUrl ? 'image' : 'text',
    is_read: true,
    created_at: new Date().toISOString(),
  };

  const allMsgs = readLocal<ChatMessage[]>(LOCAL_KEYS.messages, SEED_MESSAGES);
  writeLocal(LOCAL_KEYS.messages, [...allMsgs, newMsg]);

  const previewText = imageUrl ? '📷 사진을 보냈습니다.' : content;
  const rooms = readLocal<ChatRoom[]>(LOCAL_KEYS.rooms, SEED_CHAT_ROOMS);
  writeLocal(
    LOCAL_KEYS.rooms,
    rooms.map((r) =>
      r.id === roomId
        ? { ...r, last_message: previewText, updated_at: newMsg.created_at, unread_count: 0 }
        : r
    )
  );

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('messages').insert({
        id: newMsg.id,
        room_id: newMsg.room_id,
        sender_id: newMsg.sender_id,
        sender_name: newMsg.sender_name,
        sender_dept: newMsg.sender_dept,
        content: newMsg.content,
        image_url: newMsg.image_url,
        type: newMsg.type,
        is_read: true,
        created_at: newMsg.created_at,
      });
      await client
        .from('chat_rooms')
        .update({ last_message: previewText, updated_at: newMsg.created_at, unread_count: 0 })
        .eq('id', roomId);
    }
  }

  return newMsg;
}

export async function confirmAppointment(
  room: ChatRoom,
  timeSlot: string,
  location: string,
  tablesReady: boolean
): Promise<{ appointment: Appointment; message: ChatMessage }> {
  const appointment: Appointment = {
    id: `appt-${Date.now()}`,
    room_id: room.id,
    product_id: room.product_id,
    date_label: '9월 12일(화)',
    time_slot: timeSlot,
    location: location.startsWith('인하공업전문대학')
      ? location
      : `인하공업전문대학 ${location}`,
    calendar_synced: true,
    reminder_minutes: 15,
    status: '확정됨',
    created_at: new Date().toISOString(),
  };

  const appts = readLocal<Appointment[]>(LOCAL_KEYS.appointments, SEED_APPOINTMENTS);
  writeLocal(LOCAL_KEYS.appointments, [...appts, appointment]);

  const msg: ChatMessage = {
    id: `msg-appt-${Date.now()}`,
    room_id: room.id,
    sender_id: 'system',
    sender_name: '캠퍼스 약속',
    sender_dept: '',
    content: '캠퍼스 직거래 약속 확정',
    type: 'appointment',
    appointment,
    is_read: true,
    created_at: new Date().toISOString(),
  };

  const allMsgs = readLocal<ChatMessage[]>(LOCAL_KEYS.messages, SEED_MESSAGES);
  writeLocal(LOCAL_KEYS.messages, [...allMsgs, msg]);

  const rooms = readLocal<ChatRoom[]>(LOCAL_KEYS.rooms, SEED_CHAT_ROOMS);
  writeLocal(
    LOCAL_KEYS.rooms,
    rooms.map((r) =>
      r.id === room.id
        ? {
            ...r,
            product_status: '예약중',
            selected_zone: location,
            last_message: `📅 ${appointment.date_label} ${timeSlot} 직거래 약속 확정`,
            updated_at: msg.created_at,
          }
        : r
    )
  );

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('appointments').insert(appointment);
      await client.from('messages').insert({
        id: msg.id,
        room_id: msg.room_id,
        sender_id: msg.sender_id,
        sender_name: msg.sender_name,
        sender_dept: msg.sender_dept,
        content: msg.content,
        type: 'appointment',
        appointment_id: appointment.id,
        is_read: true,
        created_at: msg.created_at,
      });
      await client
        .from('chat_rooms')
        .update({
          product_status: '예약중',
          selected_zone: location,
          last_message: `📅 ${appointment.date_label} ${timeSlot} 직거래 약속 확정`,
          updated_at: msg.created_at,
        })
        .eq('id', room.id);
    }
  }

  await updateProductStatus(room.product_id, '예약중', tablesReady);
  return { appointment, message: msg };
}

export async function updateRoomProductStatus(
  room: ChatRoom,
  status: ProductStatus,
  tablesReady: boolean
): Promise<void> {
  const rooms = readLocal<ChatRoom[]>(LOCAL_KEYS.rooms, SEED_CHAT_ROOMS);
  writeLocal(
    LOCAL_KEYS.rooms,
    rooms.map((r) => (r.id === room.id ? { ...r, product_status: status } : r))
  );
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('chat_rooms').update({ product_status: status }).eq('id', room.id);
    }
  }
  await updateProductStatus(room.product_id, status, tablesReady);
}

export async function markRoomRead(roomId: string, tablesReady: boolean): Promise<void> {
  const rooms = readLocal<ChatRoom[]>(LOCAL_KEYS.rooms, SEED_CHAT_ROOMS);
  writeLocal(
    LOCAL_KEYS.rooms,
    rooms.map((r) => (r.id === roomId ? { ...r, unread_count: 0 } : r))
  );
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('chat_rooms').update({ unread_count: 0 }).eq('id', roomId);
    }
  }
}

export async function fetchReviews(tablesReady: boolean): Promise<Review[]> {
  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        if (data.length === 0) {
          await client.from('reviews').upsert(SEED_REVIEWS, { onConflict: 'id' });
          writeLocal(LOCAL_KEYS.reviews, SEED_REVIEWS);
          return SEED_REVIEWS;
        }
        const list = data as Review[];
        writeLocal(LOCAL_KEYS.reviews, list);
        return list;
      }
    }
  }
  return readLocal<Review[]>(LOCAL_KEYS.reviews, SEED_REVIEWS);
}

export async function createReview(review: Review, tablesReady: boolean): Promise<Review[]> {
  const current = readLocal<Review[]>(LOCAL_KEYS.reviews, SEED_REVIEWS);
  const next = [review, ...current];
  writeLocal(LOCAL_KEYS.reviews, next);

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('reviews').insert(review);
    }
  }
  return next;
}

export async function incrementReviewHelpful(
  reviewId: string,
  tablesReady: boolean
): Promise<Review[]> {
  const current = readLocal<Review[]>(LOCAL_KEYS.reviews, SEED_REVIEWS);
  let nextCount = 1;
  const next = current.map((r) => {
    if (r.id === reviewId) {
      nextCount = (r.helpful_count || 0) + 1;
      return { ...r, helpful_count: nextCount };
    }
    return r;
  });
  writeLocal(LOCAL_KEYS.reviews, next);

  if (tablesReady) {
    const client = getSupabaseClient();
    if (client) {
      await client.from('reviews').update({ helpful_count: nextCount }).eq('id', reviewId);
    }
  }
  return next;
}
