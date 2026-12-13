require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
// Multer does not create this folder; artisan uploads fail on a fresh install without it.
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/customer', require('./routes/customer'));
app.use('/api/artisan', require('./routes/artisan'));
app.use('/api/chatbot', require('./routes/chatbot'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/requests', require('./routes/requestImages'));
app.use('/api/orders', require('./routes/orders'));

async function seedDemoAccounts() {
  const LoginCredential = require('./models/LoginCredential');
  const UserDetail = require('./models/UserDetail');
  const demos = [
    { name: 'Demo Customer', email: 'customer@craftvision.in', password: 'password123', role: 'customer' },
    { name: 'Demo Artisan', email: 'artisan@craftvision.in', password: 'password123', role: 'artisan' }
  ];
  for (const demo of demos) {
    if (await LoginCredential.exists({ email: demo.email })) continue;
    const hashed = await bcrypt.hash(demo.password, 10);
    const cred = await LoginCredential.create({
      email: demo.email, password: hashed, role: demo.role, authProvider: 'local'
    });
    await UserDetail.create({
      credentialId: cred._id, email: demo.email, role: demo.role, fullName: demo.name, isProfileComplete: true
    });
    console.log(`Seeded: ${demo.email}`);
  }
}

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await seedDemoAccounts();
    app.listen(process.env.PORT, () =>
      console.log(`Server running on port ${process.env.PORT}`)
    );
  })
  .catch(err => console.error('MongoDB connection error:', err));
