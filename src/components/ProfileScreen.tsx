import { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Heart,
  MessageSquare,
  Plus,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  ThumbsUp,
  X,
  Zap,
} from 'lucide-react';
import { formatWon } from '../services/marketService';
import type { LikeRecord, Product, Profile, Review } from '../types/market';
import { SafeImage } from './SafeImage';

interface ProfileScreenProps {
  profile: Profile;
  products: Product[];
  likes: LikeRecord[];
  reviews: Review[];
  onSelectProduct: (product: Product) => void;
  onIncrementHelpful: (reviewId: string) => Promise<void>;
  onCreateReview: (review: Review) => Promise<void>;
  onOpenSupabaseModal: () => void;
  onOpenOnboarding: () => void;
}

type ProfileTab = 'selling' | 'completed' | 'liked';

const BADGE_ITEMS = [
  {
    title: '시간엄수 선배',
    sub: '약속 지킴 100%',
    bg: 'bg-[#FFF5F2] border-[#FFE4DD] text-[#E04F33]',
    icon: Clock,
  },
  {
    title: '전공책 상태최상',
    sub: '필기감 없음 공인',
    bg: 'bg-[#EEF2FF] border-[#E0E7FF] text-[#4F46E5]',
    icon: BookOpen,
  },
  {
    title: '매너만점 인하인',
    sub: '학우 칭찬 20+',
    bg: 'bg-[#ECFDF5] border-[#D1FAE5] text-[#059669]',
    icon: Award,
  },
  {
    title: '칼답장 장인',
    sub: '3분 내 즉시확인',
    bg: 'bg-[#F5F3FF] border-[#EDE9FE] text-[#7C3AED]',
    icon: Zap,
  },
];

export function ProfileScreen({
  profile,
  products,
  likes,
  reviews,
  onSelectProduct,
  onIncrementHelpful,
  onCreateReview,
  onOpenSupabaseModal,
  onOpenOnboarding,
}: ProfileScreenProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('selling');
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  const [newReviewerName, setNewReviewerName] = useState('박*준 학우');
  const [newReviewerDept, setNewReviewerDept] = useState('항공기계과');
  const [newReviewProduct, setNewReviewProduct] = useState('공학용 계산기 직거래');
  const [newReviewContent, setNewReviewContent] = useState('');

  const likedIdSet = useMemo(() => new Set(likes.map((l) => l.product_id)), [likes]);

  const sellingProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          (p.seller_id === profile.id || p.seller_name === profile.name) &&
          p.status !== '거래완료'
      ),
    [products, profile.id, profile.name]
  );

  const completedProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          (p.seller_id === profile.id || p.seller_name === profile.name) &&
          p.status === '거래완료'
      ),
    [products, profile.id, profile.name]
  );

  const likedProducts = useMemo(
    () => products.filter((p) => likedIdSet.has(p.id)),
    [products, likedIdSet]
  );

  const currentTabProducts =
    activeTab === 'selling'
      ? sellingProducts
      : activeTab === 'completed'
      ? completedProducts
      : likedProducts;

  const displayedReviews = showAllReviews ? reviews : reviews.slice(0, 1);

  const handleSubmitReview = async () => {
    if (!newReviewContent.trim()) return;
    const rev: Review = {
      id: `rev-${Date.now()}`,
      target_user_id: profile.id,
      reviewer_name: newReviewerName.trim() || '인하 학우',
      reviewer_dept: newReviewerDept.trim() || '컴퓨터정보과',
      reviewer_year: '23',
      rating: 5,
      content: newReviewContent.trim(),
      product_title: newReviewProduct.trim() || '캠퍼스 안전 직거래',
      location_label: '학생회관 1층 로비',
      time_label: '방금 전',
      helpful_count: 0,
      created_at: new Date().toISOString(),
    };
    await onCreateReview(rev);
    setNewReviewContent('');
    setShowReviewModal(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 h-13 flex items-center justify-between">
        <div className="w-16" />
        <h1 className="text-[15px] font-bold text-[#111827] truncate">재학생 프로필 및 신뢰도</h1>
        <div className="flex items-center gap-1">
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
            onClick={onOpenOnboarding}
            aria-label="재학생 인증 관리"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#374151] hover:bg-gray-100"
          >
            <Bell className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      <div className="px-4 pt-3.5 space-y-4">
        {/* Profile Header Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="relative shrink-0">
            <div className="w-15 h-15 rounded-full overflow-hidden border-2 border-[#EEF2FF]">
              <SafeImage
                src={profile.avatar_url}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#4F46E5] text-white flex items-center justify-center ring-2 ring-white">
              <CheckCircle2 className="w-3 h-3" />
            </span>
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-[17px] font-extrabold text-[#111827]">{profile.name}</h2>
              <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-bold">
                {profile.department} {profile.admission_year}학번 재학생
              </span>
            </div>

            <p className="text-[11px] font-medium text-[#10B981] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>인하공전 웹메일 인증 완료 (@itc.ac.kr)</span>
            </p>

            <div className="flex items-center gap-2 text-[11px] pt-0.5">
              <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#4B5563] font-medium">
                2026.09 갱신
              </span>
              <span className="inline-flex items-center gap-0.5 font-bold text-[#FF5A36] tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                거래온도 {profile.trade_temp}°C
              </span>
            </div>
          </div>
        </section>

        {/* Campus Manner GPA Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#374151] flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-[#4F46E5]" />
              캠퍼스 매너학점
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#1E1B4B] text-white text-[10px] font-bold">
              🎓 A+ 특별장학생 등급
            </span>
          </div>

          <div className="flex items-end justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[30px] font-extrabold text-[#4F46E5] leading-none tabular-nums">
                {profile.manner_gpa.toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-[#9CA3AF]">/ 4.5 만점</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-[#ECFDF5] text-[#10B981] text-[11px] font-bold">
              상위 0.8%
            </span>
          </div>

          <p className="text-[11px] text-[#6B7280]">
            기본 3.0학점에서 24번의 완벽한 매너 거래로 가산점을 받았습니다.
          </p>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="w-full h-2.5 rounded-full bg-[#F3F4F6] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF5A36] via-[#8B5CF6] to-[#4F46E5]"
                style={{ width: '94%' }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#9CA3AF]">
              <span>일반 학점 (3.0)</span>
              <span>우수 (4.0)</span>
              <span className="text-[#4F46E5] font-bold">최우수 장학생 (4.5+)</span>
            </div>
          </div>

          {/* 3-Column Metrics */}
          <div className="grid grid-cols-3 divide-x divide-[#F3F4F6] pt-2 border-t border-[#F3F4F6] text-center">
            <div className="px-1">
              <p className="text-[11px] text-[#6B7280]">약속 준수율</p>
              <p className="text-sm font-extrabold text-[#111827] mt-0.5 tabular-nums">
                {profile.promise_rate}%
              </p>
              <p className="text-[10px] text-[#4F46E5] font-medium">(24회 무지각)</p>
            </div>
            <div className="px-1">
              <p className="text-[11px] text-[#6B7280]">평균 응답</p>
              <p className="text-sm font-extrabold text-[#111827] mt-0.5">
                {profile.avg_response}
              </p>
              <p className="text-[10px] text-[#10B981] font-medium">⚡ 초고속</p>
            </div>
            <div className="px-1">
              <p className="text-[11px] text-[#6B7280]">캠퍼스 직거래</p>
              <p className="text-sm font-extrabold text-[#111827] mt-0.5 tabular-nums">
                {profile.trade_count}회
              </p>
              <p className="text-[10px] text-[#6B7280]">(학관/7호관)</p>
            </div>
          </div>
        </section>

        {/* Badges Section */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#111827]">
              획득한 안심 인하 뱃지 <span className="text-[#4F46E5]">({BADGE_ITEMS.length})</span>
            </h3>
            <span className="text-[11px] text-[#9CA3AF]">활동 기준 충족</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {BADGE_ITEMS.map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.title}
                  className={`rounded-xl border p-2.5 flex items-center gap-2 ${badge.bg}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold truncate">{badge.title}</p>
                    <p className="text-[10px] opacity-85 truncate">{badge.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Reviews Section */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#111827]">
              학우들이 남긴 거래 후기{' '}
              <span className="text-[#4F46E5] tabular-nums">({reviews.length + 22}개)</span>
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowReviewModal(true)}
                className="text-[11px] font-bold text-[#4F46E5] inline-flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" />
                후기 작성
              </button>
              <button
                type="button"
                onClick={() => setShowAllReviews((v) => !v)}
                className="text-[11px] font-medium text-[#6B7280] inline-flex items-center"
              >
                {showAllReviews ? '접기' : '전체보기'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {displayedReviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-[#FFF5F2] text-[#FF5A36] text-xs font-bold flex items-center justify-center">
                      {rev.reviewer_dept.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#111827]">
                        {rev.reviewer_dept} {rev.reviewer_year}학번 {rev.reviewer_name}
                      </p>
                      <p className="text-[10px] text-[#9CA3AF]">
                        {rev.time_label} · {rev.location_label}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 text-[#F59E0B]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#F59E0B]" />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-[#374151] leading-relaxed">"{rev.content}"</p>

                <div className="flex items-center justify-between pt-1">
                  <span className="px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-semibold">
                    📖 {rev.product_title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onIncrementHelpful(rev.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[11px] font-semibold text-[#4B5563] tabular-nums transition-colors"
                  >
                    <ThumbsUp className="w-3 h-3" />
                    도움돼요 {rev.helpful_count}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Bottom 3-Tab Switch */}
        <section className="space-y-3">
          <div className="grid grid-cols-3 bg-[#EEF2FF] p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveTab('selling')}
              className={`h-9 rounded-xl text-[11px] font-bold transition-all tabular-nums ${
                activeTab === 'selling'
                  ? 'bg-[#4F46E5] text-white shadow-xs'
                  : 'text-[#4B5563]'
              }`}
            >
              판매중인 물품 ({sellingProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('completed')}
              className={`h-9 rounded-xl text-[11px] font-bold transition-all tabular-nums ${
                activeTab === 'completed'
                  ? 'bg-[#4F46E5] text-white shadow-xs'
                  : 'text-[#4B5563]'
              }`}
            >
              거래 완료 내역 ({completedProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('liked')}
              className={`h-9 rounded-xl text-[11px] font-bold transition-all tabular-nums ${
                activeTab === 'liked'
                  ? 'bg-[#4F46E5] text-white shadow-xs'
                  : 'text-[#4B5563]'
              }`}
            >
              찜한 목록 ({likedProducts.length})
            </button>
          </div>

          {currentTabProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-7 text-center">
              <p className="text-xs font-semibold text-[#4B5563]">
                {activeTab === 'selling'
                  ? '현재 판매 중인 물품이 없습니다.'
                  : activeTab === 'completed'
                  ? '거래 완료된 물품이 아직 없습니다.'
                  : '찜한 물품이 없습니다. 하트를 눌러 관심 물품을 저장해보세요!'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {currentTabProducts.map((item) => (
                <article
                  key={item.id}
                  onClick={() => onSelectProduct(item)}
                  className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden cursor-pointer hover:border-[#C7D2FE] transition-all shadow-2xs"
                >
                  <div className="relative aspect-[16/10] bg-gray-100">
                    <SafeImage
                      src={item.images[0]}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold text-white shadow-xs ${
                        item.status === '예약중'
                          ? 'bg-[#F59E0B]'
                          : item.status === '거래완료'
                          ? 'bg-[#10B981]'
                          : 'bg-[#4F46E5]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="p-3.5">
                    <p className="text-[11px] text-[#6B7280]">
                      {item.target_department} / {item.trade_locations[0] || '학생회관 로비'}
                    </p>
                    <h4 className="text-[14px] font-bold text-[#111827] mt-0.5">{item.title}</h4>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[16px] font-extrabold text-[#FF5A36] tabular-nums">
                        {formatWon(item.price)}
                      </span>
                      <div className="flex items-center gap-2.5 text-xs text-[#6B7280] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {item.chats_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5" />
                          {item.likes_count}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Bottom Guarantee Banner */}
        <div className="rounded-2xl bg-[#EEF2FF]/70 border border-[#E0E7FF] p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white text-[#4F46E5] flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#111827]">인하 안심 직거래 보증</p>
              <p className="text-[11px] text-[#6B7280]">
                재학생 인증자 간 거래 사고율 0% 유지 중
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
        </div>
      </div>

      {/* Add Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111827]">학우 거래 후기 남기기</h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newReviewerName}
                onChange={(e) => setNewReviewerName(e.target.value)}
                placeholder="작성자 (예: 박*준 학우)"
                className="h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-medium"
              />
              <input
                type="text"
                value={newReviewerDept}
                onChange={(e) => setNewReviewerDept(e.target.value)}
                placeholder="학과"
                className="h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-medium"
              />
            </div>
            <input
              type="text"
              value={newReviewProduct}
              onChange={(e) => setNewReviewProduct(e.target.value)}
              placeholder="거래한 물품명"
              className="w-full h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-medium"
            />
            <textarea
              rows={3}
              value={newReviewContent}
              onChange={(e) => setNewReviewContent(e.target.value)}
              placeholder="학우님과의 직거래 후기를 남겨주세요..."
              className="w-full p-3 rounded-xl bg-[#F3F4F6] text-xs resize-none"
            />
            <button
              type="button"
              onClick={handleSubmitReview}
              className="w-full h-11 rounded-xl bg-[#4F46E5] text-white text-xs font-bold"
            >
              후기 등록하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
