const cloudinary = require('cloudinary').v2;
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// মেমোরি স্টোরেজ (ফাইল লোকালি সেভ হবে না)
const storage = multer.memoryStorage();

// মাল্টার কনফিগারেশন (ফাইল সাইজ এবং টাইপ ভ্যালিডেশন)
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // ৫ মেগাবাইট লিমিট
  fileFilter: (req, file, cb) => {
    // শুধুমাত্র ইমেজ ফাইল অনুমোদিত
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('শুধুমাত্র ছবি আপলোড করা যাবে (jpeg, png, webp)।'), false);
    }
  }
});

// ★★★ Cloudinary-তে আপলোড ফাংশন (Unsigned Preset) ★★★
// নোট: mimetype প্যারামিটারটি যুক্ত করা হয়েছে যাতে png/webp ঠিকমতো কাজ করে
const uploadToCloudinary = (fileBuffer, mimetype = 'image/jpeg', folder = 'hilful_fujul_gallery') => {
  return new Promise((resolve, reject) => {
    const base64Data = `data:${mimetype};base64,${fileBuffer.toString('base64')}`;
    
    cloudinary.uploader.unsigned_upload(
      base64Data,
      'hilful_fujul_unsigned', // Cloudinary ড্যাশবোর্ডে এই নামে Unsigned Preset তৈরি করুন
      {
        folder: folder,
        resource_type: 'image' // আপাতত শুধু ছবির জন্য
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
  });
};

module.exports = { cloudinary, upload, uploadToCloudinary };