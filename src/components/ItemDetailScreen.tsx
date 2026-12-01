import { useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Flame,
  GraduationCap,
  Handshake,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Share2,
  Shield,
  ShieldCheck,
  Store,
  Video,
} from 'lucide-react';
import { OFFICIAL_SAFE_ZONES } from '../data/seedData';
import { formatRelativeTime, formatWon } from '../services/marketService';
import type { Product, Profile } from '../types/market';
import { SafeImage } from './SafeImage';

interface ItemDetailScreenProps {
  product: Product;
  currentUser: Profile;
  isLiked: boolean;
  onBack: () => void;
  onToggleLike: (product: Product) => Promise<void>;
  onStartChat: (product: Product, selectedZone: string, autoReserve: boolean) => Promise<void>;
  onOpenProfile: () => void;
  onShowToast: (msg: string) => void;
}

export function ItemDetailScreen({
  product,
  currentUser,
  isLiked,
  onBack,
  onToggleLike,
  onStartChat,
  onOpenProfile,
  onShowToast,
}: ItemDetailScreenProps) {
  const images = product.images.length > 0 ? product.images : [''];
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedZone, setSelectedZone] = useState(
    OFFICIAL_SAFE_ZONES[0].name
  );
  const [isProcessing, setIsProcessing] = useState(false);

  const handleShare = async () => {
    const shareText = `[인하공전 마켓] ${product.title} - ${formatWon(product.price)}`;
    try {
      await navigator.clipboard.writeText(shareText);
      onShowToast('상품 정보가 클립보드에 복사되었습니다.');
    } catch {
      onShowToast(shareText);
    }
  };

  const handleAction = async (autoReserve: boolean) => {
    setIsProcessing(true);
    try {
      await onStartChat(product, selectedZone, autoReserve);
    } finally {
      setIsProcessing(false);
    }
  };

  const renderZoneIcon = (iconType: string, active: boolean) => {
    const cls = `w-4 h-4 ${active ? 'text-white' : 'text-[#9CA3AF]'}`;
    if (iconType === 'shield') return <Shield className={cls} />;
    if (iconType === 'book') return <BookOpen className={cls} />;
    if (iconType === 'building') return <Building2 className={cls} />;
    return <Store className={cls} />;
  };

  return (
    <div className="pb-36 bg-[#F8F9FA] min-h-screen">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 h-13 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로 가기"
          className="w-9 h-9 -ml-2 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h1 className="text-[15px] font-bold text-[#111827]">Item Detail</h1>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShare}
            aria-label="공유하기"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#374151] hover:bg-gray-100"
          >
            <Share2 className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="내 프로필"
            className="w-8 h-8 rounded-full overflow-hidden border border-[#E5E7EB]"
          >
            <SafeImage
              src={currentUser.avatar_url}
              alt={currentUser.name}
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </header>

      {/* Image Carousel */}
      <div className="relative aspect-[4/3] bg-gray-200 overflow-hidden">
        <SafeImage
          src={images[slideIndex]}
          alt={`${product.title} 이미지 ${slideIndex + 1}`}
          className="w-full h-full object-cover"
        />

        {/* Top-left Status Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981] text-white text-[11px] font-bold shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5" />
            실물 검증 완료
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#4F46E5] text-[11px] font-bold shadow-sm">
            {product.condition_badge || 'S급 상태'}
          </span>
        </div>

        {/* Slide Controls */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i - 1 + images.length) % images.length)}
              aria-label="이전 사진"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i + 1) % images.length)}
              aria-label="다음 사진"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Bottom-right Image Counter */}
        <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-[11px] font-semibold inline-flex items-center gap-1 tabular-nums">
          <ImageIcon className="w-3 h-3" />
          <span>
            {slideIndex + 1} / {images.length}
          </span>
        </div>
      </div>

      <div className="px-4 -mt-3 relative z-10 space-y-3">
        {/* Seller Profile Card */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full text-left bg-white rounded-2xl border border-[#E5E7EB] p-3.5 flex items-center gap-3 shadow-xs"
        >
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-full overflow-hidden border border-[#E5E7EB]">
              <SafeImage
                src={product.seller_avatar}
                alt={product.seller_name}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#10B981] text-white flex items-center justify-center ring-2 ring-white">
              <CheckCircle2 className="w-2.5 h-2.5" />
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[13px] font-bold text-[#111827]">
                {product.seller_dept} {product.seller_year}학번 {product.seller_name}
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" />
                인증학우
              </span>
            </div>
            <p className="text-[11px] font-semibold text-[#4F46E5] mt-1 flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span>
                매너학점 {product.seller_manner_gpa.toFixed(1)} / 4.5 만점 (A+ 등급) · 24회 100%
                약속 엄수
              </span>
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
        </button>

        {/* Product Detail Info Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2 text-xs text-[#6B7280]">
            <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-semibold">
              {product.category}
            </span>
            <span>{formatRelativeTime(product.created_at)}</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye className="w-3.5 h-3.5" />
              {product.views}회
            </span>
          </div>

          <h2 className="text-[18px] font-extrabold text-[#111827] leading-snug">
            {product.title}
          </h2>

          {/* FOMO Alert */}
          <div className="rounded-xl bg-[#FFF5F2] border border-[#FFE4DD] px-3 py-2 flex items-center gap-1.5 text-xs font-semibold text-[#E04F33]">
            <Flame className="w-4 h-4 text-[#FF5A36] shrink-0" />
            <span>인하공전 학우 3명이 구매를 고민하고 있어요!</span>
          </div>

          {/* Description */}
          <div className="rounded-xl bg-[#F8FAFC] p-3.5 text-[13px] text-[#374151] leading-relaxed whitespace-pre-line">
            {product.description}
          </div>

          {/* Condition / Benefit Hashtags */}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {(product.tags.length > 0
              ? product.tags
              : ['필기 없음', '밑줄 없음', '족보/요약본 증정']
            ).map((tag, idx) => (
              <span
                key={tag}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  idx === 2
                    ? 'bg-[#EEF2FF] text-[#4F46E5]'
                    : 'bg-[#ECFDF5] text-[#059669]'
                }`}
              >
                {idx === 2 ? (
                  <FileText className="w-3 h-3" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                {tag}
              </span>
            ))}
          </div>
        </section>

        {/* Official InhaTC Safe Trade Zone Selector */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-3 shadow-2xs">
          <div>
            <h3 className="text-[14px] font-bold text-[#111827] flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#4F46E5] fill-[#4F46E5]/15" />
              인하공전 공식 안전 직거래 구역 선택
            </h3>
            <p className="text-[11px] text-[#10B981] font-medium mt-1 flex items-center gap-1">
              <Video className="w-3.5 h-3.5" />
              학내 24시간 안심 CCTV 완비 구역에서 안전하게 거래하세요.
            </p>
          </div>

          <div className="space-y-2">
            {OFFICIAL_SAFE_ZONES.map((zone) => {
              const selected = selectedZone === zone.name;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setSelectedZone(zone.name)}
                  className={`w-full text-left rounded-2xl p-3 flex items-center gap-3 transition-all border ${
                    selected
                      ? 'bg-[#EEF2FF]/75 border-[#4F46E5]'
                      : 'bg-[#F9FAFB] border-[#E5E7EB] hover:border-[#C7D2FE]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      selected ? 'bg-[#4F46E5]' : 'bg-white border border-[#E5E7EB]'
                    }`}
                  >
                    {renderZoneIcon(zone.icon, selected)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-bold text-[#111827]">{zone.name}</span>
                      {zone.badge && (
                        <span className="px-1.5 py-0.5 rounded bg-[#4F46E5] text-white text-[10px] font-bold">
                          {zone.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">{zone.desc}</p>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected ? 'border-[#4F46E5] bg-[#4F46E5]' : 'border-[#C7D2FE] bg-white'
                    }`}
                  >
                    {selected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#F8FAFC] px-3 py-2 flex items-center gap-2 text-[11px] text-[#6B7280]">
            <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>직거래 예약 시 상호 약속 시간이 거래 캘린더에 자동 동기화됩니다.</span>
          </div>
        </section>
      </div>

      {/* Sticky Action Bar above BottomNav */}
      <div className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] px-3 py-2.5 flex items-center gap-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={() => onToggleLike(product)}
          aria-label="찜하기"
          className={`w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0 transition-colors ${
            isLiked
              ? 'bg-[#FFF5F2] border-[#FF5A36]/40 text-[#FF5A36]'
              : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#6B7280]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#FF5A36]' : ''}`} />
          <span className="text-[10px] font-bold tabular-nums leading-none mt-0.5">
            {product.likes_count}
          </span>
        </button>

        <div className="min-w-[78px]">
          <p className="text-[10px] font-medium text-[#6B7280]">학우 특별가</p>
          <p className="text-[16px] font-extrabold text-[#FF5A36] tabular-nums leading-tight">
            {formatWon(product.price)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleAction(false)}
          disabled={isProcessing}
          className="flex-1 h-11 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4F46E5] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          <span>1:1 채팅</span>
        </button>

        <button
          type="button"
          onClick={() => handleAction(true)}
          disabled={isProcessing}
          className="flex-[1.35] h-11 rounded-xl bg-[#FF5A36] hover:bg-[#E04F33] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md shadow-[#FF5A36]/25 active:scale-[0.98] transition-all"
        >
          <Handshake className="w-4 h-4" />
          <span>안전 직거래 예약</span>
        </button>
      </div>
    </div>
  );
}
