import { describe, it, expect } from 'vitest';
import { needsOcr, fixOcrBullets, joinWrappedBullets, tidy } from './readFile.js';

describe('file text clean-up', () => {
  it('sends only picture pages to OCR', () => {
    expect(needsOcr([])).toBe(true);
    expect(needsOcr(['  ', 'Page 1'])).toBe(true);
    expect(needsOcr(['Asha Verma, Frontend Developer, React and TypeScript'])).toBe(false);
  });
  it('repairs bullets misread by OCR', () => {
    expect(fixOcrBullets('e Built dashboards')).toBe('• Built dashboards');
    expect(fixOcrBullets('« Wrote tests')).toBe('• Wrote tests');
    expect(fixOcrBullets('o Led a team')).toBe('• Led a team');
    expect(fixOcrBullets('education and training')).toBe('education and training');
  });
  it('joins wrapped bullets and collapses blank lines', () => {
    expect(joinWrappedBullets(['• Built a model', 'for churn', 'SKILLS'])).toEqual(['• Built a model for churn', 'SKILLS']);
    expect(tidy('a b\r\n\n\n\nc  ')).toBe('a b\n\nc');
  });
});
