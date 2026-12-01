import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Heart,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { OFFICIAL_SAFE_ZONES } from '../data/seedData';
import { formatRelativeTime, formatWon, getDiscountPercent } from '../services/marketService';
import type {
  LikeRecord,
  Product,
  ProductCategory,
  Profile,
  SupabaseConnectionStatus,
} from '../types/market';
import { SafeImage } from './SafeImage';

interface HomeScreenProps {
  profile: Profile;
  products: Product[];
  likes: LikeRecord[];
  supabaseStatus: SupabaseConnectionStatus;
  selectedCategory: ProductCategory;
  onSelectCategory: (cat: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
  onOpenWrite: () => void;
  onOpenProfile: () => void;
  onOpenSupabaseModal: () => void;
}

const CATEGORIES: { id: ProductCategory; label: string; emoji?: string }[] = [
  { id: '전체', label: '전체' },
  { id: '전공서적', label: '전공서적', emoji: '📚' },
  { id: '실습 기자재/노트북', label: '실습 기자재/노트북', emoji: '💻' },
  { id: '자취용품', label: '자취용품', emoji: '🍳' },
  { id: '학과 잠바/굿즈', label: '학과 잠바/굿즈', emoji: '🧥' },
  { id: '무료나눔', label: '무료나눔', emoji: '🎁' },
];

export function HomeScreen({
  profile,
  products,
  likes,
  supabaseStatus,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  onOpenWrite,
  onOpenProfile,
  onOpenSupabaseModal,
}: HomeScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'priceAsc'>('latest');
  const [showSafeZoneModal, setShowSafeZoneModal] = useState(false);
  const [showRankingModal, setShowRankingModal] = useState(false);
  const [campusFilter, setCampusFilter] = useState<'인하공전 캠퍼스' | '우리 학과 우선'>(
    '인하공전 캠퍼스'
  );

  const likedSet = useMemo(() => new Set(likes.map((l) => l.product_id)), [likes]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      const catMatch = selectedCategory === '전체' || item.category === selectedCategory;
      const campusMatch =
        campusFilter === '인하공전 캠퍼스' ||
        item.target_department === profile.department ||
        item.seller_dept === profile.department;
      const queryMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.target_department.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return catMatch && campusMatch && queryMatch;
    });

    if (sortBy === 'priceAsc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    return [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [products, selectedCategory, searchQuery, sortBy, campusFilter, profile.department]);

  const getBadgeColor = (badge: string, status: Product['status']) => {
    if (status === '예약중' || badge === '예약중') return 'bg-[#F59E0B] text-white';
    if (status === '거래완료') return 'bg-[#6B7280] text-white';
    if (badge.includes('새상품')) return 'bg-[#10B981] text-white';
    return 'bg-[#1F2937]/85 text-white';
  };

  const popularBooks = useMemo(
    () => products.filter((p) => p.category === '전공서적').slice(0, 3),
    [products]
  );

  return (
    <div className="pb-24">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#F3F4F6]">
        <div className="px-4 h-13 flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenSupabaseModal}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[10px] font-semibold text-[#374151]"
            title="Supabase 연결 설정"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                supabaseStatus.tablesReady ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
              }`}
            />
            <span>{supabaseStatus.tablesReady ? 'DB 연결됨' : 'DB 설정'}</span>
          </button>

          <h1 className="text-[16px] font-bold text-[#111827] tracking-tight">인하공전 마켓</h1>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSupabaseModal}
              aria-label="Supabase 및 설정"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#374151] hover:bg-gray-100"
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="내 프로필"
              className="w-8 h-8 rounded-full overflow-hidden border border-[#E5E7EB] shrink-0"
            >
              <SafeImage
                src={profile.avatar_url}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            </button>
          </div>
        </div>

        {/* Sub-header Campus & Verified Pill */}
        <div className="px-4 pb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCampusFilter((prev) =>
                  prev === '인하공전 캠퍼스' ? '우리 학과 우선' : '인하공전 캠퍼스'
                )
              }
              className="flex items-center gap-1 text-[16px] font-bold text-[#111827]"
            >
              <span>{campusFilter}</span>
              <ChevronDown className="w-4 h-4 text-[#4B5563]" />
            </button>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#10B981] text-[11px] font-semibold">
              <ShieldCheck className="w-3 h-3" />
              재학생 인증완료
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSortBy((s) => (s === 'latest' ? 'priceAsc' : 'latest'))}
              aria-label="정렬 변경"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#374151] hover:bg-gray-100"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setShowSafeZoneModal(true)}
              aria-label="캠퍼스 알림"
              className="relative w-8 h-8 rounded-full flex items-center justify-center text-[#374151] hover:bg-gray-100"
            >
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF5A36] ring-2 ring-white" />
            </button>
          </div>
        </div>
      </header>

      <div className="px-4 pt-3 space-y-3.5">
        {/* Search Input */}
        <div className="flex items-center gap-2 bg-[#F3F4F6] rounded-2xl px-3.5 h-11 border border-transparent focus-within:border-[#4F46E5] focus-within:bg-white transition-colors">
          <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="전공서적, 실습복, 공학용 계산기 검색..."
            className="flex-1 bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="검색어 지우기"
              className="text-[#9CA3AF] hover:text-[#4B5563]"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSortBy((s) => (s === 'latest' ? 'priceAsc' : 'latest'))}
              aria-label="정렬 필터"
              className="text-[#6B7280] hover:text-[#4F46E5]"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all border ${
                  active
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm shadow-[#4F46E5]/25'
                    : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#C7D2FE]'
                }`}
              >
                {cat.label}
                {cat.emoji ? ` ${cat.emoji}` : ''}
              </button>
            );
          })}
        </div>

        {/* Gradient Promo Banner */}
        <button
          type="button"
          onClick={() => setShowRankingModal(true)}
          className="w-full text-left rounded-2xl p-4 bg-gradient-to-r from-[#4338CA] via-[#5B52F0] to-[#9FA8FA] text-white shadow-sm relative overflow-hidden active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center justify-between">
            <div className="space-y-1.5 pr-4">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold backdrop-blur-xs">
                <Flame className="w-3 h-3 text-[#FDE68A]" />
                2학기 수강정정 마감 D-2
              </span>
              <h2 className="text-[15px] font-bold leading-snug">
                컴퓨터정보과 · 항공운항과 인기 전공책
                <br />
                실시간 랭킹 확인하기
              </h2>
              <p className="text-[11px] text-white/85 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                평균 거래 성사 18분 소요 · 직거래 안심존
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-white/80 shrink-0" />
          </div>
        </button>

        {/* Feed Section Header */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-[15px] font-bold text-[#111827]">실시간 캠퍼스 장터</h3>
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span className="text-xs font-medium text-[#6B7280] tabular-nums">
              ({filteredProducts.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'latest' ? 'priceAsc' : 'latest'))}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#4F46E5]"
          >
            <span>{sortBy === 'latest' ? '최신순' : '낮은가격순'}</span>
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Product List */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center">
            <p className="text-sm font-semibold text-[#374151]">조건에 맞는 물품이 없습니다.</p>
            <p className="text-xs text-[#6B7280] mt-1">
              검색어나 카테고리를 변경하거나 첫 물품을 등록해보세요!
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectCategory('전체');
                setCampusFilter('인하공전 캠퍼스');
              }}
              className="mt-3 px-4 py-2 rounded-xl bg-[#EEF2FF] text-[#4F46E5] text-xs font-semibold"
            >
              전체 물품 보기
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((product) => {
              const discount = getDiscountPercent(product.price, product.original_price);
              const isLiked = likedSet.has(product.id);

              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-3 flex gap-3.5 cursor-pointer hover:border-[#C7D2FE] active:scale-[0.995] transition-all shadow-2xs"
                >
                  {/* Thumbnail */}
                  <div className="relative w-28 h-28 rounded-xl overflow-hidden bg-[#F3F4F6] shrink-0">
                    <SafeImage
                      src={product.images[0]}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-xs ${getBadgeColor(
                        product.condition_badge,
                        product.status
                      )}`}
                    >
                      {product.status === '예약중'
                        ? '예약중'
                        : product.status === '거래완료'
                        ? '거래완료'
                        : product.condition_badge}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <div>
                      {/* Dept & Tag chips */}
                      <div className="flex items-center gap-1.5 mb-1 overflow-hidden">
                        <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-semibold whitespace-nowrap">
                          {product.target_department}
                        </span>
                        {product.tags[0] && (
                          <span className="px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#059669] text-[10px] font-semibold whitespace-nowrap truncate">
                            {product.tags[0]}
                          </span>
                        )}
                      </div>

                      <h4 className="text-[14px] font-bold text-[#111827] truncate">
                        {product.title}
                      </h4>

                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-[16px] font-extrabold text-[#111827] tabular-nums">
                          {formatWon(product.price)}
                        </span>
                        {discount && (
                          <span className="text-[11px] font-bold text-[#FF5A36] tabular-nums">
                            {discount}% 할인
                          </span>
                        )}
                        {!discount && product.is_urgent && (
                          <span className="text-[11px] font-bold text-[#FF5A36]">급처</span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 pt-1">
                      <p className="text-[11px] font-medium text-[#4F46E5] flex items-center gap-1 truncate">
                        <GraduationCap className="w-3 h-3 shrink-0" />
                        <span>
                          매너학점 {product.seller_manner_gpa.toFixed(1)} A+ · 직거래 가능
                        </span>
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-[#9CA3AF] shrink-0" />
                          <span className="truncate">
                            {product.trade_locations[0] || '학생회관 로비'} ·{' '}
                            {formatRelativeTime(product.created_at)}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-2 shrink-0 tabular-nums ml-2">
                          <span className="inline-flex items-center gap-0.5">
                            <MessageSquare className="w-3 h-3" />
                            {product.chats_count}
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 ${
                              isLiked ? 'text-[#FF5A36] font-semibold' : ''
                            }`}
                          >
                            <Heart className={`w-3 h-3 ${isLiked ? 'fill-[#FF5A36]' : ''}`} />
                            {product.likes_count}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Safe Zone Footer Card */}
        <button
          type="button"
          onClick={() => setShowSafeZoneModal(true)}
          className="w-full bg-[#EEF2FF]/65 hover:bg-[#EEF2FF] rounded-2xl border border-[#E0E7FF] p-3.5 flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#D1FAE5] text-[#10B981] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 fill-[#10B981]/20" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#111827]">인하공전 안심거래 스팟 안내</p>
              <p className="text-[11px] text-[#6B7280]">
                학생회관 1층 로비 · 정문 경비초소 직거래 추천
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </button>
      </div>

      {/* Floating Coral + 물품 등록 Button */}
      <button
        type="button"
        onClick={onOpenWrite}
        className="fixed bottom-20 right-[max(1rem,calc(50%-199px))] z-30 h-11 px-4 rounded-full bg-[#FF5A36] hover:bg-[#E04F33] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-[#FF5A36]/35 active:scale-95 transition-all"
      >
        <Plus className="w-4 h-4" strokeWidth={2.6} />
        <span>물품 등록</span>
      </button>

      {/* Safe Zone Info Modal */}
      {showSafeZoneModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#111827]">인하공전 공식 안심거래 스팟</h3>
              <button
                type="button"
                onClick={() => setShowSafeZoneModal(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {OFFICIAL_SAFE_ZONES.map((zone) => (
                <div
                  key={zone.id}
                  className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] flex items-start gap-2.5"
                >
                  <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-[#111827]">
                      {zone.name}{' '}
                      {zone.badge && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-[#4F46E5] text-white text-[10px]">
                          {zone.badge}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">{zone.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Popular Ranking Sheet */}
      {showRankingModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">인기 전공책 실시간 랭킹</h3>
                <p className="text-[11px] text-[#6B7280]">수강정정 기간 최다 조회 TOP 3</p>
              </div>
              <button
                type="button"
                onClick={() => setShowRankingModal(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {popularBooks.length === 0 ? (
                <p className="text-xs text-[#6B7280] py-4 text-center">
                  등록된 전공서적이 없습니다.
                </p>
              ) : (
                popularBooks.map((book, idx) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => {
                      setShowRankingModal(false);
                      onSelectProduct(book);
                    }}
                    className="w-full p-3 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF2FF]/60 border border-[#E5E7EB] flex items-center gap-3 text-left"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#4F46E5] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">{book.title}</p>
                      <p className="text-[11px] text-[#6B7280]">
                        {book.target_department} · {formatWon(book.price)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
