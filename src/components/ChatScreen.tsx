import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Loader2,
  MapPin,
  MoreVertical,
  Navigation,
  Plus,
  Send,
  Shield,
  Smile,
  Zap,
} from 'lucide-react';
import { OFFICIAL_SAFE_ZONES } from '../data/seedData';
import {
  formatKoreanClock,
  formatRelativeTime,
  formatWon,
  uploadMarketImage,
} from '../services/marketService';
import type { ChatMessage, ChatRoom, ProductStatus, Profile } from '../types/market';
import { SafeImage } from './SafeImage';

interface ChatScreenProps {
  mode: 'list' | 'room';
  currentUser: Profile;
  rooms: ChatRoom[];
  activeRoom: ChatRoom | null;
  messages: ChatMessage[];
  onSelectRoom: (room: ChatRoom) => void;
  onBackFromRoom: () => void;
  onSendMessage: (roomId: string, content: string, imageUrl: string | null) => Promise<void>;
  onConfirmAppointment: (room: ChatRoom, timeSlot: string, location: string) => Promise<void>;
  onChangeProductStatus: (room: ChatRoom, status: ProductStatus) => Promise<void>;
  onOpenSupabaseModal: () => void;
}

const STATUS_OPTIONS: ProductStatus[] = ['판매중', '예약중', '거래완료'];

export function ChatScreen({
  mode,
  currentUser,
  rooms,
  activeRoom,
  messages,
  onSelectRoom,
  onBackFromRoom,
  onSendMessage,
  onConfirmAppointment,
  onChangeProductStatus,
  onOpenSupabaseModal,
}: ChatScreenProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [text, setText] = useState('');
  const [selectedMinutes, setSelectedMinutes] = useState(12 * 60 + 30); // 12:30 default
  const [selectedZone, setSelectedZone] = useState(
    activeRoom?.selected_zone || '학생회관 1층 로비'
  );
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [isConfirmingAppt, setIsConfirmingAppt] = useState(false);
  const [isUploadingImg, setIsUploadingImg] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (activeRoom?.selected_zone) {
      setSelectedZone(activeRoom.selected_zone);
    }
  }, [activeRoom?.id, activeRoom?.selected_zone]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, mode]);

  const formatMinutesToTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = String(mins % 60).padStart(2, '0');
    return `${h}:${m}`;
  };

  // Slider thumb percent inside 11:00 (660) ~ 14:00 (840)
  const thumbPercent = ((selectedMinutes - 660) / (840 - 660)) * 100;

  const handleSend = async () => {
    if (!activeRoom || !text.trim()) return;
    const msgText = text.trim();
    setText('');
    await onSendMessage(activeRoom.id, msgText, null);
  };

  const handleImagePick = async (file: File | undefined) => {
    if (!file || !activeRoom) return;
    setIsUploadingImg(true);
    setUploadError(null);
    try {
      const publicUrl = await uploadMarketImage(file, 'chat');
      await onSendMessage(activeRoom.id, '', publicUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : '채팅 이미지 업로드에 실패했습니다.'
      );
    } finally {
      setIsUploadingImg(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const handleConfirm = async () => {
    if (!activeRoom) return;
    setIsConfirmingAppt(true);
    try {
      await onConfirmAppointment(activeRoom, formatMinutesToTime(selectedMinutes), selectedZone);
    } finally {
      setIsConfirmingAppt(false);
    }
  };

  const cycleSafeZone = () => {
    const idx = OFFICIAL_SAFE_ZONES.findIndex((z) => z.shortName === selectedZone || z.name === selectedZone);
    const next = OFFICIAL_SAFE_ZONES[(idx + 1) % OFFICIAL_SAFE_ZONES.length];
    setSelectedZone(next.shortName);
  };

  // Chat List Mode
  if (mode === 'list' || !activeRoom) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] pb-24">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 h-13 flex items-center justify-between">
          <h1 className="text-[16px] font-bold text-[#111827]">캠퍼스 1:1 채팅</h1>
          <span className="text-[11px] font-semibold text-[#10B981] bg-[#ECFDF5] px-2.5 py-1 rounded-full">
            공강 시간 자동 매칭 지원
          </span>
        </header>

        <div className="px-4 pt-3 space-y-2.5">
          {rooms.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center">
              <p className="text-sm font-bold text-[#374151]">진행 중인 채팅이 없습니다</p>
              <p className="text-xs text-[#6B7280] mt-1">
                관심 있는 물품에서 1:1 채팅이나 안전 직거래 예약을 눌러보세요!
              </p>
            </div>
          ) : (
            rooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room)}
                className="w-full bg-white rounded-2xl border border-[#E5E7EB] p-3.5 flex items-center gap-3 text-left hover:border-[#C7D2FE] active:scale-[0.99] transition-all"
              >
                <div className="relative shrink-0">
                  <div className="w-12 h-12 rounded-full overflow-hidden border border-[#E5E7EB]">
                    <SafeImage
                      src={room.partner_avatar}
                      alt={room.partner_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#10B981] ring-2 ring-white" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-bold text-[#111827] truncate">
                        {room.partner_name}
                      </span>
                      <span className="text-[11px] text-[#6B7280] shrink-0">
                        {room.partner_dept} {room.partner_year}학번
                      </span>
                    </div>
                    <span className="text-[10px] text-[#9CA3AF] shrink-0">
                      {formatRelativeTime(room.updated_at)}
                    </span>
                  </div>

                  <p className="text-xs text-[#4B5563] truncate mt-1">{room.last_message}</p>

                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-medium text-[#4F46E5] truncate">
                      {room.product_title} · {formatWon(room.product_price)}
                    </span>
                    {room.unread_count > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A36] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {room.unread_count}
                      </span>
                    )}
                  </div>
                </div>

                <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F3F4F6] shrink-0">
                  <SafeImage
                    src={room.product_image}
                    alt={room.product_title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // 1:1 Chat Room Mode (Exact match to chat_6_d23b0f7b.png)
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImagePick(e.target.files?.[0])}
      />

      {/* Sticky Header + Product Summary Bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-[#E5E7EB]">
        <header className="px-3 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackFromRoom}
              aria-label="뒤로 가기"
              className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100 shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#4F46E5] font-bold text-sm flex items-center justify-center border border-[#E0E7FF]">
                {activeRoom.partner_name.charAt(0)}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#10B981] ring-2 ring-white" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[14px] font-bold text-[#111827] truncate">
                  {activeRoom.partner_name}
                </span>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#10B981] text-[10px] font-bold shrink-0">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  인증
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280] truncate">
                {activeRoom.partner_dept} {activeRoom.partner_year}학번 ·{' '}
                <span className="text-[#4F46E5] font-semibold">
                  매너학점 {activeRoom.partner_manner.toFixed(1)} A+
                </span>
              </p>
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowStatusMenu((v) => !v)}
              aria-label="거래 상태 메뉴"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#4B5563] hover:bg-gray-100"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
            {showStatusMenu && (
              <div className="absolute right-0 top-10 w-36 bg-white rounded-xl border border-[#E5E7EB] shadow-lg py-1 z-40">
                {STATUS_OPTIONS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setShowStatusMenu(false);
                      onChangeProductStatus(activeRoom, st);
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-semibold text-[#111827] hover:bg-[#EEF2FF] flex items-center justify-between"
                  >
                    <span>{st}로 변경</span>
                    {activeRoom.product_status === st && (
                      <Check className="w-3.5 h-3.5 text-[#4F46E5]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Product Summary Strip */}
        <div className="px-4 py-2.5 bg-[#FAFAFC] border-t border-[#F3F4F6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0 overflow-hidden">
              {activeRoom.product_image ? (
                <SafeImage
                  src={activeRoom.product_image}
                  alt={activeRoom.product_title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <BookOpen className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#111827] truncate">
                {activeRoom.product_title}
              </p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-sm font-extrabold text-[#FF5A36] tabular-nums">
                  {formatWon(activeRoom.product_price)}
                </span>
                {activeRoom.product_original_price && (
                  <span className="text-[11px] text-[#9CA3AF] line-through tabular-nums">
                    정가 {activeRoom.product_original_price.toLocaleString('ko-KR')}원
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const nextIdx =
                (STATUS_OPTIONS.indexOf(activeRoom.product_status) + 1) % STATUS_OPTIONS.length;
              onChangeProductStatus(activeRoom, STATUS_OPTIONS[nextIdx]);
            }}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 transition-colors ${
              activeRoom.product_status === '예약중'
                ? 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]'
                : activeRoom.product_status === '거래완료'
                ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
                : 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]'
            }`}
          >
            {activeRoom.product_status}
          </button>
        </div>
      </div>

      {/* Main Scrollable Chat & Free-Time Scheduler */}
      <div className="flex-1 px-3.5 pt-3 pb-24 space-y-3 overflow-y-auto">
        {/* Free-Time Auto Matching Widget */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-bold text-[#111827] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#4F46E5]" />
              공강 시간 자동 매칭
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-bold">
              <Zap className="w-3 h-3" />
              실시간 일치
            </span>
          </div>

          <p className="text-[13px] font-bold text-[#111827]">
            두 학우 모두{' '}
            <span className="text-[#4F46E5]">화요일 점심(12:00~13:30)</span> 공강입니다!
          </p>

          {/* Interactive Timeline Box */}
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-medium tabular-nums">
              <span className="text-[#9CA3AF]">11:00</span>
              <span className="text-[#4F46E5] font-bold inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
                {formatMinutesToTime(selectedMinutes)} 공강 겹침
              </span>
              <span className="text-[#9CA3AF]">14:00</span>
            </div>

            {/* Visual Timeline + Range Slider */}
            <div className="relative h-6 flex items-center">
              {/* Full Track (11:00 - 14:00) */}
              <div className="w-full h-2.5 rounded-full bg-[#E5E7EB] relative overflow-hidden">
                {/* 12:00 ~ 13:30 Emerald Highlight (33.3% to 83.3%) */}
                <div
                  className="absolute top-0 bottom-0 bg-[#10B981]"
                  style={{ left: '28%', width: '50%' }}
                />
              </div>
              {/* Active Dot Indicator */}
              <div
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#10B981] shadow"
                style={{ left: `${Math.min(95, Math.max(5, thumbPercent))}%` }}
              />
              {/* Interactive Slider limited to overlap 12:00 (720) ~ 13:30 (810) */}
              <input
                type="range"
                min={720}
                max={810}
                step={15}
                value={selectedMinutes}
                onChange={(e) => setSelectedMinutes(Number(e.target.value))}
                aria-label="공강 직거래 시간 선택"
                className="timematch-slider absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
            <p className="text-[10px] text-[#9CA3AF] text-center">
              슬라이더를 좌우로 움직여 12:00~13:30 사이 희망 시간을 조절하세요
            </p>
          </div>

          {/* Recommended Location Row */}
          <button
            type="button"
            onClick={cycleSafeZone}
            className="w-full rounded-xl bg-[#F8FAFC] hover:bg-[#EEF2FF]/60 border border-[#E5E7EB] px-3 py-2 flex items-center justify-between text-xs transition-colors"
          >
            <span className="flex items-center gap-1.5 text-[#374151] font-medium truncate">
              <Navigation className="w-3.5 h-3.5 text-[#FF5A36] shrink-0" />
              <span className="truncate">
                추천 장소: <strong className="text-[#111827]">{selectedZone}</strong> (안심 거래존)
              </span>
            </span>
            <span className="text-[10px] font-semibold text-[#4F46E5] shrink-0 ml-2">변경</span>
          </button>

          {/* Confirm Appointment Button */}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isConfirmingAppt}
            className="w-full h-11 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-[#4F46E5]/20 active:scale-[0.99] transition-all disabled:opacity-60"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>
              {isConfirmingAppt
                ? '약속 확정 저장 중...'
                : `${formatMinutesToTime(selectedMinutes)} 이 시간으로 직거래 약속 확정하기`}
            </span>
          </button>
        </section>

        {/* Safe Zone Notice */}
        <div className="rounded-xl bg-[#EEF2FF]/65 px-3 py-2 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#6B7280]">
          <Shield className="w-3.5 h-3.5 text-[#9CA3AF]" />
          <span>학생회관, 도서관 등 캠퍼스 공식 안심 구역에서 만나세요.</span>
        </div>

        {/* Date Pill */}
        <div className="flex justify-center pt-1">
          <span className="px-3 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-semibold">
            2024년 9월 12일 화요일
          </span>
        </div>

        {/* Storage Upload Error Banner inside Chat */}
        {uploadError && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-center justify-between gap-2 text-xs text-[#991B1B]">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span>{uploadError}</span>
            </div>
            <button
              type="button"
              onClick={onOpenSupabaseModal}
              className="px-2 py-1 rounded-lg bg-white border border-[#FCA5A5] font-semibold shrink-0"
            >
              설정
            </button>
          </div>
        )}

        {/* Messages Stream */}
        <div className="space-y-3.5 pt-1">
          {messages.map((msg) => {
            if (msg.type === 'appointment' && msg.appointment) {
              const appt = msg.appointment;
              return (
                <div
                  key={msg.id}
                  className="bg-white rounded-2xl border-2 border-[#10B981] p-3.5 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#10B981] flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-[#10B981] flex items-center gap-1">
                          캠퍼스 직거래 약속 확정
                        </p>
                        <p className="text-[15px] font-extrabold text-[#111827] mt-0.5 tabular-nums">
                          {appt.date_label} {appt.time_slot}
                        </p>
                        <p className="text-xs text-[#4B5563] mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#FF5A36] shrink-0" />
                          <span>{appt.location}</span>
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-bold shrink-0">
                      자동 연동
                    </span>
                  </div>

                  <div className="pt-2 border-t border-[#F3F4F6] flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-semibold">
                      <Calendar className="w-3 h-3" />
                      모바일 학생증 캘린더 연동됨
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#4B5563] text-[10px] font-semibold">
                      <Bell className="w-3 h-3" />
                      {appt.reminder_minutes}분 전 알림
                    </span>
                  </div>
                </div>
              );
            }

            const isMine = msg.sender_id === currentUser.id;

            if (isMine) {
              return (
                <div key={msg.id} className="flex flex-col items-end">
                  <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-[#4F46E5] text-white px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs">
                    {msg.image_url ? (
                      <SafeImage
                        src={msg.image_url}
                        alt="전송한 사진"
                        className="w-48 h-48 object-cover rounded-xl mb-1"
                      />
                    ) : null}
                    {msg.content && <p className="whitespace-pre-line">{msg.content}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[10px] text-[#9CA3AF]">
                    <span className="text-[#4F46E5] font-semibold">읽음</span>
                    <span className="tabular-nums">{formatKoreanClock(msg.created_at)}</span>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex items-start gap-2">
                <div className="w-8 h-8 rounded-full bg-[#EEF2FF] text-[#4F46E5] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {msg.sender_name.charAt(0)}
                </div>
                <div className="max-w-[80%]">
                  <p className="text-[11px] font-semibold text-[#374151] mb-1">
                    {msg.sender_name}{' '}
                    <span className="font-normal text-[#9CA3AF]">{msg.sender_dept}</span>
                  </p>
                  <div className="rounded-2xl rounded-tl-sm bg-white border border-[#E5E7EB] px-3.5 py-2.5 text-[13px] text-[#111827] leading-relaxed shadow-2xs">
                    {msg.image_url ? (
                      <SafeImage
                        src={msg.image_url}
                        alt="받은 사진"
                        className="w-48 h-48 object-cover rounded-xl mb-1"
                      />
                    ) : null}
                    {msg.content && <p className="whitespace-pre-line">{msg.content}</p>}
                  </div>
                  <p className="text-[10px] text-[#9CA3AF] mt-1 tabular-nums">
                    {formatKoreanClock(msg.created_at)}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Message Input Composer */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-white border-t border-[#E5E7EB] px-3 py-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          disabled={isUploadingImg}
          aria-label="사진 첨부"
          className="w-9 h-9 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#4B5563] flex items-center justify-center shrink-0"
        >
          {isUploadingImg ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
          ) : (
            <Plus className="w-5 h-5" />
          )}
        </button>

        <div className="flex-1 flex items-center bg-[#F3F4F6] rounded-full px-3.5 h-10">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="메시지를 입력하세요..."
            className="flex-1 bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setText((prev) => `${prev} ✈️`)}
            aria-label="이모지 넣기"
            className="text-[#6B7280] hover:text-[#4F46E5] ml-1"
          >
            <Smile className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={!text.trim()}
          aria-label="메시지 전송"
          className="w-10 h-10 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] disabled:bg-[#C7D2FE] text-white flex items-center justify-center shrink-0 transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
