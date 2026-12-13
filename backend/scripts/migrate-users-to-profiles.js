// One-time copy of the old `users` collection into `login_credentials` and `user_details`.
// Each account keeps its original _id, so existing requests, products and sign-in tokens still match.
// The `users` collection is left untouched, and the script is safe to re-run.
//
//   node scripts/migrate-users-to-profiles.js
require('dotenv').config();
const mongoose = require('mongoose');
const LoginCredential = require('../models/LoginCredential');
const UserDetail = require('../models/UserDetail');

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Connected to ${mongoose.connection.name}`);

  const legacy = mongoose.connection.db.collection('users');
  const stats = { copied: 0, already: 0, conflicts: 0 };

  for await (const u of legacy.find({})) {
    const email = String(u.email).trim().toLowerCase();

    // Same email already used by a different _id: do not overwrite. Report it instead.
    const emailTaken = await LoginCredential.findOne({ email, _id: { $ne: u._id } }).lean();
    if (emailTaken) {
      console.warn(`CONFLICT: ${email} already exists under a different id; skipped`);
      stats.conflicts++;
      continue;
    }

    const hasCred = await LoginCredential.exists({ _id: u._id });
    const hasProfile = await UserDetail.exists({ credentialId: u._id });
    if (hasCred && hasProfile) { stats.already++; continue; }

    if (!hasCred) {
      await LoginCredential.collection.insertOne({
        _id: u._id,
        email,
        password: u.password || null,
        role: u.role,
        authProvider: u.password ? 'local' : 'google',
        googleId: u.googleId || null,
        createdAt: u.createdAt || new Date()
      });
    }
    if (!hasProfile) {
      await UserDetail.collection.insertOne({
        credentialId: u._id,
        email,
        role: u.role,
        fullName: u.name || email,
        phone: '', city: '', state: '', address: '', bio: '',
        profilePhoto: u.picture || '',
        googlePhoto: u.picture || '',
        workshopName: '',
        craftSpecialty: 'Terracotta & Pottery',
        experienceYears: 0,
        preferredPotteryStyle: '',
        language: u.language || 'en',
        isProfileComplete: false,
        updatedAt: new Date()
      });
    }
    console.log(`Copied: ${email} (${u.role})`);
    stats.copied++;
  }

  console.log(`Done. copied=${stats.copied} already=${stats.already} conflicts=${stats.conflicts}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Migration failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
