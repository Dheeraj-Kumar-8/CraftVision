// Seeds demo data for the chatbot: 2 customers, 2 artisans, 5 requests
// (3 English, 1 Hindi, 1 Telugu; the Telugu one is missing size and deadline).
//
//   SEED_MONGO_URI=mongodb://127.0.0.1:27017/craftvision_demo node scripts/seed-chatbot-demo.js
//
// Safety: it refuses to run against the database in MONGO_URI (your live database), and it
// only deletes requests belonging to the demo customers below. Demo password: SEED_PASSWORD
// or a generated value printed once.
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const LoginCredential = require('../models/LoginCredential');
const UserDetail = require('../models/UserDetail');
const Requirement = require('../models/Requirement');
const { nextSeq } = require('../services/requirements');

const DEMO_DOMAIN = 'demo.craftvision.test';
const SEED_URI = process.env.SEED_MONGO_URI || 'mongodb://127.0.0.1:27017/craftvision_demo';

const DEMO_USERS = [
  { key: 'priya', name: 'Priya Sharma', email: `priya@${DEMO_DOMAIN}`, role: 'customer', language: 'hi' },
  { key: 'arjun', name: 'Arjun Reddy', email: `arjun@${DEMO_DOMAIN}`, role: 'customer', language: 'te' },
  { key: 'meera', name: 'Meera Nair', email: `meera@${DEMO_DOMAIN}`, role: 'artisan', language: 'en' },
  { key: 'suresh', name: 'Suresh Kumar', email: `suresh@${DEMO_DOMAIN}`, role: 'artisan', language: 'en' },
];

// The request fields are stored in English (the chat translates on input), with the customer's language on the record.
const DEMO_REQUESTS = [
  { owner: 'priya', product_type: 'Planter', size: '18 inch tall', material: 'Terracotta', colour: 'Burnt orange',
    style: 'Rustic', special_instructions: 'Carved floral border', reference_images_count: 2, budget_inr: 1500,
    deadline: '12 March 2027', delivery_city: 'Jaipur', delivery_state: 'Rajasthan', customer_language: 'en' },
  { owner: 'priya', product_type: 'Vase', size: '30 cm tall', material: 'Ceramic', colour: 'Cobalt blue',
    style: 'Traditional, floral', special_instructions: '', reference_images_count: 0, budget_inr: 2500,
    deadline: '1 February 2027', delivery_city: 'Pune', delivery_state: 'Maharashtra', customer_language: 'en' },
  { owner: 'priya', product_type: 'Diya', size: '10 cm', material: 'Black Clay', colour: 'Matte black',
    style: 'Traditional', special_instructions: 'Gift for my mother', reference_images_count: 0, budget_inr: 400,
    deadline: '15 January 2027', delivery_city: 'Chennai', delivery_state: 'Tamil Nadu', customer_language: 'en' },
  // Hindi customer: fields are stored in English; the original Hindi note is kept in the chat.
  { owner: 'priya', product_type: 'Wall Plate', size: '25 cm', material: 'Ceramic', colour: 'Blue and white',
    style: 'Mandala motifs', special_instructions: 'Please keep the blue glaze soft', reference_images_count: 1,
    budget_inr: 1800, deadline: '20 February 2027', delivery_city: 'Lucknow', delivery_state: 'Uttar Pradesh',
    customer_language: 'hi' },
  // Telugu customer: size and deadline are deliberately missing.
  { owner: 'arjun', product_type: 'Pot', size: '', material: 'Clay', colour: 'Maroon', style: 'Modern',
    special_instructions: '', reference_images_count: 0, budget_inr: 800, deadline: '',
    delivery_city: 'Hyderabad', delivery_state: 'Telangana', customer_language: 'te' },
];

async function main() {
  const live = process.env.MONGO_URI;
  if (live && SEED_URI === live) {
    console.error('Refusing to seed: SEED_MONGO_URI is the same as MONGO_URI (the live database).');
    process.exit(1);
  }
  const password = process.env.SEED_PASSWORD || crypto.randomBytes(9).toString('base64url');
  const hashed = await bcrypt.hash(password, 10);

  await mongoose.connect(SEED_URI);
  console.log(`Connected to ${mongoose.connection.name} (seed target)`);

  const users = {};
  for (const u of DEMO_USERS) {
    const cred = await LoginCredential.findOneAndUpdate(
      { email: u.email },
      { $set: { role: u.role, password: hashed, authProvider: 'local' } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await UserDetail.findOneAndUpdate(
      { credentialId: cred._id },
      { $set: { email: u.email, role: u.role, fullName: u.name, language: u.language, isProfileComplete: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    users[u.key] = { _id: cred._id, name: u.name };
  }

  const customerIds = [users.priya._id, users.arjun._id];
  const removed = await Requirement.deleteMany({ customerId: { $in: customerIds } });
  console.log(`Removed ${removed.deletedCount} earlier demo requests`);

  for (const r of DEMO_REQUESTS) {
    const { owner, ...fields } = r;
    const doc = await Requirement.create({
      ...fields,
      craft_type: 'Pottery',
      customerId: users[owner]._id,
      customerName: users[owner].name,
      status: 'Pending',
      seq: await nextSeq(),
    });
    console.log(`Created request #${doc.seq}: ${doc.product_type} (${doc.customer_language})`);
  }

  console.log('\nDemo accounts (sign in on the login page):');
  for (const u of DEMO_USERS) console.log(`  ${u.role.padEnd(8)} ${u.email}`);
  if (!process.env.SEED_PASSWORD) console.log(`Password (generated for this run): ${password}`);
  await mongoose.disconnect();
}

main().catch(async err => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
