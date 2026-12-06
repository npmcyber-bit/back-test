const mongoose = require('mongoose');

const siteConfigSchema = new mongoose.Schema({
  key: { 
    type: String, 
    required: [true, 'কনফিগারেশন কী (Key) আবশ্যক'], 
    unique: true,
    trim: true,
    lowercase: true, // সবসময় ছোট হাতের অক্ষরে সেভ হবে
    // শুধুমাত্র ইংরেজি অক্ষর এবং সংখ্যা অনুমোদিত (যেমন: yearsRunning, benefited)
    match: [/^[a-z0-9_]+$/, 'কি-তে শুধুমাত্র ছোট হাতের ইংরেজি অক্ষর এবং সংখ্যা থাকতে পারবে']
  },
  value: { 
    type: String, 
    required: [true, 'কনফিগারেশন ভ্যালু আবশ্যক'], 
    trim: true 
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

// কি (Key) দিয়ে দ্রুত সার্চ করার জন্য ইনডেক্স (unique: true থেকেও ইনডেক্স তৈরি হয়)
siteConfigSchema.index({ key: 1 });

module.exports = mongoose.model('SiteConfig', siteConfigSchema);