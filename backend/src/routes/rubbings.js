const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  const { project_id } = req.query;
  let query = 'SELECT * FROM rubbings';
  let params = [];

  if (project_id) {
    query += ' WHERE project_id = ?';
    params.push(project_id);
  }

  query += ' ORDER BY created_at DESC';

  db.all(query, params, (err, rubbings) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }

    const rubbingsWithStats = rubbings.map(rubbing => {
      return new Promise((resolve) => {
        db.get(`
          SELECT 
            COUNT(*) as total_characters,
            COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_characters,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_characters,
            COUNT(CASE WHEN status = 'doubtful' THEN 1 END) as doubtful_characters
          FROM characters
          WHERE rubbing_id = ?
        `, [rubbing.id], (err, stats) => {
          resolve({ ...rubbing, ...stats });
        });
      });
    });

    Promise.all(rubbingsWithStats).then(results => {
      res.json(results);
    });
  });
});

router.post('/', (req, res) => {
  const { project_id, name, image_url } = req.body;
  const userId = req.user.id;

  db.run(
    'INSERT INTO rubbings (project_id, name, image_url, created_by) VALUES (?, ?, ?, ?)',
    [project_id, name, image_url, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }

      db.get('SELECT * FROM rubbings WHERE id = ?', [this.lastID], (err, rubbing) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        res.status(201).json(rubbing);
      });
    }
  );
});

router.get('/:id', (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM rubbings WHERE id = ?', [id], (err, rubbing) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    if (!rubbing) {
      return res.status(404).json({ message: '拓片不存在' });
    }
    res.json(rubbing);
  });
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, image_url, status } = req.body;

  db.run(
    'UPDATE rubbings SET name = ?, image_url = ?, status = ? WHERE id = ?',
    [name, image_url, status, id],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }
      db.get('SELECT * FROM rubbings WHERE id = ?', [id], (err, rubbing) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        res.json(rubbing);
      });
    }
  );
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM rubbings WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json({ message: '删除成功' });
  });
});

module.exports = router;
