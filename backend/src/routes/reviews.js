const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/character/:characterId', (req, res) => {
  const { characterId } = req.params;

  db.all(`
    SELECT r.*, u.username
    FROM reviews r
    LEFT JOIN users u ON r.user_id = u.id
    WHERE r.character_id = ?
    ORDER BY r.created_at DESC
  `, [characterId], (err, reviews) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json(reviews);
  });
});

router.post('/', (req, res) => {
  const { character_id, comment, status } = req.body;
  const userId = req.user.id;

  db.run(
    'INSERT INTO reviews (character_id, user_id, comment, status) VALUES (?, ?, ?, ?)',
    [character_id, userId, comment, status],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }

      if (status) {
        db.run(
          'UPDATE characters SET status = ? WHERE id = ?',
          [status, character_id],
          (err) => {
            if (err) {
              console.error('更新字符状态失败:', err);
            }
          }
        );
      }

      db.get(`
        SELECT r.*, u.username
        FROM reviews r
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.id = ?
      `, [this.lastID], (err, review) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        res.status(201).json(review);
      });
    }
  );
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM reviews WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json({ message: '删除成功' });
  });
});

module.exports = router;
