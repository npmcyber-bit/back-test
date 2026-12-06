const mongoose = require('mongoose');

const committeeSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'সদস্যের নাম আবশ্যক'], 
    trim: true,
    maxlength: [100, 'নাম ১০০ অক্ষরের বেশি হতে পারবে না']
  },
  role: { 
    type: String, 
    required: [true, 'পদবি আবশ্যক'], 
    trim: true,
    maxlength: [100, 'পদবি ১০০ অক্ষরের বেশি হতে পারবে না']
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

// পারফরম্যান্স ইনডেক্স: About পেজে পুরনো থেকে নতুন (createdAt: 1) সাজিয়ে দেখানোর জন্য
committeeSchema.index({ createdAt: 1 });

module.exports = mongoose.model('Committee', committeeSchema);