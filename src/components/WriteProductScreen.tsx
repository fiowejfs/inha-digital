import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Camera,
  Check,
  CheckCircle2,
  Database,
  ImagePlus,
  Lightbulb,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Shield,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import {
  INHA_DEPARTMENTS,
  ISBN_BOOK_CATALOG,
  WRITE_TRADE_LOCATIONS,
} from '../data/seedData';
import { uploadMarketImage } from '../services/marketService';
import type { Product, ProductCategory, Profile } from '../types/market';

interface WriteProductScreenProps {
  currentUser: Profile;
  tablesReady: boolean;
  onClose: () => void;
  onSubmitProduct: (product: Product) => Promise<void>;
  onOpenSupabaseModal: () => void;
}

interface PendingPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

const WRITE_CATEGORIES: Exclude<ProductCategory, '전체'>[] = [
  '전공서적',
  '실습 기자재/노트북',
  '자취용품',
  '학과 잠바/굿즈',
  '무료나눔',
];

export function WriteProductScreen({
  currentUser,
  onClose,
  onSubmitProduct,
  onOpenSupabaseModal,
}: WriteProductScreenProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [showPhotoSourceMenu, setShowPhotoSourceMenu] = useState(false);
  const [showIsbnModal, setShowIsbnModal] = useState(false);
  const [isbnInput, setIsbnInput] = useState('9791156645123');

  const [title, setTitle] = useState('컴퓨터정보과 2학년 윈도우프로그래밍 (중간 족보 포함)');
  const [category, setCategory] = useState<Exclude<ProductCategory, '전체'>>('전공서적');
  const [targetDept, setTargetDept] = useState(currentUser.department || '컴퓨터정보과');
  const [priceInput, setPriceInput] = useState('18,000');
  const [negotiable, setNegotiable] = useState(true);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([
    '학생회관 로비',
    '도서관 앞 벤치',
  ]);
  const [description, setDescription] = useState(
    '인하공전 컴퓨터정보과 2학기 수업 교재입니다. 필기감 거의 없고 깨끗합니다! 중간고사 족보 요약본 프린트물도 책 사이에 같이 넣어드려요. 학관 1층 로비나 7호관 앞 공강시간에 직거래 가능합니다.'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const currentDivision =
    INHA_DEPARTMENTS.find((d) => d.name === targetDept)?.division || 'IT공학계열';

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remaining = 10 - photos.length;
    if (remaining <= 0) {
      setUploadError('사진은 최대 10장까지 첨부할 수 있습니다.');
      return;
    }

    const picked = Array.from(fileList).slice(0, remaining);
    const nextPhotos: PendingPhoto[] = picked.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setPhotos((prev) => [...prev, ...nextPhotos]);
    setUploadError(null);
    setShowPhotoSourceMenu(false);
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const toggleLocation = (locName: string) => {
    setSelectedLocations((prev) =>
      prev.includes(locName)
        ? prev.length > 1
          ? prev.filter((l) => l !== locName)
          : prev
        : [...prev, locName]
    );
  };

  const handlePriceChange = (raw: string) => {
    const numeric = raw.replace(/[^0-9]/g, '');
    if (!numeric) {
      setPriceInput('');
      return;
    }
    setPriceInput(Number(numeric).toLocaleString('ko-KR'));
  };

  const applyIsbnBook = (book: (typeof ISBN_BOOK_CATALOG)[number]) => {
    setTitle(book.title);
    setCategory('전공서적');
    setTargetDept(book.department);
    setPriceInput(book.price.toLocaleString('ko-KR'));
    setDescription(book.description);
    setShowIsbnModal(false);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setUploadError('물품 제목을 입력해주세요.');
      return;
    }
    const numericPrice = category === '무료나눔' ? 0 : Number(priceInput.replace(/[^0-9]/g, '') || 0);

    setIsSubmitting(true);
    setUploadError(null);

    try {
      // Real Supabase Storage upload for all attached photos (no Base64 fallback)
      const uploadedUrls: string[] = [];
      for (const item of photos) {
        const publicUrl = await uploadMarketImage(item.file, 'products');
        uploadedUrls.push(publicUrl);
      }

      const newProduct: Product = {
        id: `prod-${Date.now()}`,
        seller_id: currentUser.id,
        seller_name: currentUser.name,
        seller_dept: currentUser.department,
        seller_year: currentUser.admission_year,
        seller_avatar: currentUser.avatar_url,
        seller_manner_gpa: currentUser.manner_gpa,
        title: title.trim().slice(0, 40),
        category,
        target_department: targetDept,
        price: numericPrice,
        original_price: category === '전공서적' ? Math.round(numericPrice * 1.75) : null,
        negotiable,
        status: '판매중',
        condition_badge: photos.length > 0 ? '실물 S급' : '상태 A+',
        tags: [
          negotiable ? '가격 제안 가능' : '가격 고정',
          '재학생 직거래',
          category === '전공서적' ? '족보/요약본 증정' : '즉시 거래가능',
        ],
        description: description.trim().slice(0, 500),
        images: uploadedUrls,
        trade_locations:
          selectedLocations.length > 0 ? selectedLocations : ['학생회관 1층 로비'],
        views: 1,
        likes_count: 0,
        chats_count: 0,
        is_urgent: false,
        created_at: new Date().toISOString(),
      };

      await onSubmitProduct(newProduct);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '물품 등록 중 오류가 발생했습니다. 다시 시도해주세요.';
      setUploadError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-10">
      {/* Hidden File Inputs for Real Camera & Gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFilesSelected(e.target.files)}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFilesSelected(e.target.files)}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 h-13 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="w-9 h-9 -ml-2 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>

        <h1 className="text-[15px] font-bold text-[#111827]">물품 등록하기</h1>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="px-3.5 h-8 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold disabled:opacity-60"
        >
          {isSubmitting ? '등록 중' : '완료'}
        </button>
      </header>

      <div className="px-4 pt-3.5 space-y-3.5">
        {/* Welcome Tip Banner */}
        <div className="rounded-2xl bg-[#EEF2FF] border border-[#E0E7FF] p-3.5 flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-[#4F46E5] text-white flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-[#1E1B4B]">필기된 전공책이나 사용한 실습복도 환영해요!</p>
            <p className="text-[#4F46E5] font-medium mt-0.5">
              지난 학기 등록된 학우 물품의 <strong>89%</strong>가 3일 안에 완판되었습니다.
              안심하고 올려보세요.
            </p>
          </div>
        </div>

        {/* Upload / Submit Error Alert with Explicit Retry */}
        {uploadError && (
          <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-[#991B1B]">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold">업로드 / 등록 오류</p>
                <p className="mt-0.5 leading-relaxed">{uploadError}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex-1 h-9 rounded-xl bg-[#DC2626] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                업로드 다시 시도
              </button>
              <button
                type="button"
                onClick={onOpenSupabaseModal}
                className="px-3 h-9 rounded-xl bg-white border border-[#FCA5A5] text-[#991B1B] text-xs font-semibold inline-flex items-center gap-1"
              >
                <Database className="w-3.5 h-3.5" />
                버킷/SQL 설정
              </button>
            </div>
          </div>
        )}

        {/* Photo Attachment Section */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[13px] font-bold text-[#111827]">사진 첨부</h2>
              <span className="text-xs text-[#9CA3AF]">(선택 권장)</span>
            </div>
            <button
              type="button"
              onClick={() => setShowIsbnModal(true)}
              className="px-3 py-1.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Barcode className="w-3.5 h-3.5" />
              ISBN 바코드 스캔
            </button>
          </div>

          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1">
            {/* Camera / Photo Picker Button */}
            <button
              type="button"
              onClick={() => setShowPhotoSourceMenu(true)}
              className="w-20 h-20 rounded-2xl bg-[#EEF2FF]/70 border border-[#C7D2FE] text-[#4F46E5] flex flex-col items-center justify-center shrink-0 hover:bg-[#EEF2FF] transition-colors"
            >
              <Camera className="w-5 h-5 mb-1" />
              <span className="text-[11px] font-bold tabular-nums">{photos.length} / 10</span>
            </button>

            {/* Attached Previews */}
            {photos.map((photo, index) => (
              <div
                key={photo.id}
                className="relative w-20 h-20 rounded-2xl overflow-hidden border border-[#E5E7EB] shrink-0 bg-gray-100"
              >
                <img
                  src={photo.previewUrl}
                  alt={`첨부 사진 ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                {index === 0 && (
                  <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] font-semibold text-center py-0.5">
                    대표
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(photo.id)}
                  aria-label="사진 삭제"
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#FF5A36] text-white flex items-center justify-center shadow-sm"
                >
                  <X className="w-3 h-3" strokeWidth={3} />
                </button>
              </div>
            ))}

            {/* + 실물 상태 Add Button */}
            {photos.length < 10 && (
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="w-20 h-20 rounded-2xl bg-[#F3F4F6] hover:bg-[#E5E7EB] border border-dashed border-[#D1D5DB] text-[#6B7280] flex flex-col items-center justify-center shrink-0 transition-colors"
              >
                <Plus className="w-4 h-4 mb-1" />
                <span className="text-[11px] font-medium">실물 상태</span>
              </button>
            )}
          </div>
        </section>

        {/* Title Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#111827]">글 제목</label>
            <span className="text-[11px] font-medium text-[#9CA3AF] tabular-nums">
              {title.length}/40자
            </span>
          </div>
          <input
            type="text"
            maxLength={40}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="전공서적명, 모델명, 사이즈 등을 입력해주세요"
            className="w-full h-11 px-3.5 rounded-xl bg-[#EEF2FF]/50 border border-transparent focus:border-[#4F46E5] focus:bg-white text-[13px] font-bold text-[#111827] focus:outline-none transition-colors"
          />
        </section>

        {/* Category Selection Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-2.5">
          <label className="block text-xs font-bold text-[#111827]">카테고리 선택</label>
          <div className="flex flex-wrap gap-2">
            {WRITE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-xs'
                      : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                  }`}
                >
                  {cat === '학과 잠바/굿즈' ? '학과 과잠/굿즈' : cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Target Department Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#111827]">타깃 학과 설정</label>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#10B981]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              인증 학우 우선
            </span>
          </div>

          <div className="relative flex items-center bg-[#EEF2FF]/50 rounded-xl px-3 h-11 border border-[#E0E7FF]">
            <span className="px-2 py-0.5 rounded-md bg-white text-[#4F46E5] text-[10px] font-bold mr-2.5 shrink-0 border border-[#E0E7FF]">
              {currentDivision}
            </span>
            <select
              value={targetDept}
              onChange={(e) => setTargetDept(e.target.value)}
              className="flex-1 bg-transparent text-[13px] font-bold text-[#111827] focus:outline-none cursor-pointer"
            >
              {INHA_DEPARTMENTS.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <p className="text-[11px] text-[#6B7280] flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-[#4F46E5]" />
            <span>
              {targetDept} 학우 피드 최상단에 <strong>24시간</strong> 동안 우선 노출됩니다.
            </span>
          </p>
        </section>

        {/* Price Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#111827]">판매 가격</label>
            <button
              type="button"
              onClick={() => setNegotiable((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#374151]"
            >
              <span
                className={`w-4 h-4 rounded flex items-center justify-center transition-colors ${
                  negotiable ? 'bg-[#4F46E5] text-white' : 'bg-[#E5E7EB] text-transparent'
                }`}
              >
                <Check className="w-3 h-3" strokeWidth={3} />
              </span>
              가격 제안 받기
            </button>
          </div>

          <div className="flex items-center bg-[#F3F4F6] rounded-xl px-3.5 h-11">
            <span className="text-sm font-extrabold text-[#FF5A36] mr-2">₩</span>
            <input
              type="text"
              inputMode="numeric"
              disabled={category === '무료나눔'}
              value={category === '무료나눔' ? '0' : priceInput}
              onChange={(e) => handlePriceChange(e.target.value)}
              placeholder="0"
              className="flex-1 bg-transparent text-base font-extrabold text-[#111827] tabular-nums focus:outline-none"
            />
            <span className="text-xs font-semibold text-[#6B7280]">원</span>
          </div>

          <div className="rounded-xl bg-[#EEF2FF]/60 px-3 py-2 flex items-center gap-2 text-[11px] text-[#4B5563]">
            <TrendingUp className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
            <span>
              선배들의 최근 거래가:{' '}
              <strong className="text-[#4F46E5] underline underline-offset-2 tabular-nums">
                16,000원 ~ 20,000원
              </strong>
            </span>
          </div>
        </section>

        {/* Safe Trade Locations Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#10B981]" />
              교내 안심 직거래 장소
            </span>
            <span className="text-[11px] text-[#9CA3AF]">복수 선택 가능</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {WRITE_TRADE_LOCATIONS.map((loc) => {
              const active = selectedLocations.includes(loc.name);
              return (
                <button
                  key={loc.name}
                  type="button"
                  onClick={() => toggleLocation(loc.name)}
                  className={`h-10 px-2.5 rounded-xl border text-left flex items-center justify-between gap-1 transition-all ${
                    active
                      ? 'bg-[#EEF2FF]/75 border-[#4F46E5] text-[#111827]'
                      : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#4B5563]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                        active
                          ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                          : 'bg-white border-[#D1D5DB]'
                      }`}
                    >
                      {active && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                    </span>
                    <span className="text-[11px] font-semibold truncate">{loc.name}</span>
                  </div>
                  {loc.tag && (
                    <span className="px-1.5 py-0.5 rounded bg-white text-[#4F46E5] text-[9px] font-bold shrink-0 border border-[#E0E7FF]">
                      {loc.tag}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Description Card */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#111827]">자세한 설명</label>
            <span className="text-[11px] font-medium text-[#9CA3AF] tabular-nums">
              {description.length}/500자
            </span>
          </div>
          <textarea
            rows={4}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="교재 상태, 필기 여부, 족보 포함 여부, 직거래 가능한 공강 시간을 적어주세요."
            className="w-full p-3 rounded-xl bg-[#F3F4F6] focus:bg-white border border-transparent focus:border-[#4F46E5] text-xs text-[#111827] leading-relaxed resize-none focus:outline-none transition-colors"
          />
        </section>

        <p className="text-center text-[11px] text-[#6B7280] flex items-center justify-center gap-1 pt-1">
          <Shield className="w-3.5 h-3.5 text-[#9CA3AF]" />
          인하공업전문대학 재학생 인증 학우끼리만 안전하게 거래됩니다.
        </p>

        {/* Submit CTA */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full h-13 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#4F46E5]/25 active:scale-[0.99] transition-all disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Supabase Storage 업로드 & 등록 중...</span>
            </>
          ) : (
            <>
              <span>등록 완료하고 학우들에게 알리기</span>
              <Send className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Photo Source Action Sheet (Camera vs Gallery) */}
      {showPhotoSourceMenu && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-[430px] bg-white rounded-t-3xl p-5 space-y-2.5 shadow-2xl">
            <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-[#111827] text-center mb-2">
              물품 실물 사진 첨부 ({photos.length}/10장)
            </h3>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="w-full h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] font-bold text-sm flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" />
              카메라로 직접 촬영하기
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="w-full h-12 rounded-2xl bg-[#F3F4F6] text-[#111827] font-bold text-sm flex items-center justify-center gap-2"
            >
              <ImagePlus className="w-4 h-4" />
              앨범에서 사진 여러 장 선택하기
            </button>
            <button
              type="button"
              onClick={() => setShowPhotoSourceMenu(false)}
              className="w-full h-11 rounded-2xl text-[#6B7280] font-semibold text-xs"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* ISBN Barcode Scanner Modal */}
      {showIsbnModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Barcode className="w-5 h-5 text-[#4F46E5]" />
                <h3 className="text-base font-bold text-[#111827]">전공서적 ISBN 바코드 스캔</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIsbnModal(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#111827] p-4 text-center text-white space-y-2 relative overflow-hidden">
              <div className="mx-auto w-56 h-20 border-2 border-[#10B981] rounded-xl flex items-center justify-center relative">
                <div className="w-full h-0.5 bg-[#FF5A36] animate-pulse" />
                <span className="absolute bottom-1 text-[10px] font-mono text-[#A7F3D0]">
                  ISBN-13 AUTO RECOGNITION
                </span>
              </div>
              <p className="text-xs text-gray-300">
                교재 뒷면 바코드를 비추거나 아래 ISBN을 선택해 자동 입력하세요.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={isbnInput}
                onChange={(e) => setIsbnInput(e.target.value)}
                placeholder="ISBN 13자리 입력"
                className="flex-1 h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-mono text-[#111827]"
              />
              <button
                type="button"
                onClick={() => {
                  const found =
                    ISBN_BOOK_CATALOG.find((b) => b.isbn === isbnInput.trim()) ||
                    ISBN_BOOK_CATALOG[0];
                  applyIsbnBook(found);
                }}
                className="px-4 h-10 rounded-xl bg-[#4F46E5] text-white text-xs font-bold"
              >
                조회 적용
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#6B7280]">인하공전 인기 전공교재 빠른 스캔</p>
              {ISBN_BOOK_CATALOG.map((book) => (
                <button
                  key={book.isbn}
                  type="button"
                  onClick={() => applyIsbnBook(book)}
                  className="w-full p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF2FF] border border-[#E5E7EB] text-left flex items-center justify-between"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-bold text-[#111827] truncate">{book.title}</p>
                    <p className="text-[10px] font-mono text-[#6B7280]">
                      ISBN {book.isbn} · 추천가 {book.price.toLocaleString('ko-KR')}원
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#4F46E5] shrink-0">자동채움</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
