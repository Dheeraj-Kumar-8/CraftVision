// Mirrors the server rules in backend/utils/requestData.js (the server is authoritative).
export const COUNTRY_CODES = [
  ['+91', 'IN'], ['+1', 'US/CA'], ['+44', 'UK'], ['+971', 'AE'], ['+966', 'SA'], ['+65', 'SG'],
  ['+61', 'AU'], ['+49', 'DE'], ['+33', 'FR'], ['+81', 'JP'], ['+880', 'BD'], ['+94', 'LK'], ['+977', 'NP'],
];

export function validateRequest(f) {
  const e = {};
  const t = (k) => String(f[k] ?? '').trim();
  if (!t('fullName')) e.fullName = 'Full name is required';
  const code = t('countryCode');
  const national = t('phone').replace(/[\s()-]/g, '');
  if (!national) e.phone = 'Contact number is required';
  else if (!/^\+[1-9]\d{0,3}$/.test(code)) e.phone = 'Enter a country code such as +91';
  else if (!/^\d+$/.test(national)) e.phone = 'Use digits only';
  else if (code === '+91' && !/^[6-9]\d{9}$/.test(national)) e.phone = 'Enter a 10-digit Indian mobile number';
  else if (!/^\+[1-9]\d{6,14}$/.test(code + national)) e.phone = 'Enter a valid phone number';
  if (!t('addressLine1')) e.addressLine1 = 'Address line 1 is required';
  if (!t('city')) e.city = 'City or town is required';
  if (!t('state')) e.state = 'State is required';
  if (!t('country')) e.country = 'Country is required';
  const pin = t('postalCode');
  if (!pin) e.postalCode = 'PIN / postal code is required';
  else if (t('country').toLowerCase() === 'india') {
    if (!/^[1-9]\d{5}$/.test(pin.replace(/\s+/g, ''))) e.postalCode = 'Enter a 6-digit PIN code';
  } else if (!/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(pin)) e.postalCode = 'Enter a valid postal code';
  if (!t('product_type')) e.product_type = 'Choose a product type';
  if (!t('material')) e.material = 'Choose a material';
  if (t('budget_inr') === '') e.budget_inr = 'Budget is required';
  else if (!(Number(t('budget_inr')) >= 0)) e.budget_inr = 'Enter a valid budget';
  return e;
}
