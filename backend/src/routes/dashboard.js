const express = require('express');
const db = require('../database/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res) => {
  const stats = {};

  db.get(`
    SELECT 
      COUNT(*) as total_projects,
      COUNT(CASE WHEN status = 'active' THEN 1 END) as active_projects
    FROM projects
  `, (err, projectStats) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误' });
    }
    Object.assign(stats, projectStats);

    db.get(`
      SELECT 
        COUNT(*) as total_characters,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_characters,
        COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_characters,
        COUNT(CASE WHEN status = 'doubtful' THEN 1 END) as doubtful_characters
      FROM characters
    `, (err, charStats) => {
      if (err) {
        return res.status(500).json({ message: '服务器错误' });
      }
      Object.assign(stats, charStats);

      db.all(`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM reviews
        WHERE created_at >= DATE('now', '-7 days')
        GROUP BY DATE(created_at)
        ORDER BY date
      `, (err, reviewTrend) => {
        if (err) {
          return res.status(500).json({ message: '服务器错误' });
        }
        // 补全近 7 天完整日期范围，无数据的日期计数为 0，保证趋势图日期连续
        const countByDate = {};
        (reviewTrend || []).forEach((item) => {
          countByDate[item.date] = item.count;
        });
        const fullTrend = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().slice(0, 10);
          fullTrend.push({ date: dateStr, count: countByDate[dateStr] || 0 });
        }
        stats.review_trend = fullTrend;

        db.all(`
          SELECT t.name, t.color, COUNT(ct.character_id) as count
          FROM tags t
          LEFT JOIN character_tags ct ON t.id = ct.tag_id
          GROUP BY t.id
          ORDER BY count DESC
          LIMIT 10
        `, (err, tagStats) => {
          if (err) {
            return res.status(500).json({ message: '服务器错误' });
          }
          stats.tag_distribution = tagStats;

          db.all(`
            SELECT p.id, p.name,
              COUNT(DISTINCT r.id) as total_rubbings,
              COUNT(DISTINCT c.id) as total_characters,
              COUNT(DISTINCT CASE WHEN c.status = 'confirmed' THEN c.id END) as confirmed_characters
            FROM projects p
            LEFT JOIN rubbings r ON p.id = r.project_id
            LEFT JOIN characters c ON r.id = c.rubbing_id
            GROUP BY p.id
            ORDER BY p.created_at DESC
            LIMIT 5
          `, (err, recentProjects) => {
            if (err) {
              return res.status(500).json({ message: '服务器错误' });
            }
            stats.recent_projects = recentProjects.map(p => ({
              ...p,
              completion_rate: p.total_characters > 0 
                ? Math.round((p.confirmed_characters / p.total_characters) * 100) 
                : 0
            }));

            res.json(stats);
          });
        });
      });
    });
  });
});

module.exports = router;
