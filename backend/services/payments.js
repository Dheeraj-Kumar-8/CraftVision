// Payment placeholder. Razorpay is not connected yet, so every order is saved as payment pending.
//
// When Razorpay is added:
//   1. Create the Razorpay order here (amount = order.total * 100, in paise) and return its id.
//   2. The browser opens Razorpay checkout with that id.
//   3. Mark payment 'paid' only after the server verifies Razorpay's signature.

function startPayment() {
  return { provider: 'razorpay', status: 'pending', ref: '' };
}

module.exports = { startPayment };
