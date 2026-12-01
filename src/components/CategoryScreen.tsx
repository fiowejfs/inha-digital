import { BookOpen, ChevronLeft, ChevronRight, Gift, GraduationCap, Laptop, Shirt, Sofa } from 'lucide-react';
import { INHA_DEPARTMENTS } from '../data/seedData';
import type { Product, ProductCategory } from '../types/market';

interface CategoryScreenProps {
  products: Product[];
  onBack: () => void;
  onChooseCategory: (cat: ProductCategory) => void;
  onChooseDepartment: (dept: string) => void;
}

const CATEGORY_CARDS: {
  id: ProductCategory;
  title: string;
  desc: string;
  icon: typeof BookOpen;
  tint: string;
}[] = [
  {
    id: '전공서적',
    title: '전공서적 · 족보',
    desc: '강의 교재, 필기 요약본, 토익/자격증',
    icon: BookOpen,
    tint: 'bg-[#EEF2FF] text-[#4F46E5]',
  },
  {
    id: '실습 기자재/노트북',
    title: '실습 기자재 / 노트북',
    desc: '공학용 계산기, 제도키트, 태블릿',
    icon: Laptop,
    tint: 'bg-[#ECFDF5] text-[#10B981]',
  },
  {
    id: '학과 잠바/굿즈',
    title: '학과 잠바 / 유니폼',
    desc: '공식 과잠, 항공운항 정복, 명찰',
    icon: Shirt,
    tint: 'bg-[#FFF5F2] text-[#FF5A36]',
  },
  {
    id: '자취용품',
    title: '자취 · 기숙사 용품',
    desc: '인하대 후문 자취방 가전, 수납함',
    icon: Sofa,
    tint: 'bg-[#FEF3C7] text-[#D97706]',
  },
  {
    id: '무료나눔',
    title: '선배들의 무료나눔',
    desc: '졸업생 기증템, 필기구, 남은 프린트',
    icon: Gift,
    tint: 'bg-[#F3E8FF] text-[#7C3AED]',
  },
];

export function CategoryScreen({
  products,
  onBack,
  onChooseCategory,
  onChooseDepartment,
}: CategoryScreenProps) {
  const countByCategory = (cat: ProductCategory) =>
    cat === '전체' ? products.length : products.filter((p) => p.category === cat).length;

  return (
    <div className="pb-24">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 h-13 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로 가기"
          className="w-9 h-9 -ml-2 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[15px] font-bold text-[#111827]">카테고리 · 학과별 탐색</h1>
        <div className="w-7" />
      </header>

      <div className="px-4 pt-4 space-y-5">
        <section>
          <h2 className="text-sm font-bold text-[#111827] mb-2.5">품목 카테고리</h2>
          <div className="space-y-2.5">
            {CATEGORY_CARDS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChooseCategory(item.id)}
                  className="w-full bg-white rounded-2xl border border-[#E5E7EB] p-3.5 flex items-center gap-3.5 text-left hover:border-[#C7D2FE] active:scale-[0.99] transition-all"
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.tint}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#111827]">{item.title}</span>
                      <span className="text-xs font-semibold text-[#4F46E5] tabular-nums">
                        {countByCategory(item.id)}개
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5 truncate">{item.desc}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-bold text-[#111827] mb-2.5 flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-[#4F46E5]" />
            인하공전 학과별 바로가기
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {INHA_DEPARTMENTS.map((dept) => {
              const cnt = products.filter(
                (p) => p.target_department === dept.name || p.seller_dept === dept.name
              ).length;
              return (
                <button
                  key={dept.name}
                  type="button"
                  onClick={() => onChooseDepartment(dept.name)}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-3 text-left hover:border-[#4F46E5] transition-colors"
                >
                  <p className="text-[10px] font-semibold text-[#4F46E5]">{dept.division}</p>
                  <p className="text-xs font-bold text-[#111827] mt-0.5">{dept.name}</p>
                  <p className="text-[11px] text-[#6B7280] mt-1 tabular-nums">등록 물품 {cnt}건</p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
