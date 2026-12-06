const mongoose = require('mongoose');

const connectDB = async () => {
  // ১. এনভায়রনমেন্ট ভেরিয়েবল চেক
  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI is missing in .env file');
    process.exit(1);
  }

  try {
    // ২. কানেকশন অপশনসহ কানেক্ট করা
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000, // ৫ সেকেন্ডের মধ্যে কানেক্ট না হলে এরর দেবে
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    // ফেইল করলে অ্যাপ বন্ধ করে দেওয়া (Render/Heroku তে ইনফিনিট লুপ এড়াতে)
    process.exit(1);
  }
};

// ৩. রানটাইম কানেকশন ইভেন্টস (রিকানেকশন হ্যান্ডেল করার জন্য)
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ MongoDB Disconnected. Trying to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('✅ MongoDB Reconnected Successfully');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB Runtime Error:', err.message);
});

// ৪. গ্রেসফুল শাটডাউন (সার্ভার অফ করলে কানেকশন ক্লোজ করা)
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('🛑 MongoDB Connection Closed (SIGINT)');
  process.exit(0);
});

module.exports = connectDB;