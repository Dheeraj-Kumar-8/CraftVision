// Validation and role-aware presentation of pottery requests.
// Contact details and reference images are private: they are only returned to the owning
// customer and to authorised artisans (see presentForArtisan).

const DEMO_CUSTOMER_EMAIL = 'customer@craftvision.in';
const DEMO_ARTISAN_EMAIL = 'artisan@craftvision.in';

const DESIGN_FIELDS = ['craft_type', 'product_type', 'colour', 'material', 'pattern', 'style', 'size'];

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const fail = (errors) => Object.assign(new Error('Please correct the highlighted fields'), { status: 400, errors });

// Returns a clean Requirement payload. Only known fields are copied, so a client cannot set
// status, artisanId, customerId and so on.
function buildRequirement(body = {}) {
  const errors = {};
  const need = (key, max, label) => {
    const v = text(body[key]);
    if (!v) errors[key] = `${label} is required`;
    else if (v.length > max) errors[key] = `${label} must be at most ${max} characters`;
    return v;
  };

  const fullName = need('fullName', 100, 'Full name');
  const line1 = need('addressLine1', 200, 'Address line 1');
  const line2 = text(body.addressLine2);
  if (line2.length > 200) errors.addressLine2 = 'Address line 2 must be at most 200 characters';
  const city = need('city', 100, 'City or town');
  const state = need('state', 100, 'State');
  const country = need('country', 60, 'Country');
  let postalCode = need('postalCode', 12, 'PIN / postal code');
  if (postalCode) {
    if (country.toLowerCase() === 'india') {
      postalCode = postalCode.replace(/\s+/g, '');
      if (!/^[1-9]\d{5}$/.test(postalCode)) errors.postalCode = 'Enter a 6-digit PIN code';
    } else if (!/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(postalCode)) {
      errors.postalCode = 'Enter a valid postal code';
    }
  }

  const countryCode = text(body.countryCode) || '+91';
  const national = text(body.phone).replace(/[\s()-]/g, '');
  const phone = `${countryCode}${national}`;
  if (!national) errors.phone = 'Contact number is required';
  else if (!/^\+[1-9]\d{0,3}$/.test(countryCode) || !/^\d+$/.test(national)) errors.phone = 'Use digits only';
  else if (countryCode === '+91' && !/^[6-9]\d{9}$/.test(national)) errors.phone = 'Enter a 10-digit Indian mobile number';
  else if (!/^\+[1-9]\d{6,14}$/.test(phone)) errors.phone = 'Enter a valid phone number';

  const data = {};
  for (const key of DESIGN_FIELDS) {
    const v = text(body[key]);
    if (v.length > 100) errors[key] = 'Too long';
    data[key] = v;
  }
  if (body.budget_inr !== undefined && body.budget_inr !== '') {
    const budget = Number(body.budget_inr);
    if (!Number.isFinite(budget) || budget < 0) errors.budget_inr = 'Enter a valid budget';
    else data.budget_inr = budget;
  }
  data.notes = text(body.notes);
  if (data.notes.length > 2000) errors.notes = 'Notes must be at most 2000 characters';

  if (Object.keys(errors).length) throw fail(errors);
  data.contact = { fullName, countryCode, phone, address: { line1, line2, city, state, postalCode, country } };
  return data;
}

const imageList = (doc) => (doc.referenceImages || []).map((i) => ({ id: String(i._id), mimeType: i.mimeType }));
const hasPrivateData = (doc) => Boolean(doc.contact?.phone || doc.referenceImages?.length);

function presentForCustomer(doc) {
  const out = doc.toObject();
  delete out.artisanId;
  out.referenceImages = imageList(doc);
  return out;
}

// viewer: { id, isDemo, demoCustomerId }
// Why an artisan may NOT see a request's private data: 'demo' (public demo login and a real
// customer's request) or 'assigned' (another artisan has accepted it). null = allowed.
function artisanRestriction(doc, viewer) {
  if (viewer.isDemo && hasPrivateData(doc) && String(doc.customerId) !== viewer.demoCustomerId) return 'demo';
  if (doc.artisanId && String(doc.artisanId) !== viewer.id) return 'assigned';
  return null;
}

function presentForArtisan(doc, viewer) {
  const out = doc.toObject();
  delete out.contact;
  delete out.artisanId;
  const restricted = artisanRestriction(doc, viewer);
  out.restricted = restricted;
  out.assignedToMe = String(doc.artisanId || '') === viewer.id;
  if (restricted) {
    delete out.notes;
    out.referenceImages = [];
    return out;
  }
  out.referenceImages = imageList(doc);
  if (doc.contact?.fullName) out.customerName = doc.contact.fullName;
  // Phone and address only after this artisan has accepted the request.
  if (out.assignedToMe && doc.contact?.phone) out.contact = doc.toObject().contact;
  else out.contactLocked = Boolean(doc.contact?.phone);
  return out;
}

async function artisanViewer(userId) {
  const LoginCredential = require('../models/LoginCredential');
  const [me, demoCustomer] = await Promise.all([
    LoginCredential.findById(userId).select('email'),
    LoginCredential.findOne({ email: DEMO_CUSTOMER_EMAIL }).select('_id'),
  ]);
  return { id: String(userId), isDemo: me?.email === DEMO_ARTISAN_EMAIL, demoCustomerId: String(demoCustomer?._id || '') };
}

module.exports = {
  buildRequirement, presentForCustomer, presentForArtisan, artisanRestriction, artisanViewer, hasPrivateData,
};
