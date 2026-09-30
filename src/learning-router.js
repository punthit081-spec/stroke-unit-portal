const express = require('express');
const fs = require('node:fs');
const path = require('node:path');

function createLearningRouter(outputDir) {
  const router = express.Router();
  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-cache');
    if (req.originalUrl.split('?')[0] === '/learning') return res.redirect(302, '/learning/');
    if (!fs.existsSync(path.join(outputDir, 'index.html'))) {
      return res.status(503).type('html').send('<!doctype html><html lang="th"><meta charset="utf-8"><title>สื่อการเรียนการสอน Stroke</title><h1>บทเรียนยังไม่พร้อมให้บริการ</h1><p>กรุณาลองใหม่ภายหลัง</p><a href="/index.html">กลับเว็บวอร์ด</a></html>');
    }
    next();
  });
  router.use(express.static(outputDir, { index: 'index.html', dotfiles: 'deny' }));
  router.use((req, res) => res.status(404).type('html').send('<!doctype html><html lang="th"><meta charset="utf-8"><title>ไม่พบหน้าเรียน</title><h1>ไม่พบหน้าเรียนที่ต้องการ</h1><a href="/learning/">กลับศูนย์เรียนรู้</a></html>'));
  return router;
}

module.exports = { createLearningRouter };
