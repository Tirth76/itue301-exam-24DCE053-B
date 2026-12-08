require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

/**
 * Seeds at least 3 doctors (including one with isAvailable: false)
 * and a doctor login account + sample patient account for testing.
 */
const seedDatabase = async () => {
  await connectDB();

  // Clear existing doctors so seed is idempotent on re-run
  await Doctor.deleteMany({});

  const doctors = await Doctor.insertMany([
    {
      name: 'Dr. Ananya Mehta',
      specialization: 'Cardiology',
      consultationFee: 800,
      isAvailable: true,
    },
    {
      name: 'Dr. Rohan Patel',
      specialization: 'General Medicine',
      consultationFee: 500,
      isAvailable: true,
    },
    {
      name: 'Dr. Kavita Shah',
      specialization: 'Dermatology',
      consultationFee: 650,
      isAvailable: true,
    },
    {
      name: 'Dr. Vikram Desai',
      specialization: 'Orthopedics',
      consultationFee: 900,
      isAvailable: false,
    },
  ]);

  console.log(`[SEED] Inserted ${doctors.length} doctors (1 unavailable).`);

  const hashedPassword = await bcrypt.hash('Password123', 10);

  // Upsert sample doctor user account (role: 'doctor')
  await User.findOneAndUpdate(
    { email: 'doctor@medislot.com' },
    {
      name: 'Dr. Rohan Patel',
      email: 'doctor@medislot.com',
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor',
    },
    { upsert: true, new: true, runValidators: true }
  );

  // Upsert sample patient user account (role: 'patient')
  await User.findOneAndUpdate(
    { email: 'patient@medislot.com' },
    {
      name: 'Aarav Sharma',
      email: 'patient@medislot.com',
      password: hashedPassword,
      phone: '9123456789',
      role: 'patient',
    },
    { upsert: true, new: true, runValidators: true }
  );

  console.log('[SEED] Upserted demo accounts:');
  console.log('  Doctor -> email: doctor@medislot.com | password: Password123');
  console.log('  Patient -> email: patient@medislot.com | password: Password123');

  await mongoose.disconnect();
  console.log('[SEED] Done.');
};

seedDatabase().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});
