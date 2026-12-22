import { Activity, CalendarDays, ClipboardCheck, FileHeart, HeartPulse, Settings2 } from 'lucide-react';

export type AppTab = 'schedule' | 'symptoms' | 'quality' | 'preparation' | 'aftercare' | 'data';

const ITEMS = [
  { id: 'schedule', label: 'Сроки', icon: CalendarDays },
  { id: 'symptoms', label: 'Симптомы', icon: HeartPulse },
  { id: 'quality', label: 'Опрос', icon: Activity },
  { id: 'preparation', label: 'Подготовка', icon: ClipboardCheck },
  { id: 'aftercare', label: 'После БЦЖ', icon: FileHeart },
  { id: 'data', label: 'Данные', icon: Settings2 },
] as const;

export function BottomNavigation({ active, onChange }: { active: AppTab; onChange: (tab: AppTab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      <div className="bottom-nav__inner">
        {ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={active === id ? 'bottom-nav__item bottom-nav__item--active' : 'bottom-nav__item'}
            onClick={() => onChange(id)}
            aria-current={active === id ? 'page' : undefined}
          >
            <Icon size={23} strokeWidth={active === id ? 2.4 : 1.8} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
