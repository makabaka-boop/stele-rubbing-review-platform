const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  db.all('SELECT * FROM projects ORDER BY created_at DESC', (err, projects) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }

    const projectsWithStats = projects.map(project => {
      return new Promise((resolve) => {
        db.get(`
          SELECT 
            COUNT(DISTINCT r.id) as total_rubbings,
            COUNT(DISTINCT c.id) as total_characters,
            COUNT(DISTINCT CASE WHEN c.status = 'confirmed' THEN c.id END) as confirmed_characters
          FROM projects p
          LEFT JOIN rubbings r ON p.id = r.project_id
          LEFT JOIN characters c ON r.id = c.rubbing_id
          WHERE p.id = ?
        `, [project.id], (err, stats) => {
          resolve({
            ...project,
            ...stats,
            completion_rate: stats.total_characters > 0 
              ? Math.round((stats.confirmed_characters / stats.total_characters) * 100) 
              : 0
          });
        });
      });
    });

    Promise.all(projectsWithStats).then(results => {
      res.json(results);
    });
  });
});

router.post('/', (req, res) => {
  const { name, description } = req.body;
  const userId = req.user.id;

  db.run(
    'INSERT INTO projects (name, description, created_by) VALUES (?, ?, ?)',
    [name, description, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }

      db.get('SELECT * FROM projects WHERE id = ?', [this.lastID], (err, project) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        res.status(201).json(project);
      });
    }
  );
});

router.get('/:id', (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM projects WHERE id = ?', [id], (err, project) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    if (!project) {
      return res.status(404).json({ message: '项目不存在' });
    }
    res.json(project);
  });
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, description, status } = req.body;

  db.run(
    'UPDATE projects SET name = ?, description = ?, status = ? WHERE id = ?',
    [name, description, status, id],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }
      db.get('SELECT * FROM projects WHERE id = ?', [id], (err, project) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        res.json(project);
      });
    }
  );
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM projects WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json({ message: '删除成功' });
  });
});

module.exports = router;
