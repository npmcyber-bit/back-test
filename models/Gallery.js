const mongoose = require('mongoose');

const gallerySchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: [true, 'ছবির শিরোনাম আবশ্যক'], 
    trim: true,
    maxlength: [100, 'শিরোনাম ১০০ অক্ষরের বেশি হতে পারবে না']
  },
  description: { 
    type: String, 
    trim: true,
    maxlength: [500, 'বিবরণ ৫০০ অক্ষরের বেশি হতে পারবে না'],
    default: ''
  },
  album: { 
    type: String, 
    trim: true,
    maxlength: [100, 'অ্যালবামের নাম ১০০ অক্ষরের বেশি হতে পারবে না'],
    default: 'সাধারণ' // অ্যালবাম না দিলে এই ডিফল্ট নামে সেভ হবে
  },
  category: { 
    type: String, 
    enum: {
      values: ['Social', 'Sports', 'Education', 'Others'],
      message: 'সঠিক ক্যাটাগরি নির্বাচন করুন'
    },
    default: 'Others' 
  },
  imageUrl: { 
    type: String, 
    required: [true, 'ছবির লিংক আবশ্যক'],
    trim: true
  },
  public_id: { 
    type: String,
    trim: true 
  } // Cloudinary থেকে ডিলিট করার জন্য
}, { 
  timestamps: true,
  // JSON রেসপন্স ক্লিন রাখার জন্য
  toJSON: {
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.__v; // Mongoose version key বাদ দেওয়া
      return ret;
    }
  }
});

// পারফরম্যান্স ইনডেক্স: ফ্রন্টএন্ডে ক্যাটাগরি দিয়ে ফিল্টার এবং নতুন থেকে পুরনো সাজানোর জন্য
gallerySchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model('Gallery', gallerySchema);