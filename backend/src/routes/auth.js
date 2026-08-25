const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }

    if (!user) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    bcrypt.compare(password, user.password, (err, isMatch) => {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }

      if (!isMatch) {
        return res.status(401).json({ message: '用户名或密码错误' });
      }

      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      });
    });
  });
});

router.post('/register', (req, res) => {
  const { username, password, email } = req.body;

  db.get('SELECT id FROM users WHERE username = ?', [username], (err, existingUser) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }

    if (existingUser) {
      return res.status(400).json({ message: '用户名已存在' });
    }

    bcrypt.hash(password, 10, (err, hashedPassword) => {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }

      db.run(
        'INSERT INTO users (username, password, email) VALUES (?, ?, ?)',
        [username, hashedPassword, email],
        function(err) {
          if (err) {
            return res.status(500).json({ message: '服务器错误' });
          }

          const token = jwt.sign({ userId: this.lastID }, JWT_SECRET, { expiresIn: '7d' });

          res.status(201).json({
            token,
            user: {
              id: this.lastID,
              username,
              email,
              role: 'user'
            }
          });
        }
      );
    });
  });
});

module.exports = router;
