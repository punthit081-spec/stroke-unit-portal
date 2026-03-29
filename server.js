require('dotenv').config(); // ดึงค่าจาก .env
const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000; // ใช้ค่าที่ Render กำหนดมาให้ ถ้าไม่มีถึงจะใช้ 3000

app.use(express.json());
app.use(express.static(__dirname)); // ยอมให้เข้าถึงไฟล์ html/css ในโฟลเดอร์นี้

// สร้างจุดเช็ครหัสผ่าน (API)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    // ตรวจสอบกับค่าใน .env 
    const isAdmin = (username === process.env.USER1_USERNAME && password === process.env.USER1_PASSWORD);
    const isNurse = (username === process.env.USER2_USERNAME && password === process.env.USER2_PASSWORD);

    if (isAdmin || isNurse) {
        // ถ้าผ่าน ส่ง success กลับไป พร้อมตั้งเวลาหมดอายุ 1 ชม.
        res.json({ success: true, expires: Date.now() + 3600000 });
    } else {
        // ถ้าไม่ผ่าน ส่ง error กลับไป
        res.status(401).json({ success: false, message: 'รหัสผ่านไม่ถูกต้อง' });
    }
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}/login.html`);
});