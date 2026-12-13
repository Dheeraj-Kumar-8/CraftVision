// Small display helpers shared by the customer and artisan order views.

export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const dateText = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Last six characters of the Mongo id, as a short human-readable order number.
export const orderNumber = (order) => `#${String(order._id).slice(-6).toUpperCase()}`;

// Uploaded product photos are served by the backend (same host the Explore gallery uses).
export const imageSrc = (path) => (path ? `http://localhost:5000${path}` : null);

export const addressText = (d) =>
  [d.addressLine1, d.addressLine2, d.city, d.state, d.postalCode].filter(Boolean).join(', ');
