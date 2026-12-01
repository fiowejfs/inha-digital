import { Home, LayoutGrid, MessageSquare, Plus, User } from 'lucide-react';
import type { ScreenName } from '../types/market';

interface BottomNavProps {
  activeScreen: ScreenName;
  unreadCount: number;
  onNavigate: (screen: ScreenName) => void;
}

export function BottomNav({ activeScreen, unreadCount, onNavigate }: BottomNavProps) {
  const isHome = activeScreen === 'home' || activeScreen === 'detail';
  const isCategory = activeScreen === 'categories';
  const isChat = activeScreen === 'chatList' || activeScreen === 'chatRoom';
  const isProfile = activeScreen === 'profile';

  return (
    <nav
      aria-label="하단 주 메뉴"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] px-2 pt-1.5 pb-2"
    >
      <div className="grid grid-cols-5 items-end">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center min-h-[46px] gap-0.5 transition-colors ${
            isHome ? 'text-[#4F46E5]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <Home className="w-[21px] h-[21px]" strokeWidth={isHome ? 2.4 : 1.9} />
          <span className="text-[11px] font-semibold whitespace-nowrap">홈</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('categories')}
          className={`flex flex-col items-center justify-center min-h-[46px] gap-0.5 transition-colors ${
            isCategory ? 'text-[#4F46E5]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <LayoutGrid className="w-[21px] h-[21px]" strokeWidth={isCategory ? 2.4 : 1.9} />
          <span className="text-[11px] font-medium whitespace-nowrap">카테고리</span>
        </button>

        <div className="flex flex-col items-center justify-end -mt-4">
          <button
            type="button"
            onClick={() => onNavigate('write')}
            aria-label="물품 등록하기"
            className="w-12 h-8 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white flex items-center justify-center shadow-md shadow-[#4F46E5]/30 active:scale-95 transition-all"
          >
            <Plus className="w-5 h-5" strokeWidth={2.5} />
          </button>
          <span className="text-[11px] font-medium text-[#6B7280] mt-1 whitespace-nowrap">
            등록
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('chatList')}
          className={`relative flex flex-col items-center justify-center min-h-[46px] gap-0.5 transition-colors ${
            isChat ? 'text-[#4F46E5]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <div className="relative">
            <MessageSquare className="w-[21px] h-[21px]" strokeWidth={isChat ? 2.4 : 1.9} />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FF5A36] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium whitespace-nowrap">채팅</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className={`flex flex-col items-center justify-center min-h-[46px] gap-0.5 transition-colors ${
            isProfile ? 'text-[#4F46E5]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <User className="w-[21px] h-[21px]" strokeWidth={isProfile ? 2.4 : 1.9} />
          <span className="text-[11px] font-medium whitespace-nowrap">마이</span>
        </button>
      </div>
    </nav>
  );
}
