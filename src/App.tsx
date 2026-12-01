import { useCallback, useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CategoryScreen } from './components/CategoryScreen';
import { ChatScreen } from './components/ChatScreen';
import { HomeScreen } from './components/HomeScreen';
import { ItemDetailScreen } from './components/ItemDetailScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { SupabaseModal } from './components/SupabaseModal';
import { WriteProductScreen } from './components/WriteProductScreen';
import { DEFAULT_PROFILE } from './data/seedData';
import {
  checkSupabaseConnection,
  getSupabaseClient,
  saveSupabaseConfig,
} from './lib/supabaseClient';
import {
  confirmAppointment,
  createOrOpenChatRoom,
  createProduct,
  createReview,
  fetchChatRooms,
  fetchLikes,
  fetchMessages,
  fetchProducts,
  fetchProfile,
  fetchReviews,
  incrementProductView,
  incrementReviewHelpful,
  isUserOnboarded,
  markRoomRead,
  sendChatMessage,
  setUserOnboarded,
  toggleProductLike,
  updateRoomProductStatus,
  upsertProfile,
} from './services/marketService';
import type {
  ChatMessage,
  ChatRoom,
  LikeRecord,
  Product,
  ProductCategory,
  ProductStatus,
  Profile,
  Review,
  ScreenName,
  SupabaseConfig,
  SupabaseConnectionStatus,
} from './types/market';

export default function App() {
  const [screen, setScreen] = useState<ScreenName>(() =>
    isUserOnboarded() ? 'home' : 'onboarding'
  );
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [products, setProducts] = useState<Product[]>([]);
  const [likes, setLikes] = useState<LikeRecord[]>([]);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('전체');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseConnectionStatus>({
    connected: false,
    tablesReady: false,
    bucketReady: false,
    mode: 'local-fallback',
    message: 'Supabase 연결 상태 확인 중...',
    checkedAt: '',
  });
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const loadAllData = useCallback(async (tablesReady: boolean, studentId?: string) => {
    const prof = await fetchProfile(studentId, tablesReady);
    setProfile(prof);
    const [prodList, likeList, roomList, revList] = await Promise.all([
      fetchProducts(tablesReady),
      fetchLikes(prof.id, tablesReady),
      fetchChatRooms(tablesReady),
      fetchReviews(tablesReady),
    ]);
    setProducts(prodList);
    setLikes(likeList);
    setRooms(roomList);
    setReviews(revList);
  }, []);

  const refreshSupabaseStatus = useCallback(async () => {
    const status = await checkSupabaseConnection();
    setSupabaseStatus(status);
    await loadAllData(status.tablesReady);
  }, [loadAllData]);

  useEffect(() => {
    refreshSupabaseStatus();
  }, [refreshSupabaseStatus]);

  // Realtime subscriptions when Supabase tables are ready
  useEffect(() => {
    if (!supabaseStatus.tablesReady) return;
    const client = getSupabaseClient();
    if (!client) return;

    const channel = client
      .channel('inhatc-market-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          fetchProducts(true).then(setProducts);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const inserted = payload.new as { room_id?: string };
          if (activeRoomId && inserted?.room_id === activeRoomId) {
            fetchMessages(activeRoomId, true).then(setMessages);
          }
          fetchChatRooms(true).then(setRooms);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'likes' },
        () => {
          fetchLikes(profile.id, true).then(setLikes);
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [supabaseStatus.tablesReady, activeRoomId, profile.id]);

  // Load messages when active room changes
  useEffect(() => {
    if (!activeRoomId) return;
    fetchMessages(activeRoomId, supabaseStatus.tablesReady).then(setMessages);
  }, [activeRoomId, supabaseStatus.tablesReady]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0] || null,
    [products, selectedProductId]
  );

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) || null,
    [rooms, activeRoomId]
  );

  const unreadCount = useMemo(
    () => rooms.reduce((sum, r) => sum + (r.unread_count || 0), 0),
    [rooms]
  );

  const handleConnectSupabase = async (config: SupabaseConfig) => {
    saveSupabaseConfig(config);
    const status = await checkSupabaseConnection(config);
    setSupabaseStatus(status);
    await loadAllData(status.tablesReady);
    showToast(
      status.tablesReady
        ? 'Supabase 실시간 DB 연결이 완료되었습니다!'
        : '프로젝트가 연결되었습니다. SQL 스크립트를 확인해주세요.'
    );
  };

  const handleOnboardingComplete = async (nextProfile: Profile) => {
    const saved = await upsertProfile(nextProfile, supabaseStatus.tablesReady);
    setProfile(saved);
    setUserOnboarded(true);
    setScreen('home');
    showToast(`${saved.department} 재학생 인증이 완료되었습니다!`);
  };

  const handleSelectProduct = async (product: Product) => {
    setSelectedProductId(product.id);
    setScreen('detail');
    await incrementProductView(product.id, supabaseStatus.tablesReady);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, views: (p.views || 0) + 1 } : p))
    );
  };

  const handleToggleLike = async (product: Product) => {
    const currentlyLiked = likes.some((l) => l.product_id === product.id);
    const { likes: nextLikes, nextCount } = await toggleProductLike(
      profile.id,
      product,
      currentlyLiked,
      supabaseStatus.tablesReady
    );
    setLikes(nextLikes);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, likes_count: nextCount } : p))
    );
    showToast(currentlyLiked ? '찜 목록에서 해제되었습니다.' : '찜 목록에 저장되었습니다!');
  };

  const handleStartChat = async (
    product: Product,
    selectedZone: string,
    autoReserve: boolean
  ) => {
    const room = await createOrOpenChatRoom(
      product,
      profile,
      selectedZone,
      autoReserve,
      supabaseStatus.tablesReady
    );
    const updatedRooms = await fetchChatRooms(supabaseStatus.tablesReady);
    setRooms(updatedRooms);
    setActiveRoomId(room.id);
    const msgs = await fetchMessages(room.id, supabaseStatus.tablesReady);
    setMessages(msgs);
    if (autoReserve) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, status: '예약중' } : p))
      );
      showToast(`${selectedZone} 안전 직거래 예약이 시작되었습니다!`);
    }
    setScreen('chatRoom');
  };

  const handleSubmitProduct = async (newProduct: Product) => {
    const created = await createProduct(newProduct, supabaseStatus.tablesReady);
    setProducts((prev) => [created, ...prev]);
    setSelectedCategory('전체');
    setScreen('home');
    showToast('물품이 등록되어 학우들에게 공유되었습니다!');
  };

  const handleSelectRoom = async (room: ChatRoom) => {
    setActiveRoomId(room.id);
    await markRoomRead(room.id, supabaseStatus.tablesReady);
    setRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, unread_count: 0 } : r)));
    setScreen('chatRoom');
  };

  const handleSendMessage = async (
    roomId: string,
    content: string,
    imageUrl: string | null
  ) => {
    const sent = await sendChatMessage(
      roomId,
      profile,
      content,
      imageUrl,
      supabaseStatus.tablesReady
    );
    setMessages((prev) => [...prev, sent]);
    const updatedRooms = await fetchChatRooms(supabaseStatus.tablesReady);
    setRooms(updatedRooms);
  };

  const handleConfirmAppointment = async (
    room: ChatRoom,
    timeSlot: string,
    location: string
  ) => {
    const { message } = await confirmAppointment(
      room,
      timeSlot,
      location,
      supabaseStatus.tablesReady
    );
    setMessages((prev) => [...prev, message]);
    const updatedRooms = await fetchChatRooms(supabaseStatus.tablesReady);
    setRooms(updatedRooms);
    setProducts((prev) =>
      prev.map((p) => (p.id === room.product_id ? { ...p, status: '예약중' } : p))
    );
    showToast(`${timeSlot} ${location} 직거래 약속이 확정되었습니다!`);
  };

  const handleChangeProductStatus = async (room: ChatRoom, status: ProductStatus) => {
    await updateRoomProductStatus(room, status, supabaseStatus.tablesReady);
    setRooms((prev) =>
      prev.map((r) => (r.id === room.id ? { ...r, product_status: status } : r))
    );
    setProducts((prev) =>
      prev.map((p) => (p.id === room.product_id ? { ...p, status } : p))
    );
    showToast(`거래 상태가 '${status}'(으)로 변경되었습니다.`);
  };

  const handleIncrementHelpful = async (reviewId: string) => {
    const updated = await incrementReviewHelpful(reviewId, supabaseStatus.tablesReady);
    setReviews(updated);
  };

  const handleCreateReview = async (rev: Review) => {
    const updated = await createReview(rev, supabaseStatus.tablesReady);
    setReviews(updated);
    showToast('따뜻한 거래 후기가 등록되었습니다!');
  };

  const showBottomNav =
    screen === 'home' ||
    screen === 'categories' ||
    screen === 'detail' ||
    screen === 'chatList' ||
    screen === 'profile';

  return (
    <div className="min-h-screen bg-[#E5E7EB]/60 flex justify-center">
      <div className="w-full max-w-[430px] mx-auto min-h-screen bg-[#F8F9FA] shadow-xl relative overflow-x-hidden">
        {screen === 'onboarding' && (
          <OnboardingScreen
            initialProfile={profile}
            supabaseStatus={supabaseStatus}
            onOpenSupabaseModal={() => setShowSupabaseModal(true)}
            onComplete={handleOnboardingComplete}
          />
        )}

        {screen === 'home' && (
          <HomeScreen
            profile={profile}
            products={products}
            likes={likes}
            supabaseStatus={supabaseStatus}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onSelectProduct={handleSelectProduct}
            onOpenWrite={() => setScreen('write')}
            onOpenProfile={() => setScreen('profile')}
            onOpenSupabaseModal={() => setShowSupabaseModal(true)}
          />
        )}

        {screen === 'categories' && (
          <CategoryScreen
            products={products}
            onBack={() => setScreen('home')}
            onChooseCategory={(cat) => {
              setSelectedCategory(cat);
              setScreen('home');
            }}
            onChooseDepartment={(dept) => {
              setSelectedCategory('전체');
              setScreen('home');
              showToast(`${dept} 학우들의 물품이 준비되어 있습니다.`);
            }}
          />
        )}

        {screen === 'detail' && selectedProduct && (
          <ItemDetailScreen
            product={selectedProduct}
            currentUser={profile}
            isLiked={likes.some((l) => l.product_id === selectedProduct.id)}
            onBack={() => setScreen('home')}
            onToggleLike={handleToggleLike}
            onStartChat={handleStartChat}
            onOpenProfile={() => setScreen('profile')}
            onShowToast={showToast}
          />
        )}

        {screen === 'write' && (
          <WriteProductScreen
            currentUser={profile}
            tablesReady={supabaseStatus.tablesReady}
            onClose={() => setScreen('home')}
            onSubmitProduct={handleSubmitProduct}
            onOpenSupabaseModal={() => setShowSupabaseModal(true)}
          />
        )}

        {(screen === 'chatList' || screen === 'chatRoom') && (
          <ChatScreen
            mode={screen === 'chatRoom' ? 'room' : 'list'}
            currentUser={profile}
            rooms={rooms}
            activeRoom={activeRoom}
            messages={messages}
            onSelectRoom={handleSelectRoom}
            onBackFromRoom={() => setScreen('chatList')}
            onSendMessage={handleSendMessage}
            onConfirmAppointment={handleConfirmAppointment}
            onChangeProductStatus={handleChangeProductStatus}
            onOpenSupabaseModal={() => setShowSupabaseModal(true)}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            profile={profile}
            products={products}
            likes={likes}
            reviews={reviews}
            onSelectProduct={handleSelectProduct}
            onIncrementHelpful={handleIncrementHelpful}
            onCreateReview={handleCreateReview}
            onOpenSupabaseModal={() => setShowSupabaseModal(true)}
            onOpenOnboarding={() => setScreen('onboarding')}
          />
        )}

        {showBottomNav && (
          <BottomNav
            activeScreen={screen}
            unreadCount={unreadCount}
            onNavigate={(nextScreen) => {
              if (nextScreen === 'chatList' && rooms.length === 1) {
                // Keep chatList accessible, or let user tap room
                setScreen('chatList');
              } else {
                setScreen(nextScreen);
              }
            }}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-[380px] pointer-events-none">
            <div className="bg-[#111827]/90 backdrop-blur-md text-white text-xs font-semibold px-4 py-2.5 rounded-2xl shadow-lg text-center">
              {toast}
            </div>
          </div>
        )}

        <SupabaseModal
          isOpen={showSupabaseModal}
          status={supabaseStatus}
          onClose={() => setShowSupabaseModal(false)}
          onConnect={handleConnectSupabase}
          onRefreshStatus={refreshSupabaseStatus}
        />
      </div>
    </div>
  );
}
