const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  const { rubbing_id, status } = req.query;
  let query = `
    SELECT c.*, 
      GROUP_CONCAT(DISTINCT t.name) as tag_names,
      GROUP_CONCAT(DISTINCT JSON_OBJECT('id', t.id, 'name', t.name, 'color', t.color)) as tags
    FROM characters c
    LEFT JOIN character_tags ct ON c.id = ct.character_id
    LEFT JOIN tags t ON ct.tag_id = t.id
  `;
  let params = [];
  let whereClauses = [];

  if (rubbing_id) {
    whereClauses.push('c.rubbing_id = ?');
    params.push(rubbing_id);
  }

  if (status) {
    whereClauses.push('c.status = ?');
    params.push(status);
  }

  if (whereClauses.length > 0) {
    query += ' WHERE ' + whereClauses.join(' AND ');
  }

  query += ' GROUP BY c.id ORDER BY c.y, c.x';

  db.all(query, params, (err, characters) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }

    const result = characters.map(char => ({
      ...char,
      tags: char.tags ? JSON.parse('[' + char.tags + ']') : []
    }));

    res.json(result);
  });
});

router.post('/', (req, res) => {
  const { rubbing_id, x, y, width, height, transcription, status } = req.body;
  const userId = req.user.id;

  db.run(
    `INSERT INTO characters (rubbing_id, x, y, width, height, transcription, status, created_by) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [rubbing_id, x, y, width, height, transcription || '', status || 'pending', userId],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }

      const charId = this.lastID;
      
      db.run(
        `INSERT INTO character_versions (character_id, transcription, status, created_by) 
         VALUES (?, ?, ?, ?)`,
        [charId, transcription || '', status || 'pending', userId],
        (err) => {
          db.get('SELECT * FROM characters WHERE id = ?', [charId], (err, character) => {
            if (err) {
              return res.status(500).json({ message: '服务器错误' });
            }
            res.status(201).json(character);
          });
        }
      );
    }
  );
});

router.get('/:id', (req, res) => {
  const { id } = req.params;

  db.get(`
    SELECT c.*, 
      GROUP_CONCAT(DISTINCT t.name) as tag_names,
      GROUP_CONCAT(DISTINCT JSON_OBJECT('id', t.id, 'name', t.name, 'color', t.color)) as tags
    FROM characters c
    LEFT JOIN character_tags ct ON c.id = ct.character_id
    LEFT JOIN tags t ON ct.tag_id = t.id
    WHERE c.id = ?
    GROUP BY c.id
  `, [id], (err, character) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    if (!character) {
      return res.status(404).json({ message: '字符不存在' });
    }

    const result = {
      ...character,
      tags: character.tags ? JSON.parse('[' + character.tags + ']') : []
    };

    res.json(result);
  });
});

router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { transcription, status, x, y, width, height } = req.body;
  const userId = req.user.id;

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    db.run(
      `UPDATE characters 
       SET transcription = ?, status = ?, x = ?, y = ?, width = ?, height = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [transcription, status, x, y, width, height, id],
      function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ message: '服务器错误' });
        }

        db.run(
          `INSERT INTO character_versions (character_id, transcription, status, created_by) 
           VALUES (?, ?, ?, ?)`,
          [id, transcription, status, userId],
          (err) => {
            if (err) {
              db.run('ROLLBACK');
              return res.status(500).json({ message: '服务器错误' });
            }

            db.run('COMMIT');
            db.get('SELECT * FROM characters WHERE id = ?', [id], (err, character) => {
              if (err) {
                return res.status(500).json({ message: '服务器错误' });
              }
              res.json(character);
            });
          }
        );
      }
    );
  });
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM characters WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json({ message: '删除成功' });
  });
});

router.get('/:id/versions', (req, res) => {
  const { id } = req.params;

  db.all(`
    SELECT cv.*, u.username
    FROM character_versions cv
    LEFT JOIN users u ON cv.created_by = u.id
    WHERE cv.character_id = ?
    ORDER BY cv.created_at DESC
  `, [id], (err, versions) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    res.json(versions);
  });
});

router.post('/:id/tags', (req, res) => {
  const { id } = req.params;
  const { tag_id } = req.body;

  db.run(
    'INSERT OR IGNORE INTO character_tags (character_id, tag_id) VALUES (?, ?)',
    [id, tag_id],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }
      res.json({ message: '标签添加成功' });
    }
  );
});

router.delete('/:id/tags/:tag_id', (req, res) => {
  const { id, tag_id } = req.params;

  db.run(
    'DELETE FROM character_tags WHERE character_id = ? AND tag_id = ?',
    [id, tag_id],
    function(err) {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }
      res.json({ message: '标签移除成功' });
    }
  );
});

module.exports = router;
