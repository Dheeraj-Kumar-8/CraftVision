// One-off clean-up for user_details: removes empty values and the old placeholder defaults, so only
// values a user actually provided are stored. Dry run unless --apply is given. With --apply a JSON
// backup of every profile is written first (required).
//
//   node scripts/clean-user-details.js                              preview only
//   node scripts/clean-user-details.js --apply --backup=<file.json> write changes
require('dotenv').config();
const fs = require('fs');
const mongoose = require('mongoose');

const APPLY = process.argv.includes('--apply');
const backupArg = process.argv.find(a => a.startsWith('--backup='));
const BACKUP = backupArg ? backupArg.slice('--backup='.length) : null;

// Values the old schema filled in automatically. They were never typed by the user.
const OLD_DEFAULTS = { craftSpecialty: 'Terracotta & Pottery', experienceYears: 0, language: 'en' };
const KEEP = new Set(['_id', 'credentialId', 'email', 'role', 'fullName', 'isProfileComplete', 'updatedAt']);

function planFor(doc) {
  const unset = {};
  for (const [key, value] of Object.entries(doc)) {
    if (KEEP.has(key)) continue;
    if (key === '__v' || value === '' || value === null) unset[key] = '';
    else if (key in OLD_DEFAULTS && value === OLD_DEFAULTS[key]) unset[key] = '';
  }
  return unset;
}

(async () => {
  if (APPLY && !BACKUP) {
    console.error('Refusing to apply without --backup=<file.json>');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const collection = mongoose.connection.db.collection('user_details');
  const docs = await collection.find({}).toArray();

  if (APPLY) {
    fs.writeFileSync(BACKUP, JSON.stringify(docs, null, 2));
    console.log(`Backup written: ${BACKUP} (${docs.length} profiles)`);
  }

  let changed = 0;
  for (const doc of docs) {
    const unset = planFor(doc);
    const keys = Object.keys(unset);
    if (!keys.length) continue;
    changed++;
    console.log(`${doc.email}: ${keys.join(', ')}`);
    if (APPLY) await collection.updateOne({ _id: doc._id }, { $unset: unset });
  }
  console.log(`${APPLY ? 'Updated' : 'Would update'} ${changed} of ${docs.length} profiles`);
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error('ERR', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
