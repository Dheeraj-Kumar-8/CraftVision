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
app.use('/api/requests', require('./routes/requestImages'));

async function seedDemoAccounts() {
  const User = require('./models/User');
  const demos = [
    { name: 'Demo Customer', email: 'customer@craftvision.in', password: 'password123', role: 'customer' },
    { name: 'Demo Artisan', email: 'artisan@craftvision.in', password: 'password123', role: 'artisan' }
  ];
  for (const demo of demos) {
    const exists = await User.findOne({ email: demo.email });
    if (!exists) {
      const hashed = await bcrypt.hash(demo.password, 10);
      await User.create({ ...demo, password: hashed });
      console.log(`Seeded: ${demo.email}`);
    }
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
