// Display-name lookup. The JWT carries only { id, email, role }, so routes that need a name
// (requests, products, chatbot) read it from the user's profile.
const UserDetail = require('../models/UserDetail');

async function displayName(credentialId) {
  const profile = await UserDetail.findOne({ credentialId }).select('fullName').lean();
  return profile ? profile.fullName : '';
}

module.exports = { displayName };
