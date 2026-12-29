import { describe, expect, it } from 'vitest';
import { AFTERCARE_ITEMS } from './rules';

describe('Памятка после процедуры', () => {
  it('содержит гигиену рук до и после мочеиспускания и интимную гигиену после мочеиспускания', () => {
    const titles = AFTERCARE_ITEMS.map((item) => item.title);
    expect(titles).toContain('Гигиеническая обработка рук до и после мочеиспускания');
    expect(titles).toContain('Интимная гигиена после мочеиспускания');
  });
});
