const express = require('express');
const Event = require('../models/Event');
const Gallery = require('../models/Gallery');
const Committee = require('../models/Committee');
const Message = require('../models/Message');
const Review = require('../models/Review');
const SiteConfig = require('../models/SiteConfig');
const User = require('../models/User');

const router = express.Router();

/* ==========================================
   Helper: Safe Error Handler
   ========================================== */
const handleError = (res, error, customMessage) => {
  console.error("API Error:", error); // সার্ভার কনসোলে এরর লগ হবে
  // প্রোডাকশনে ডাটাবেস এরর ক্লায়েন্টকে দেখানো হবে না
  const clientMessage = process.env.NODE_ENV === 'production' 
    ? 'সার্ভারে সমস্যা হয়েছে, পরে আবার চেষ্টা করুন।' 
    : error.message;
  res.status(500).json({ message: customMessage, error: clientMessage });
};

/* ==========================================
   1. GET EVENTS (ইভেন্ট লিস্ট)
   ========================================== */
router.get('/events', async (req, res) => {
  try {
    const { type } = req.query; // ?type=event বা ?type=notice
    let query = {};
    if (type && ['event', 'notice'].includes(type)) {
      query.type = type;
    }
    
    // .lean() ব্যবহার করা হয়েছে পারফরম্যান্সের জন্য
    const events = await Event.find(query).sort({ event_date: 1 }).lean();
    res.status(200).json(events);
  } catch (error) {
    handleError(res, error, 'ইভেন্ট আনতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   2. GET GALLERY (গ্যালারি লিস্ট - Pagination সহ)
   ========================================== */
router.get('/gallery', async (req, res) => {
  try {
    const { category, page = 1, limit = 50 } = req.query;
    let query = {};
    
    if (category && category !== 'all') {
      query.category = category;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const gallery = await Gallery.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();
      
    res.status(200).json(gallery);
  } catch (error) {
    handleError(res, error, 'গ্যালারি আনতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   3. GET COMMITTEE (কমিটি লিস্ট)
   ========================================== */
router.get('/committee', async (req, res) => {
  try {
    const committee = await Committee.find().sort({ createdAt: 1 }).lean();
    res.status(200).json(committee);
  } catch (error) {
    handleError(res, error, 'কমিটি তথ্য আনতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   4. GET STATS (হোমপেজের ডাইনামিক নাম্বার)
   ========================================== */
router.get('/stats', async (req, res) => {
  try {
    // Promise.all দিয়ে একসাথে সব কোয়েরি চালানো হলো (দ্রুত রেসপন্সের জন্য)
    const [totalMembers, totalEvents, configs] = await Promise.all([
      User.countDocuments({ role: 'member', status: 'approved' }),
      Event.countDocuments({ type: 'event' }),
      SiteConfig.find().lean()
    ]);
    
    const configMap = {};
    configs.forEach(c => configMap[c.key] = c.value);

    res.json({
      members: `${totalMembers}+`,
      events: `${totalEvents}+`,
      yearsRunning: configMap.yearsRunning || '৫+',
      benefited: configMap.benefited || '১০০০+',
      divisions: '৩টি'
    });
  } catch (error) {
    handleError(res, error, 'স্ট্যাটস ডাটা আনতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   5. GET REVIEWS (রিভিউ লিস্ট)
   ========================================== */
router.get('/reviews', async (req, res) => {
  try {
    const reviews = await Review.find({ status: 'approved' })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
    res.json(reviews);
  } catch (error) {
    handleError(res, error, 'রিভিউ আনতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   6. POST REVIEW (নতুন রিভিউ দেওয়া)
   ========================================== */
router.post('/reviews', async (req, res) => {
  try {
    let { name, role, text } = req.body;
    
    // স্যানিটাইজেশন এবং ভ্যালিডেশন
    name = name ? name.trim() : '';
    text = text ? text.trim() : '';

    if (!name || !text) {
      return res.status(400).json({ message: 'নাম এবং রিভিউ অবশ্যই দিতে হবে।' });
    }
    if (text.length > 500) {
      return res.status(400).json({ message: 'রিভিউ ৫০০ অক্ষরের কম হতে হবে।' });
    }
    
    const newReview = new Review({ 
      name, 
      role: role ? role.trim() : 'সদস্য', 
      text, 
      status: 'pending' 
    });
    
    await newReview.save();
    res.status(201).json({ message: 'ধন্যবাদ! আপনার রিভিউটি অ্যাডমিন অনুমোদনের অপেক্ষায় আছে।' });
  } catch (error) {
    handleError(res, error, 'রিভিউ সাবমিট করতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   7. GET NOTICES (নোটিশ বোর্ড)
   ========================================== */
router.get('/notices', async (req, res) => {
  try {
    const notices = await Event.find({ type: 'notice' })
      .sort({ event_date: -1 })
      .limit(5)
      .lean();
    res.json(notices);
  } catch (error) {
    handleError(res, error, 'নোটিশ আনতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   8. POST CONTACT (কন্টাক্ট ফর্ম)
   ========================================== */
router.post('/contact', async (req, res) => {
  try {
    let { name, email, message } = req.body;

    // স্যানিটাইজেশন
    name = name ? name.trim() : '';
    email = email ? email.trim().toLowerCase() : '';
    message = message ? message.trim() : '';

    if (!name || !email || !message) {
      return res.status(400).json({ message: 'সব ঘর পূরণ করুন।' });
    }

    // ইমেইল ফরম্যাট চেক
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'সঠিক ইমেইল অ্যাড্রেস দিন।' });
    }

    if (message.length > 1000) {
      return res.status(400).json({ message: 'বার্তা ১০০০ অক্ষরের কম হতে হবে।' });
    }

    const newMessage = new Message({ name, email, message });
    await newMessage.save();

    res.status(201).json({ message: 'আপনার বার্তা সফলভাবে পাঠানো হয়েছে।' });
  } catch (error) {
    handleError(res, error, 'বার্তা পাঠাতে সমস্যা হয়েছে।');
  }
});

module.exports = router;