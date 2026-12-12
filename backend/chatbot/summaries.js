// Request summaries: summariser service first, templated bullets if it is down.
// Summaries are cached on the request, keyed by a hash of its fields.
const crypto = require('crypto');
const defaultClient = require('./summariserClient');
const { FIELDS } = require('./fields');
const { templatedBullets, missingInfo } = require('./bullets');

const NOTICE_TEMPLATE_ONLY = 'The AI summariser model is not loaded, so bullets were built from the form fields.';
const NOTICE_SERVICE_DOWN = 'The support service is unavailable, so bullets were built from the form fields.';

// Build summariser fields from a Requirement document (or a plain object with the same keys).
function fieldsFromRequirement(r) {
  const location = [r.delivery_city, r.delivery_state].filter(Boolean).join(', ');
  const count = r.reference_images_count;
  return {
    product: r.product_type || '',
    size: r.size || '',
    material: r.material || '',
    colours: r.colour || '',
    style: r.style || '',
    special_instructions: r.special_instructions || '',
    reference_images: count === undefined || count === null ? '' : String(count),
    budget: r.budget_inr !== undefined && r.budget_inr !== null ? String(r.budget_inr) : '',
    deadline: r.deadline || '',
    customer_language: r.customer_language || '',
    location,
  };
}

// Draft or form values -> summariser fields. Builds 'location' from delivery city and state.
function fieldsForSummary(fields) {
  const location = fields.location || [fields.delivery_city, fields.delivery_state].filter(Boolean).join(', ');
  return { ...fields, location };
}

function hashFields(fields) {
  const ordered = FIELDS.map(f => [f.key, (fields[f.key] || '').toString()]);
  return crypto.createHash('sha1').update(JSON.stringify(ordered)).digest('hex');
}

function templateSummary(fields, notice) {
  const title = [fields.product, fields.material].filter(Boolean).join(' · ') || 'Custom pottery request';
  return {
    title,
    bullets: templatedBullets(fields),
    missing_info: missingInfo(fields),
    language: 'en',
    source: 'node-template',
    notice,
  };
}

// Returns { title, bullets, missing_info, language, source, notice }.
async function summariseFields(rawFields, freeText = '', client = defaultClient) {
  const fields = fieldsForSummary(rawFields);
  try {
    const res = await client.summarize(fields, freeText);
    const notice = res.source && res.source.includes('template') ? NOTICE_TEMPLATE_ONLY : null;
    return { ...res, notice };
  } catch (err) {
    return templateSummary(fields, NOTICE_SERVICE_DOWN);
  }
}

// Cached per request. `repo.saveSummary(id, summary, hash)` persists the result.
async function summariseRequirement(req, repo, client = defaultClient) {
  const fields = fieldsFromRequirement(req);
  const hash = hashFields(fields);
  if (req.summary && req.summaryHash === hash) return { ...req.summary, cached: true, notice: null };
  const summary = await summariseFields(fields, '', client);
  const cacheable = summary.source && summary.source.startsWith('t5');
  if (cacheable) await repo.saveSummary(req._id, summary, hash);
  return { ...summary, cached: false };
}

module.exports = { fieldsFromRequirement, fieldsForSummary, hashFields, summariseFields, summariseRequirement, templateSummary };
