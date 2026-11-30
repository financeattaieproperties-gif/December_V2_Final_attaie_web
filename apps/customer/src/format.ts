// Customer UI uses Western digits in both languages, including dates and translated help.
// User-entered names, descriptions, phone numbers and identifiers are never rewritten.
export const customerLocale = (language: string) => language.startsWith('fa') ? 'fa-AF-u-nu-latn' : 'en-u-nu-latn';

export const interfaceDigits = (text: string) => text.replace(/[\u06f0-\u06f9]/g, digit => String(digit.charCodeAt(0) - 0x06f0));

export function customerDateLabel(date: string, language: string) {
  const value = new Date(date);
  return Number.isNaN(value.getTime()) ? '—' : new Intl.DateTimeFormat(customerLocale(language), { dateStyle: 'medium' }).format(value);
}
