import { useState } from 'react';
import { Check, ClipboardCheck, RotateCcw } from 'lucide-react';
import { PREPARATION_ITEMS } from '../../domain/medical-content/rules';
import { getNextBcgEvent } from '../../domain/schedule/bcg';
import { formatDate, todayIso } from '../../domain/schedule/dates';
import type { BcgEvent } from '../../domain/schedule/types';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';

export function PreparationPage({ events }: { events: BcgEvent[] }) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const next = getNextBcgEvent(events, todayIso());
  const toggle = (id: string) => {
    setChecked((current) => {
      const nextSet = new Set(current);
      if (nextSet.has(id)) nextSet.delete(id); else nextSet.add(id);
      return nextSet;
    });
  };

  return (
    <div className="page-stack narrow-page">
      <div className="page-heading"><div><p className="eyebrow">Памятка пациента</p><h1>Подготовка к БЦЖ</h1></div><ClipboardCheck size={32} aria-hidden="true" /></div>
      {next && <Card tone="green" className="preparation-date"><span>Ближайшая процедура</span><strong>{formatDate(next.plannedDate)}</strong></Card>}
      <p className="page-lead">Отмечайте пункты при подготовке. Если врач дал другие указания, следуйте им.</p>
      <Card className="checklist-card">
        <div className="preparation-checklist">
          {PREPARATION_ITEMS.map((item, index) => (
            <label className={`checklist-item ${checked.has(item.id) ? 'checklist-item--checked' : ''}`} key={item.id} htmlFor={item.id}>
              <input id={item.id} type="checkbox" checked={checked.has(item.id)} onChange={() => toggle(item.id)} />
              <span className="checklist-item__box" aria-hidden="true">{checked.has(item.id) ? <Check size={20} /> : index + 1}</span>
              <span><strong>{item.title}</strong><small>{item.text}</small></span>
            </label>
          ))}
        </div>
      </Card>
      {checked.size > 0 && <Button variant="secondary" icon={<RotateCcw size={20} />} onClick={() => setChecked(new Set())}>Сбросить отметки</Button>}
      <p className="medical-footnote">Чек-лист предназначен для текущей подготовки и очищается при обновлении страницы.</p>
    </div>
  );
}
