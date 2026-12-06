const jwt = require('jsonwebtoken');

/* ==========================================
   1. VERIFY TOKEN (টোকেন যাচাই)
   ========================================== */
const verifyToken = (req, res, next) => {
  const authHeader = req.header('Authorization');

  // ১. হেডার চেক (Authorization: Bearer <token>)
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'অননুমোদিত! কোনো টোকেন পাওয়া যায়নি।' });
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'অননুমোদিত! টোকেন ফরম্যাট সঠিক নয়।' });
  }

  try {
    // ২. টোকেন ভেরিফাই করা
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    // ৩. টোকেন এক্সপায়ার হলে (Token Expired)
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'আপনার সেশন মেয়াদোত্তীর্ণ হয়েছে। অনুগ্রহ করে আবার লগইন করুন।' });
    }
    
    // ৪. টোকেন ইনভ্যালিড হলে (Invalid Token)
    return res.status(403).json({ message: 'অবৈধ টোকেন! পুনরায় লগইন করুন।' });
  }
};

/* ==========================================
   2. IS ADMIN (অ্যাডমিন চেক)
   ========================================== */
const isAdmin = (req, res, next) => {
  // req.user না থাকলে (যদি verifyToken ব্যবহার না করা হয়)
  if (!req.user) {
    return res.status(401).json({ message: 'অননুমোদিত! আগে লগইন করুন।' });
  }

  if (req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'প্রবেশাধিকার নেই! শুধুমাত্র অ্যাডমিন এই রিসোর্সে প্রবেশ করতে পারবেন।' });
  }
};

module.exports = { verifyToken, isAdmin };