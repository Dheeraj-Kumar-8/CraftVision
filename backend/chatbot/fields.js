// Request fields in bullet order. Same keys and labels as summariser/app/fields.py.
const FIELDS = [
  { key: 'product', label: 'Product' },
  { key: 'size', label: 'Size' },
  { key: 'material', label: 'Material' },
  { key: 'colours', label: 'Colours' },
  { key: 'style', label: 'Style' },
  { key: 'special_instructions', label: 'Instructions' },
  { key: 'reference_images', label: 'Reference images' },
  { key: 'budget', label: 'Budget' },
  { key: 'deadline', label: 'Deadline' },
  { key: 'customer_language', label: 'Customer language' },
  { key: 'location', label: 'Location' },
];

const FIELD_BY_KEY = Object.fromEntries(FIELDS.map(f => [f.key, f]));

// Options offered as quick-reply chips. Values match the existing customer form.
const PRODUCT_TYPES = ['Pot', 'Vase', 'Diya', 'Planter', 'Pitcher', 'Bowl', 'Wall Plate', 'Cup Set'];
const MATERIALS = ['Clay', 'Terracotta', 'Ceramic', 'Stoneware', 'Black Clay'];
const SIZE_CHIPS = ['Small', 'Medium', 'Large', 'Extra Large'];
const STYLES = ['Traditional', 'Modern', 'Rustic', 'Minimalist', 'Decorative'];

module.exports = { FIELDS, FIELD_BY_KEY, PRODUCT_TYPES, MATERIALS, SIZE_CHIPS, STYLES };
