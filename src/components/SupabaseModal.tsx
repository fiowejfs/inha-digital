import { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Database,
  HardDrive,
  RefreshCw,
  X,
  AlertCircle,
  Check,
} from 'lucide-react';
import {
  DEFAULT_SUPABASE_ANON_KEY,
  DEFAULT_SUPABASE_URL,
  SUPABASE_SCHEMA_SQL,
  getSavedSupabaseConfig,
} from '../lib/supabaseClient';
import type { SupabaseConfig, SupabaseConnectionStatus } from '../types/market';

interface SupabaseModalProps {
  isOpen: boolean;
  status: SupabaseConnectionStatus;
  onClose: () => void;
  onConnect: (config: SupabaseConfig) => Promise<void>;
  onRefreshStatus: () => Promise<void>;
}

export function SupabaseModal({
  isOpen,
  status,
  onClose,
  onConnect,
  onRefreshStatus,
}: SupabaseModalProps) {
  const initial = getSavedSupabaseConfig();
  const [url, setUrl] = useState(initial.url || DEFAULT_SUPABASE_URL);
  const [anonKey, setAnonKey] = useState(initial.anonKey || DEFAULT_SUPABASE_ANON_KEY);
  const [isConnecting, setIsConnecting] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showSql, setShowSql] = useState(!status.tablesReady || !status.bucketReady);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsConnecting(true);
    try {
      await onConnect({ url, anonKey });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore clipboard fallback
    }
  };

  const handleResetDefault = () => {
    setUrl(DEFAULT_SUPABASE_URL);
    setAnonKey(DEFAULT_SUPABASE_ANON_KEY);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-[430px] max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-[#E5E7EB]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">Supabase 실시간 백엔드 설정</h2>
              <p className="text-[11px] text-[#6B7280]">DB 테이블 및 Storage 버킷 연결 상태</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Status Box */}
        <div
          className={`rounded-2xl p-3.5 mb-4 border ${
            status.tablesReady && status.bucketReady
              ? 'bg-[#ECFDF5] border-[#A7F3D0]'
              : 'bg-[#FFF7ED] border-[#FED7AA]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {status.tablesReady && status.bucketReady ? (
              <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#111827]">
                {status.tablesReady && status.bucketReady
                  ? '실시간 Supabase DB & Storage 연결됨'
                  : 'Supabase 프로젝트 연결 상태 점검'}
              </p>
              <p className="text-[11px] text-[#4B5563] mt-0.5 break-words">{status.message}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                    status.tablesReady
                      ? 'bg-[#D1FAE5] text-[#065F46]'
                      : 'bg-white text-[#9A3412] border border-[#FED7AA]'
                  }`}
                >
                  <Database className="w-3 h-3" />
                  테이블 7종: {status.tablesReady ? '준비됨' : 'SQL 실행 필요'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                    status.bucketReady
                      ? 'bg-[#D1FAE5] text-[#065F46]'
                      : 'bg-white text-[#9A3412] border border-[#FED7AA]'
                  }`}
                >
                  <HardDrive className="w-3 h-3" />
                  market-images: {status.bucketReady ? '준비됨' : '버킷 생성 필요'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-3 mb-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#374151]">SUPABASE_URL</label>
              <button
                type="button"
                onClick={handleResetDefault}
                className="text-[11px] font-medium text-[#4F46E5] hover:underline"
              >
                기본 프로젝트 복원
              </button>
            </div>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://nfudejviyxyumzbfrpgi.supabase.co"
              className="w-full px-3 py-2.5 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] text-xs font-mono text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              SUPABASE_ANON_KEY
            </label>
            <input
              type="text"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="sb_publishable_..."
              className="w-full px-3 py-2.5 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] text-xs font-mono text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={isConnecting}
            className="flex-1 h-11 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isConnecting ? 'animate-spin' : ''}`} />
            {isConnecting ? '연결 확인 중...' : '연결 저장 및 테스트'}
          </button>
          <button
            type="button"
            onClick={onRefreshStatus}
            className="px-3.5 h-11 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] text-xs font-semibold"
          >
            재확인
          </button>
        </div>

        {/* SQL Schema Drawer */}
        <div className="border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSql((v) => !v)}
            className="w-full px-3.5 py-2.5 bg-[#F9FAFB] flex items-center justify-between text-xs font-semibold text-[#111827]"
          >
            <span>Supabase SQL 스키마 & 버킷 초기화 스크립트</span>
            <span className="text-[#4F46E5]">{showSql ? '접기' : '펼치기'}</span>
          </button>
          {showSql && (
            <div className="p-3 bg-white border-t border-[#E5E7EB]">
              <p className="text-[11px] text-[#6B7280] mb-2 leading-relaxed">
                Supabase 대시보드의 <strong>SQL Editor</strong>에 아래 스크립트를 붙여넣고{' '}
                <strong>Run</strong>을 누르면 7개 테이블과 <code>market-images</code> 스토리지
                버킷이 즉시 생성됩니다.
              </p>
              <div className="relative">
                <pre className="max-h-44 overflow-auto p-2.5 rounded-xl bg-[#111827] text-[#E5E7EB] text-[10px] font-mono leading-relaxed">
                  {SUPABASE_SCHEMA_SQL}
                </pre>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="mt-2 w-full h-9 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4F46E5] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  {copiedSql ? (
                    <>
                      <Check className="w-4 h-4 text-[#10B981]" />
                      SQL 스크립트 복사 완료!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      전체 SQL 스크립트 복사하기
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
