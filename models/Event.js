const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: [true, 'শিরোনাম আবশ্যক'], 
    trim: true,
    maxlength: [150, 'শিরোনাম ১৫০ অক্ষরের বেশি হতে পারবে না']
  },
  description: { 
    type: String, 
    required: [true, 'বিবরণ আবশ্যক'], 
    trim: true,
    maxlength: [1000, 'বিবরণ ১০০০ অক্ষরের বেশি হতে পারবে না']
  },
  event_date: { 
    type: Date, 
    required: [true, 'তারিখ আবশ্যক'] 
  },
  type: { 
    type: String, 
    enum: {
      values: ['event', 'notice'],
      message: 'ধরন শুধুমাত্র event অথবা notice হতে পারে'
    },
    default: 'event' 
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

// পারফরম্যান্স ইনডেক্স: টাইপ (event/notice) অনুযায়ী তারিখ সাজানোর জন্য
// এতে হোমপেজের "আসন্ন ইভেন্ট" এবং "নোটিশ বোর্ড" দ্রুত লোড হবে
eventSchema.index({ type: 1, event_date: 1 });

module.exports = mongoose.model('Event', eventSchema);