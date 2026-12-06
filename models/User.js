const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'নাম আবশ্যক'], 
    trim: true 
  },
  fatherName: { 
    type: String, 
    required: [true, 'পিতার নাম আবশ্যক'], 
    trim: true 
  },
  email: { 
    type: String, 
    required: [true, 'ইমেইল আবশ্যক'], 
    unique: true, 
    lowercase: true, 
    trim: true,
    // সঠিক ইমেইল ফরম্যাট চেক করার Regex
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'সঠিক ইমেইল অ্যাড্রেস দিন']
  },
  password: { 
    type: String, 
    required: [true, 'পাসওয়ার্ড আবশ্যক'], 
    minlength: [6, 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে'],
    select: false // ডাটাবেস থেকে ডাটা আনার সময় পাসওয়ার্ড অটোমেটিক হাইড থাকবে
  },
  whatsapp: { 
    type: String, 
    required: [true, 'WhatsApp নম্বর আবশ্যক'], 
    trim: true,
    // ১১ ডিজিটের নম্বর ভ্যালিডেশন
    match: [/^\d{11}$/, 'সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন']
  },
  bloodGroup: { 
    type: String, 
    required: [true, 'রক্তের গ্রুপ আবশ্যক'], 
    enum: {
      values: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
      message: 'সঠিক রক্তের গ্রুপ নির্বাচন করুন'
    }
  },
  elaka: { 
    type: String, 
    required: [true, 'এলাকা আবশ্যক'], 
    trim: true 
  },
  roadNo: { 
    type: String, 
    trim: true,
    default: null
  },
  houseName: { 
    type: String, 
    required: [true, 'বাড়ির নাম/নম্বর আবশ্যক'], 
    trim: true 
  },
  address: { 
    type: String, 
    trim: true,
    default: null
  },
  role: { 
    type: String, 
    enum: ['member', 'admin'], 
    default: 'member' 
  },
  status: { 
    type: String, 
    enum: ['pending', 'approved'], 
    default: 'pending' 
  },
}, { 
  timestamps: true,
  // JSON রেসপন্সে অপ্রয়োজনীয় ফিল্ড বাদ দেওয়া
  toJSON: {
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.__v; // Mongoose version key বাদ দেওয়া
      return ret;
    }
  }
});

// ইমেইল ইনডেক্স (লগইন কোয়েরি দ্রুত করার জন্য)
userSchema.index({ email: 1 });

module.exports = mongoose.model('User', userSchema);