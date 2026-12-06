const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

/* ==========================================
   Helper: Safe Error Handler
   ========================================== */
const handleError = (res, error, customMessage) => {
  console.error("Auth Error:", error);
  const clientMessage = process.env.NODE_ENV === 'production' 
    ? 'সার্ভারে সমস্যা হয়েছে, পরে আবার চেষ্টা করুন।' 
    : error.message;
  res.status(500).json({ message: customMessage, error: clientMessage });
};

/* ==========================================
   1. REGISTER (নতুন সদস্য নিবন্ধন)
   ========================================== */
router.post('/register', async (req, res) => {
  try {
    // ডাটা স্যানিটাইজেশন (স্পেস রিমুভ করা)
    const name = req.body.name ? req.body.name.trim() : '';
    const fatherName = req.body.fatherName ? req.body.fatherName.trim() : '';
    const email = req.body.email ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;
    const whatsapp = req.body.whatsapp ? req.body.whatsapp.trim() : '';
    const bloodGroup = req.body.bloodGroup ? req.body.bloodGroup.trim() : '';
    const elaka = req.body.elaka ? req.body.elaka.trim() : '';
    const roadNo = req.body.roadNo ? req.body.roadNo.trim() : null;
    const houseName = req.body.houseName ? req.body.houseName.trim() : '';
    const address = req.body.address ? req.body.address.trim() : null;

    // ১. ভ্যালিডেশন চেক
    if (!name || !fatherName || !email || !password || !whatsapp || !bloodGroup || !elaka || !houseName) {
      return res.status(400).json({ message: 'সব প্রয়োজনীয় ঘর পূরণ করুন।' });
    }

    // ইমেইল ফরম্যাট চেক
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'সঠিক ইমেইল অ্যাড্রেস দিন।' });
    }

    // পাসওয়ার্ড দৈর্ঘ্য চেক (কমপক্ষে ৬ অক্ষর)
    if (password.length < 6) {
      return res.status(400).json({ message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    }

    // WhatsApp নম্বর চেক (কমপক্ষে ১১ ডিজিট)
    const phoneRegex = /^\d{11}$/;
    if (!phoneRegex.test(whatsapp)) {
      return res.status(400).json({ message: 'সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন।' });
    }

    // ২. ইমেইল আগে থেকে আছে কিনা চেক করা
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে।' });
    }

    // ৩. পাসওয়ার্ড হ্যাশ করা
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // ৪. নতুন ইউজার তৈরি
    const newUser = new User({
      name,
      fatherName,
      email,
      password: hashedPassword,
      whatsapp,
      bloodGroup,
      elaka,
      roadNo,
      houseName,
      address,
      role: 'member',
      status: 'pending' 
    });

    await newUser.save();
    res.status(201).json({ message: 'নিবন্ধন সফল! অ্যাডমিন অনুমোদনের অপেক্ষা করুন।' });

  } catch (error) {
    handleError(res, error, 'নিবন্ধন করতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   2. LOGIN (লগইন)
   ========================================== */
router.post('/login', async (req, res) => {
  try {
    const email = req.body.email ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ message: 'ইমেইল এবং পাসওয়ার্ড দিন।' });
    }

    // ১. ইউজার খোঁজা
    const user = await User.findOne({ email });
    
    // সিকিউরিটি: ইউজার না থাকলে এবং পাসওয়ার্ড ভুল হলে একই মেসেজ দেওয়া ভালো
    if (!user) {
      return res.status(401).json({ message: 'ভুল ইমেইল বা পাসওয়ার্ড।' });
    }

    // ২. পাসওয়ার্ড চেক
    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) {
      return res.status(401).json({ message: 'ভুল ইমেইল বা পাসওয়ার্ড।' });
    }

    // ৩. অ্যাডমিন অ্যাপ্রুভাল চেক
    if (user.status !== 'approved') {
      return res.status(403).json({ message: 'আপনার অ্যাকাউন্ট এখনো অ্যাডমিন অনুমোদন পায়নি।' });
    }

    // ৪. JWT টোকেন তৈরি
    const token = jwt.sign(
      { _id: user._id, role: user.role, name: user.name }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    // ৫. পাসওয়ার্ড এবং অপ্রয়োজনীয় ফিল্ড বাদে ডাটা পাঠানো
    const userData = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      whatsapp: user.whatsapp,
      bloodGroup: user.bloodGroup,
      elaka: user.elaka,
      houseName: user.houseName
    };
    
    res.status(200).json({ token, user: userData });

  } catch (error) {
    handleError(res, error, 'লগইন করতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   3. GET ME (লগইন করা ইউজারের প্রোফাইল)
   ========================================== */
router.get('/me', verifyToken, async (req, res) => {
  try {
    // .select('-password') দিয়ে পাসওয়ার্ড বাদ দেওয়া হচ্ছে
    const user = await User.findById(req.user._id).select('-password -__v');
    
    if (!user) {
      return res.status(404).json({ message: 'ইউজার পাওয়া যায়নি।' });
    }
    
    res.status(200).json({ user });
  } catch (error) {
    handleError(res, error, 'প্রোফাইল আনতে সমস্যা হয়েছে।');
  }
});

module.exports = router;