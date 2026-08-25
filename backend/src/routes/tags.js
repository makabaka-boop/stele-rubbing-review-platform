const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  db.all(`
    SELECT t.*, COUNT(ct.character_id) as usage_count
    FROM tags t
    LEFT JOIN character_tags ct ON t.id = ct.tag_id
    GROUP BY t.id
    ORDER BY usage_count DESC
  `, (err, tags) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json(tags);
  });
});

router.post('/', (req, res) => {
  const { name, color } = req.body;

  db.run(
    'INSERT INTO tags (name, color) VALUES (?, ?)',
    [name, color || '#1890ff'],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ message: '标签已存在' });
        }
        return res.status(500).json({ message: '服务器错误' });
      }

      db.get('SELECT * FROM tags WHERE id = ?', [this.lastID], (err, tag) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        res.status(201).json(tag);
      });
    }
  );
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, color } = req.body;

  db.run(
    'UPDATE tags SET name = ?, color = ? WHERE id = ?',
    [name, color, id],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }
      db.get('SELECT * FROM tags WHERE id = ?', [id], (err, tag) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        res.json(tag);
      });
    }
  );
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM tags WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json({ message: '删除成功' });
  });
});

module.exports = router;
