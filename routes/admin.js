const express = require('express');
const axios = require('axios');
const User = require('../models/User');
const Event = require('../models/Event');
const Gallery = require('../models/Gallery');
const Committee = require('../models/Committee');
const Message = require('../models/Message');
const Review = require('../models/Review');
const SiteConfig = require('../models/SiteConfig');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { cloudinary, upload, uploadToCloudinary } = require('../config/cloudinary');

const router = express.Router();

// এই ফাইলের সব রাউটে অ্যাডমিন লগইন বাধ্যতামূলক
router.use(verifyToken, isAdmin);

/* ==========================================
   Helper: Safe Error Handler
   ========================================== */
const handleError = (res, error, customMessage) => {
  console.error("Admin API Error:", error);
  const clientMessage = process.env.NODE_ENV === 'production' 
    ? 'সার্ভারে সমস্যা হয়েছে, পরে আবার চেষ্টা করুন।' 
    : error.message;
  res.status(500).json({ message: customMessage, error: clientMessage });
};

/* ==========================================
   1. MEMBER MANAGEMENT (সদস্য ব্যবস্থাপনা)
   ========================================== */
router.get('/members', async (req, res) => {
  try {
    const members = await User.find({ role: 'member' })
      .select('-password -__v')
      .sort({ createdAt: -1 })
      .lean(); // পারফরম্যান্সের জন্য
    res.json(members);
  } catch (error) {
    handleError(res, error, 'মেম্বার লিস্ট আনতে সমস্যা হয়েছে।');
  }
});

router.patch('/members/:id/approve', async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id, 
      { status: 'approved' }, 
      { new: true }
    ).select('-password -__v').lean();
    
    if (!user) return res.status(404).json({ message: 'সদস্য পাওয়া যায়নি।' });
    res.json({ message: 'সদস্য সফলভাবে অনুমোদিত হয়েছে।', user });
  } catch (error) {
    handleError(res, error, 'অনুমোদন করতে সমস্যা হয়েছে।');
  }
});

router.delete('/members/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'সদস্য পাওয়া যায়নি।' });
    res.json({ message: 'সদস্য সফলভাবে মুছে ফেলা হয়েছে।' });
  } catch (error) {
    handleError(res, error, 'মুছতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   2. EVENT MANAGEMENT (ইভেন্ট ও নোটিশ)
   ========================================== */
router.post('/events', async (req, res) => {
  try {
    const title = req.body.title ? req.body.title.trim() : '';
    const description = req.body.description ? req.body.description.trim() : '';
    const event_date = req.body.event_date;
    const type = req.body.type || 'event';

    if (!title || !description || !event_date) {
      return res.status(400).json({ message: 'সব ঘর পূরণ করুন।' });
    }
    if (!['event', 'notice'].includes(type)) {
      return res.status(400).json({ message: 'ভুল ধরন (type) পাঠানো হয়েছে।' });
    }

    const newEvent = new Event({ title, description, event_date, type });
    await newEvent.save();
    res.status(201).json({ message: 'ইভেন্ট সফলভাবে তৈরি হয়েছে।', event: newEvent });
  } catch (error) {
    handleError(res, error, 'ইভেন্ট তৈরি করতে সমস্যা হয়েছে।');
  }
});

router.delete('/events/:id', async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: 'ইভেন্ট পাওয়া যায়নি।' });
    res.json({ message: 'ইভেন্ট সফলভাবে মুছে ফেলা হয়েছে।' });
  } catch (error) {
    handleError(res, error, 'মুছতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   3. GALLERY MANAGEMENT (গ্যালারি + ড্রাইভ ব্যাকআপ + অ্যালবাম)
   ========================================== */
router.post('/gallery', upload.single('image'), async (req, res) => {
  try {
    const title = req.body.title ? req.body.title.trim() : '';
    const description = req.body.description ? req.body.description.trim() : '';
    const album = req.body.album ? req.body.album.trim() : 'সাধারণ';
    const category = req.body.category || 'Others';

    if (!title || !req.file) {
      return res.status(400).json({ message: 'ছবি এবং শিরোনাম দিন।' });
    }

    console.log("📤 Uploading to Cloudinary...");

    // ১. Cloudinary-তে আপলোড
    const result = await uploadToCloudinary(req.file.buffer);
    console.log("✅ Cloudinary Upload Success:", result.secure_url);

    // ২. Google Drive-এ ব্যাকআপ পাঠানো (Non-blocking / Background Task)
    const driveWebhookUrl = process.env.GOOGLE_DRIVE_WEBHOOK_URL;
    if (driveWebhookUrl) {
      const base64Data = req.file.buffer.toString('base64');
      const ext = req.file.mimetype ? req.file.mimetype.split('/')[1] : 'jpg';
      const fileBase64 = `data:${req.file.mimetype || 'image/jpeg'};base64,${base64Data}`;

      // await বাদ দেওয়া হয়েছে, যাতে API রেসপন্স ব্লক না হয়
      axios.post(driveWebhookUrl, {
        base64: fileBase64,
        filename: `Original_${Date.now()}.${ext}`,
        mimeType: req.file.mimetype || 'image/jpeg'
      })
      .then(() => console.log("✅ Image backed up to Google Drive"))
      .catch((driveError) => console.error("❌ Google Drive Backup Failed:", driveError.message));
    }

    // ৩. Database-এ সেভ করা
    const newItem = new Gallery({
      title,
      description,
      album,
      category,
      imageUrl: result.secure_url,
      public_id: result.public_id
    });

    await newItem.save();
    res.status(201).json({ message: 'ছবি সফলভাবে আপলোড হয়েছে।', item: newItem });

  } catch (error) {
    handleError(res, error, 'আপলোডে সমস্যা হয়েছে।');
  }
});

router.delete('/gallery/:id', async (req, res) => {
  try {
    const item = await Gallery.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'ছবি পাওয়া যায়নি।' });
    }

    // ১. Cloudinary থেকে ডিলিট
    if (item.public_id) {
      try {
        await cloudinary.uploader.destroy(item.public_id);
        console.log(`✅ Deleted from Cloudinary: ${item.public_id}`);
      } catch (cloudErr) {
        console.error("⚠️ Cloudinary delete failed, proceeding to DB delete:", cloudErr.message);
      }
    }

    // ২. Database থেকে ডিলিট
    await Gallery.findByIdAndDelete(req.params.id);
    console.log(`✅ Deleted from DB: ${req.params.id}`);

    res.json({ message: 'ছবি সফলভাবে ডিলিট হয়েছে (ড্রাইভ ব্যাকআপ অক্ষত আছে)।' });

  } catch (error) {
    handleError(res, error, 'ডিলিট করতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   4. COMMITTEE MANAGEMENT (কমিটি)
   ========================================== */
router.post('/committee', async (req, res) => {
  try {
    const name = req.body.name ? req.body.name.trim() : '';
    const role = req.body.role ? req.body.role.trim() : '';

    if (!name || !role) {
      return res.status(400).json({ message: 'নাম এবং পদবি দিন।' });
    }
    
    const newMember = new Committee({ name, role });
    await newMember.save();
    res.status(201).json({ message: 'কমিটি সদস্য যোগ হয়েছে।', member: newMember });
  } catch (error) {
    handleError(res, error, 'যোগ করতে সমস্যা হয়েছে।');
  }
});

router.delete('/committee/:id', async (req, res) => {
  try {
    const member = await Committee.findByIdAndDelete(req.params.id);
    if (!member) return res.status(404).json({ message: 'সদস্য পাওয়া যায়নি।' });
    res.json({ message: 'কমিটি সদস্য মুছে ফেলা হয়েছে।' });
  } catch (error) {
    handleError(res, error, 'মুছতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   5. MESSAGES (কন্টাক্ট মেসেজসমূহ)
   ========================================== */
router.get('/messages', async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).lean();
    res.json(messages);
  } catch (error) {
    handleError(res, error, 'মেসেজ আনতে সমস্যা হয়েছে।');
  }
});

router.delete('/messages/:id', async (req, res) => {
  try {
    const message = await Message.findByIdAndDelete(req.params.id);
    if (!message) return res.status(404).json({ message: 'মেসেজ পাওয়া যায়নি।' });
    res.json({ message: 'মেসেজ মুছে ফেলা হয়েছে।' });
  } catch (error) {
    handleError(res, error, 'মুছতে সমস্যা হয়েছে।');
  }
});

/* ==========================================
   6. REVIEW MANAGEMENT (রিভিউ)
   ========================================== */
router.get('/reviews', async (req, res) => {
  try { 
    const reviews = await Review.find().sort({ createdAt: -1 }).lean(); 
    res.json(reviews); 
  } catch (error) { 
    handleError(res, error, 'রিভিউ আনতে সমস্যা হয়েছে।'); 
  }
});

router.patch('/reviews/:id/approve', async (req, res) => {
  try { 
    const review = await Review.findByIdAndUpdate(req.params.id, { status: 'approved' }, { new: true });
    if (!review) return res.status(404).json({ message: 'রিভিউ পাওয়া যায়নি।' });
    res.json({ message: 'রিভিউ অ্যাপ্রুভড' }); 
  } catch (error) { 
    handleError(res, error, 'অ্যাপ্রুভ করতে সমস্যা হয়েছে।'); 
  }
});

router.delete('/reviews/:id', async (req, res) => {
  try { 
    const review = await Review.findByIdAndDelete(req.params.id); 
    if (!review) return res.status(404).json({ message: 'রিভিউ পাওয়া যায়নি।' });
    res.json({ message: 'রিভিউ ডিলিটেড' }); 
  } catch (error) { 
    handleError(res, error, 'ডিলিট করতে সমস্যা হয়েছে।'); 
  }
});

/* ==========================================
   7. SITE CONFIG (সেটিংস)
   ========================================== */
router.post('/config', async (req, res) => {
  try {
    const updates = req.body; 
    
    // Promise.all ব্যবহার করে একসাথে সব আপডেট করা হচ্ছে (দ্রুত রেসপন্সের জন্য)
    const updatePromises = Object.entries(updates).map(([key, value]) => {
      return SiteConfig.findOneAndUpdate({ key }, { value }, { upsert: true });
    });

    await Promise.all(updatePromises);
    res.json({ message: 'সেটিংস আপডেট হয়েছে' });
  } catch (error) { 
    handleError(res, error, 'সেটিংস আপডেট করতে সমস্যা হয়েছে।'); 
  }
});

module.exports = router;