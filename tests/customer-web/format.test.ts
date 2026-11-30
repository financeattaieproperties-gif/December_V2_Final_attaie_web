import { describe, expect, it } from 'vitest';
import { customerDateLabel, customerLocale, interfaceDigits } from '../../apps/customer/src/format';
import { translate } from '../../apps/customer/src/i18n';

describe('customer numeral and account guidance policy', () => {
  it('uses the same digit system for Dari metrics, dates and translated UI', () => {
    expect(new Intl.NumberFormat(customerLocale('fa')).format(1200)).toContain('1');
    expect(customerDateLabel('2026-11-30T12:00:00Z', 'fa')).toMatch(/[0-9]/);
    expect(customerDateLabel('2026-11-30T12:00:00Z', 'fa')).not.toMatch(/[\u06f0-\u06f9]/);
    expect(interfaceDigits('۱۲ فایل، ۵ MB')).toBe('12 فایل، 5 MB');
    expect(translate('fa')('Up to 12 JPEG, PNG or WebP images, 5 MB each.')).not.toMatch(/[\u06f0-\u06f9]/);
  });
  it('does not crash the record list when a service date is missing', () => {
    expect(customerDateLabel('', 'en')).toBe('—');
  });
  it('provides distinct translated actions and form-specific confirmations', () => {
    const t = translate('fa');
    expect(t('Save profile')).not.toBe(t('Save preferences'));
    expect(t('Profile saved.')).not.toBe(t('Preferences saved.'));
    expect(t('Saved account language')).not.toBe('Saved account language');
  });
});
