const jwt = require('jsonwebtoken');

const authMiddleware = (roles = []) => {
    return (req, res, next) => {
        // بررسی توکن از header Authorization یا x-auth-token
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.startsWith('Bearer ') 
            ? authHeader.substring(7) 
            : req.header('x-auth-token');
        
        if (!token) {
            return res.status(401).json({ 
                success: false,
                msg: 'توکن وجود ندارد' 
            });
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            return res.status(500).json({ success: false, msg: 'تنظیمات احراز هویت سرور کامل نیست' });
        }

        try {
            const decoded = jwt.verify(token, jwtSecret);
            req.user = decoded;

            // چک کردن نقش کاربر
            if (roles.length && req.user && !roles.includes(req.user.role)) {
                return res.status(403).json({ 
                    success: false,
                    msg: 'دسترسی غیرمجاز' 
                });
            }

            next();
        } catch (err) {
            res.status(401).json({ 
                success: false,
                msg: 'توکن نامعتبر است' 
            });
        }
    };
};

module.exports = authMiddleware;