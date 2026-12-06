const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'নাম আবশ্যক'], 
    trim: true,
    maxlength: [50, 'নাম ৫০ অক্ষরের বেশি হতে পারবে না']
  },
  role: { 
    type: String, 
    default: 'সদস্য',
    trim: true,
    maxlength: [50, 'পদবি ৫০ অক্ষরের বেশি হতে পারবে না']
  },
  text: { 
    type: String, 
    required: [true, 'রিভিউ টেক্সট আবশ্যক'], 
    trim: true,
    minlength: [10, 'রিভিউ কমপক্ষে ১০ অক্ষরের হতে হবে'],
    maxlength: [500, 'রিভিউ ৫০০ অক্ষরের বেশি হতে পারবে না']
  },
  rating: { 
    type: Number, 
    default: 5,
    min: [1, 'রেটিং কমপক্ষে ১ হতে হবে'],
    max: [5, 'রেটিং সর্বোচ্চ ৫ হতে পারবে']
  },
  status: { 
    type: String, 
    enum: {
      values: ['pending', 'approved'],
      message: 'স্ট্যাটাস শুধুমাত্র pending অথবা approved হতে পারে'
    },
    default: 'pending' 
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

// পারফরম্যান্স ইনডেক্স: ফ্রন্টএন্ডে 'approved' রিভিউগুলো নতুন থেকে পুরনো সাজিয়ে দেখানোর জন্য
reviewSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);