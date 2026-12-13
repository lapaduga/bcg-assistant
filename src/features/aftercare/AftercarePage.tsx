import { AlertTriangle, FileHeart } from 'lucide-react';
import { AFTERCARE_ITEMS } from '../../domain/medical-content/rules';
import { Card } from '../../shared/ui/Card';

export function AftercarePage() {
  return (
    <div className="page-stack narrow-page">
      <div className="page-heading"><div><p className="eyebrow">Памятка пациента</p><h1>После инстилляции</h1></div><FileHeart size={32} aria-hidden="true" /></div>
      <Card tone="warning" className="aftercare-warning"><AlertTriangle aria-hidden="true" /><p>В первые часы после процедуры моча считается потенциально биологически опасной. Соблюдайте правила гигиены.</p></Card>
      <div className="aftercare-list">
        {AFTERCARE_ITEMS.map((item, index) => (
          <Card key={item.id} className="aftercare-item">
            <span className="aftercare-item__number" aria-hidden="true">{index + 1}</span>
            <div><h2>{item.title}</h2><p>{item.text}</p></div>
          </Card>
        ))}
      </div>
      <p className="medical-footnote">Если врач дал вам другие рекомендации, следуйте назначениям врача.</p>
    </div>
  );
}
