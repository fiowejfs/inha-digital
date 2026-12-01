import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  CreditCard,
  Database,
  GraduationCap,
  HelpCircle,
  Lock,
  Mail,
  Send,
  Shield,
  ShieldCheck,
  Truck,
  Upload,
} from 'lucide-react';
import { IMG_AVATAR, INHA_DEPARTMENTS } from '../data/seedData';
import type { Profile, SupabaseConnectionStatus } from '../types/market';

interface OnboardingScreenProps {
  initialProfile: Profile;
  supabaseStatus: SupabaseConnectionStatus;
  onOpenSupabaseModal: () => void;
  onComplete: (profile: Profile) => Promise<void>;
}

const TEST_CODE = '482910';

export function OnboardingScreen({
  initialProfile,
  supabaseStatus,
  onOpenSupabaseModal,
  onComplete,
}: OnboardingScreenProps) {
  const [authTab, setAuthTab] = useState<'email' | 'card'>('email');
  const [studentId, setStudentId] = useState(initialProfile.student_id || '202345021');
  const [department, setDepartment] = useState(initialProfile.department || '컴퓨터정보과');
  const [studentName, setStudentName] = useState(
    initialProfile.name.replace(' 학우', '') || '김인하'
  );
  const [codeSent, setCodeSent] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [codeInput, setCodeInput] = useState(TEST_CODE);
  const [cardFileName, setCardFileName] = useState<string | null>(null);
  const [cardVerified, setCardVerified] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!codeSent || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [codeSent, secondsLeft]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSendCode = () => {
    if (!studentId.trim() || studentId.trim().length < 5) {
      setNotice('올바른 인하공전 학번(포털 ID)을 입력해주세요.');
      return;
    }
    setCodeSent(true);
    setSecondsLeft(180);
    setNotice(`${studentId.trim()}@itc.ac.kr 로 인증번호가 발송되었습니다. (테스트 번호: 482910)`);
  };

  const isEmailCodeValid = codeInput.trim() === TEST_CODE && secondsLeft > 0;
  const canProceed =
    authTab === 'email' ? isEmailCodeValid && studentId.trim().length >= 5 : cardVerified;

  const handleComplete = async () => {
    if (!canProceed) {
      setNotice(
        authTab === 'email'
          ? '테스트 인증번호(482910)를 입력 후 진행해주세요.'
          : '모바일 학생증 인증을 먼저 완료해주세요.'
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const cleanId = studentId.trim() || '202345021';
      const admissionYear = cleanId.length >= 4 ? cleanId.slice(2, 4) : '23';
      const cleanName = studentName.trim().endsWith('학우')
        ? studentName.trim()
        : `${studentName.trim() || '김인하'} 학우`;

      const nextProfile: Profile = {
        ...initialProfile,
        id: `user-${cleanId}`,
        student_id: cleanId,
        name: cleanName,
        department,
        admission_year: admissionYear,
        email: `${cleanId}@itc.ac.kr`,
        avatar_url: initialProfile.avatar_url || IMG_AVATAR,
        verified: true,
      };
      await onComplete(nextProfile);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 h-13 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onComplete(initialProfile)}
          aria-label="둘러보기"
          className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[15px] font-bold text-[#111827]">Onboarding</h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenSupabaseModal}
            aria-label="Supabase 연결 설정"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#4F46E5] hover:bg-[#EEF2FF] relative"
          >
            <Database className="w-4 h-4" />
            <span
              className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                supabaseStatus.tablesReady ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={onOpenSupabaseModal}
            aria-label="인증 도움말"
            className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center text-[#4B5563] hover:bg-gray-100"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 pt-6 pb-8 space-y-4">
        {/* Shield Emblem */}
        <div className="flex flex-col items-center text-center">
          <div className="relative w-16 h-16 rounded-2xl bg-white shadow-md border border-[#EEF2FF] flex items-center justify-center mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#E0E7FF] flex items-center justify-center text-[#4F46E5]">
              <Shield className="w-6 h-6 fill-[#4F46E5]/20" />
            </div>
            <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#10B981] text-white flex items-center justify-center shadow-sm ring-2 ring-white">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>

          <h2 className="text-[22px] leading-[1.3] font-bold text-[#111827] tracking-tight">
            인하공전 학우들만 모인
            <br />
            <span className="font-extrabold">100%</span> 안심 캠퍼스 마켓
          </h2>
          <p className="text-[13px] text-[#6B7280] mt-2 leading-relaxed">
            외부인 거래 사기 <span className="text-[#4F46E5] font-semibold">0%</span>, 택배비{' '}
            <span className="text-[#4F46E5] font-semibold">0원</span>! 수업 끝나고 학관
            <br />
            로비에서 5분 만에 거래하세요.
          </p>

          <div className="flex items-center justify-center gap-2 mt-3.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-semibold">
              <GraduationCap className="w-3.5 h-3.5" />
              인하공전 재학생 전용
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF5F2] text-[#E04F33] text-[11px] font-semibold">
              <Truck className="w-3.5 h-3.5" />
              직거래 100% 택배비 0원
            </span>
          </div>
        </div>

        {/* Auth Card */}
        <section className="bg-white rounded-[20px] border border-[#E5E7EB] p-4 shadow-xs space-y-4">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 p-1 bg-[#F3F4F6] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAuthTab('email');
                setNotice(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                authTab === 'email'
                  ? 'bg-white text-[#4F46E5] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              인하공전 웹메일 인증
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('card');
                setNotice(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                authTab === 'card'
                  ? 'bg-white text-[#4F46E5] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              모바일 학생증 인증
            </button>
          </div>

          {authTab === 'email' ? (
            <div className="space-y-3.5">
              {/* Student ID + @itc.ac.kr */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#374151]">학교 웹메일 계정</label>
                  <span className="text-[11px] text-[#6B7280]">포털 ID 로그인 연동</span>
                </div>
                <div className="flex items-center bg-[#F3F4F6] rounded-xl px-3 h-11 border border-transparent focus-within:border-[#4F46E5] focus-within:bg-white transition-colors">
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value.replace(/\s/g, ''))}
                    placeholder="학번 입력 (예: 202345021)"
                    className="flex-1 bg-transparent text-sm font-medium text-[#111827] focus:outline-none tabular-nums"
                  />
                  <span className="px-2.5 py-1 rounded-lg bg-[#E0E7FF] text-[#4F46E5] text-xs font-semibold">
                    @itc.ac.kr
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 gap-2">
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    aria-label="학과 선택"
                    className="flex-1 h-9 px-2.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs font-medium text-[#374151] focus:outline-none focus:border-[#4F46E5]"
                  >
                    {INHA_DEPARTMENTS.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSendCode}
                    className="h-9 px-3.5 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4F46E5] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    인증번호 발송
                  </button>
                </div>
              </div>

              {/* Verification Code Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#374151]">인증번호 입력</label>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4F46E5]">
                    <Clock className="w-3 h-3" />
                    유효시간 3분
                  </span>
                </div>
                <div className="flex items-center bg-[#F3F4F6] rounded-xl px-3 h-11 border border-transparent focus-within:border-[#4F46E5] focus-within:bg-white transition-colors">
                  <input
                    type="text"
                    maxLength={6}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="인증번호 6자리 (482910)"
                    className="flex-1 bg-transparent text-sm font-bold tracking-wider text-[#111827] focus:outline-none tabular-nums"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold text-[#FF5A36] tabular-nums">
                      {formatTimer(secondsLeft)}
                    </span>
                    <button
                      type="button"
                      onClick={handleSendCode}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E7EB] text-[11px] font-semibold text-[#374151] hover:bg-gray-50"
                    >
                      재전송
                    </button>
                  </div>
                </div>

                {isEmailCodeValid ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#10B981]">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    인증번호가 일치합니다. 아래 버튼을 눌러 완료하세요.
                  </p>
                ) : (
                  <p className="mt-2 text-[11px] text-[#6B7280]">
                    테스트 인증번호 <strong className="text-[#4F46E5]">482910</strong>을 입력해 즉시
                    인증할 수 있습니다.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                    이름
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="김인하"
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                    학번
                  </label>
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="202245021"
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-medium text-[#111827] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                  소속 학과
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F3F4F6] text-xs font-medium text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                >
                  {INHA_DEPARTMENTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} ({d.division})
                    </option>
                  ))}
                </select>
              </div>

              <label className="block border-2 border-dashed border-[#C7D2FE] bg-[#EEF2FF]/50 rounded-2xl p-4 text-center cursor-pointer hover:bg-[#EEF2FF] transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setCardFileName(file.name);
                      setCardVerified(true);
                    }
                  }}
                />
                <Upload className="w-6 h-6 text-[#4F46E5] mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-[#4F46E5]">
                  {cardVerified
                    ? `모바일 학생증 인식 완료 (${cardFileName})`
                    : '인하공전 모바일 학생증 캡처 업로드'}
                </p>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  또는{' '}
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.preventDefault();
                      setCardFileName('inhatc_mobile_id_qr.png');
                      setCardVerified(true);
                    }}
                    className="text-[#4F46E5] font-semibold underline"
                  >
                    헤이영 캠퍼스 학생증 바로 연동
                  </button>
                </p>
              </label>
            </div>
          )}

          {notice && (
            <div className="rounded-xl bg-[#EEF2FF] px-3 py-2 text-[11px] font-medium text-[#4338CA]">
              {notice}
            </div>
          )}

          {/* Security Compliance Notice */}
          <div className="flex items-start gap-2.5 pt-1">
            <ShieldCheck className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed text-[#6B7280]">
              <p className="font-semibold text-[#374151]">인하공업전문대학 포털 보안 규정 준수</p>
              <p>웹메일 인증은 학적 여부 확인에만 사용되며, 개인정보는 암호화되어 안전하게 보호됩니다.</p>
            </div>
          </div>

          {/* Social Proof Inner Banner */}
          <div className="rounded-xl bg-[#EEF2FF] px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-[#374151]">
            <Shield className="w-4 h-4 text-[#4F46E5] fill-[#4F46E5] shrink-0" />
            <span>
              현재 <strong className="text-[#4F46E5] tabular-nums">4,120명</strong>의 인하공전 학우가
              인증을 완료했습니다.
            </span>
          </div>
        </section>

        {/* Live Ticker Card */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] px-4 py-3 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2 text-xs text-[#374151]">
            <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
            <span>
              방금 전 <strong className="text-[#4F46E5]">항공기계과 24학번</strong> 학우님이 인증
              완료!
            </span>
          </div>
          <span className="text-[11px] text-[#9CA3AF] shrink-0">1분 전</span>
        </div>

        {/* Submit CTA */}
        <button
          type="button"
          onClick={handleComplete}
          disabled={isSubmitting}
          className="w-full h-13 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#4F46E5]/25 transition-all disabled:opacity-60"
        >
          <span>{isSubmitting ? '인증 정보 저장 중...' : '재학생 인증 완료하고 시작하기'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {/* Footer */}
        <div className="text-center space-y-1.5 pt-1">
          <button
            type="button"
            onClick={onOpenSupabaseModal}
            className="text-[11px] text-[#6B7280] underline underline-offset-2 hover:text-[#111827]"
          >
            인증에 어려움이 있으신가요? 학생지원팀 · DB 설정 문의
          </button>
          <p className="text-[10px] text-[#9CA3AF] flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            인하공업전문대학 캠퍼스 안심 거래 프로토콜 적용
          </p>
        </div>
      </main>
    </div>
  );
}
