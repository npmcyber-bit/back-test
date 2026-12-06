require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

// Routes Import
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const app = express();

// ==========================================
// 🛡️ MIDDLEWARE & SECURITY
// ==========================================

// ১. Security Headers (XSS, Clickjacking আটকাতে)
app.use(helmet());

// ২. CORS Configuration (ফ্রন্টএন্ড এবং ব্যাকএন্ডের জন্য)
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:3000'
];

app.use(cors({
  origin: function (origin, callback) {
    // Postman বা ডিরেক্ট রিকোয়েস্টের জন্য (origin থাকবে না)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('CORS Policy: This origin is not allowed.'));
    }
  },
  credentials: true
}));

// ৩. Body Parser (JSON এবং URL-encoded)
app.use(express.json({ limit: '10mb' })); // ইমেজ বেস৬৪ পাঠানোর জন্য লিমিট বাড়ানো হলো
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ৪. Global Rate Limiting (Spam and Brute-force protection)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // ১৫ মিনিট
  max: 100, // প্রতি ১৫ মিনিটে সর্বোচ্চ ১০০টি রিকোয়েস্ট
  message: { message: 'অনেক বেশি রিকোয়েস্ট পাঠানো হয়েছে। অনুগ্রহ করে ১৫ মিনিট পর আবার চেষ্টা করুন।' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// বিশেষভাবে লগইন রাউটের জন্য কড়া লিমিট (Brute-force আটকাতে)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // ১৫ মিনিট
  max: 10, // সর্বোচ্চ ১০ বার লগইন ট্রাই
  message: { message: 'অনেকবার ভুল লগইন চেষ্টা করা হয়েছে। অনুগ্রহ করে ১৫ মিনিট পর আবার চেষ্টা করুন।' }
});
app.use('/api/auth/login', loginLimiter);

// ==========================================
// 🛣️ API ROUTES
// ==========================================
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes); 

// Health Check Route (সার্ভার ঠিক আছে কিনা চেক করার জন্য)
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    message: 'Backend is running smoothly',
    timestamp: new Date().toISOString()
  });
});

// ==========================================
// ❌ 404 & GLOBAL ERROR HANDLERS
// ==========================================

// 404 Handler (কোনো রাউট ম্যাচ না করলে)
app.use((req, res) => {
  res.status(404).json({ message: 'API Route Not Found' });
});

// Global Error Handler (সব এরর এখানে হ্যান্ডেল হবে)
app.use((err, req, res, next) => {
  console.error('GLOBAL SERVER ERROR:', err.stack);

  // প্রোডাকশনে গেলে ক্লায়েন্টকে বিস্তারিত এরর দেখানো হবে না (Security)
  const isProduction = process.env.NODE_ENV === 'production';
  
  res.status(err.status || 500).json({
    message: err.message || 'সার্ভারে সমস্যা হয়েছে!',
    ...(isProduction ? {} : { stack: err.stack }) // ডেভেলপমেন্টে স্ট্যাক দেখাবে
  });
});

// ==========================================
// 🚀 SERVER STARTUP & GRACEFUL SHUTDOWN
// ==========================================

const PORT = process.env.PORT || 5000;

// ডাটাবেস কানেক্ট হওয়ার পরেই সার্ভার চালু হবে
const startServer = async () => {
  try {
    await connectDB(); // ডাটাবেস কানেক্ট হওয়া পর্যন্ত অপেক্ষা করবে
    
    const server = app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    });

    // Graceful Shutdown (সার্ভার বন্ধ করার সময় কানেকশন ক্লোজ করা)
    const gracefulShutdown = () => {
      console.log('🛑 Received shutdown signal. Closing server...');
      server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGINT', gracefulShutdown);
    process.on('SIGTERM', gracefulShutdown);

  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

// Unhandled Rejection এবং Uncaught Exception হ্যান্ডল করা
process.on('unhandledRejection', (err) => {
  console.error('❌ UNHANDLED REJECTION:', err.message);
  // সার্ভার বন্ধ করার আগে লগ সেভ করার সুযোগ রাখা
});

process.on('uncaughtException', (err) => {
  console.error('❌ UNCAUGHT EXCEPTION:', err.message);
  process.exit(1); // এক্ষেত্রে সার্ভার রিস্টার্ট হওয়া ভালো
});

// সার্ভার স্টার্ট করা
startServer();