require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const connectDB = require('./config/db');

const seedAdmin = async () => {
  try {
    // ১. ডাটাবেস কানেক্ট করা
    await connectDB();

    // ২. চেক করা ডাটাবেসে আগে থেকেই কোনো অ্যাডমিন আছে কিনা
    const adminExists = await User.findOne({ role: 'admin' });

    if (adminExists) {
      console.log('⚠️ Admin already exists. No need to create again.');
      process.exit(0);
    }

    // ৩. পাসওয়ার্ড হ্যাশ করা
    const salt = await bcrypt.genSalt(10);
    // প্রোডাকশনে গেলে অবশ্যই '.env' থেকে পাসওয়ার্ড নিতে হবে
    const defaultPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const hashedPassword = await bcrypt.hash(defaultPassword, salt);

    // ৪. অ্যাডমিন ইউজার তৈরি (নতুন স্কিমা অনুযায়ী whatsapp এবং houseName যুক্ত করা হলো)
    const admin = new User({
      name: 'Super Admin',
      fatherName: 'Admin Father',
      email: 'admin@hilfulfujul.com', // নতুন ব্র্যান্ড ইমেইল
      password: hashedPassword,
      whatsapp: '01700000000', // phone এর বদলে whatsapp
      bloodGroup: 'O+',
      elaka: 'সিডিএ আ/এ',
      roadNo: 'রোড নং ১', // অপশনাল, তবে ডাটা পূর্ণতার জন্য দেওয়া ভালো
      houseName: 'Admin House', // নতুন রিকোয়ার্ড ফিল্ড
      address: 'চট্টগ্রাম, বাংলাদেশ',
      role: 'admin',
      status: 'approved', // অ্যাডমিন সরাসরি অ্যাপ্রুভড থাকবে
    });

    await admin.save();

    console.log('✅ Admin created successfully!');
    console.log('-----------------------------------');
    console.log(`📧 Email: admin@hilfulfujul.com`);
    console.log(`🔑 Password: ${defaultPassword}`);
    console.log('-----------------------------------');
    console.log('⚠️ IMPORTANT: Please change this password after logging in!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();