const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'নাম আবশ্যক'], 
    trim: true,
    maxlength: [50, 'নাম ৫০ অক্ষরের বেশি হতে পারবে না']
  },
  email: { 
    type: String, 
    required: [true, 'ইমেইল আবশ্যক'], 
    lowercase: true,
    trim: true,
    // সঠিক ইমেইল ফরম্যাট চেক করার Regex
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'সঠিক ইমেইল অ্যাড্রেস দিন']
  },
  message: { 
    type: String, 
    required: [true, 'বার্তা আবশ্যক'], 
    trim: true,
    minlength: [5, 'বার্তা কমপক্ষে ৫ অক্ষরের হতে হবে'],
    maxlength: [1000, 'বার্তা ১০০০ অক্ষরের বেশি হতে পারবে না']
  }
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

// অ্যাডমিন প্যানেলে দ্রুত নতুন মেসেজ লোড করার জন্য ইনডেক্স
messageSchema.index({ createdAt: -1 });

// ✅ মডেলের নাম 'Message' হিসেবে সঠিকভাবে এক্সপোর্ট করা হলো
module.exports = mongoose.model('Message', messageSchema);