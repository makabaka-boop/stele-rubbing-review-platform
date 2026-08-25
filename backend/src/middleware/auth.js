const jwt = require('jsonwebtoken');
const db = require('../database/db');

const JWT_SECRET = 'rubbing-collaboration-secret-key-2024';

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: '未提供认证令牌' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    db.get('SELECT id, username, email, role FROM users WHERE id = ?', [decoded.userId], (err, user) => {
      if (err || !user) {
        return res.status(401).json({ message: '无效的认证令牌' });
      }
      req.user = user;
      next();
    });
  } catch (error) {
    return res.status(401).json({ message: '无效的认证令牌' });
  }
};

module.exports = { authMiddleware, JWT_SECRET };
