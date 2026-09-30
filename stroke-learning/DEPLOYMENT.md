# Deployment Runbook — Stroke Unit Interactive Learning Platform (Static export)

เป้าหมาย: build เป็น static export แล้วเสิร์ฟโฟลเดอร์ `out/` ผ่าน Hostinger หรือ Nginx + HTTPS โดยไม่ต้องรัน `next start`
ตัวแอปไม่ต้องใช้ env var / database / auth (ตาม README) จึง deploy ตรงไปตรงมา

> ⚠️ ก่อน production จริงกับผู้เรียน/บุคลากร: เนื้อหายังต้องผ่าน stroke expert review (โค้ด flag `reviewRequired` / `references_needed` ไว้แล้ว) — ขั้น deploy นี้คือเรื่องเทคนิคล้วน ไม่ได้แปลว่าเนื้อหาผ่านการรับรองทางคลินิก

---

# ✅ วิธีที่เลือก: Static export → Hostinger (ง่ายสุด ไม่ต้องมี server)

โปรเจกต์นี้ไม่มี server-only feature (ไม่มี API route / server action / next/image / cookies-headers / middleware / runtime fetch) จึง export เป็นไฟล์นิ่งได้ทั้งเว็บ — เปิดโหมดนี้ไว้แล้วใน `next.config.mjs` (`output: "export"`, `trailingSlash: true`)

## ขั้นที่ 1 — build บนเครื่องตัวเอง
```bash
npm run build
```
- เสร็จแล้วจะได้โฟลเดอร์ **`out/`** (เว็บทั้งหมดเป็นไฟล์ static อยู่ในนี้) ต้องมี `out/index.html`
- พรีวิวก่อนอัปได้: `npx serve out` แล้วเปิด `http://localhost:3000`

## ขั้นที่ 2 — อัปขึ้น Hostinger (hPanel File Manager)
1. ล็อกอิน Hostinger → **hPanel** → เลือกเว็บไซต์ → **File Manager**
2. เข้าโฟลเดอร์ **`public_html`** แล้วลบไฟล์ default ของ Hostinger ที่มากับโฮสต์ (เช่น `default.php`, `index.html` ตัวอย่าง) ออกให้ว่าง
3. อัปโหลด **"สิ่งที่อยู่ข้างใน" `out/` ทั้งหมด** เข้าไปใน `public_html` (ไม่ใช่ตัวโฟลเดอร์ `out` เอง)
   - วิธีเร็ว: ซิปเนื้อหาใน `out/` เป็น `.zip` → อัปโหลด zip เข้า `public_html` → คลิกขวา **Extract** → ลบไฟล์ zip ทิ้ง
4. ตรวจว่าระดับบนสุดของ `public_html` มี **`index.html`** และมีโฟลเดอร์ย่อย เช่น `territories/`, `content-review/` ฯลฯ
5. เปิดเว็บผ่านโดเมนของคุณ → ควรเห็นหน้าแรกและคลิกเมนูได้ครบ

## ขั้นที่ 3 — เปิด HTTPS (ฟรี)
hPanel → **SSL** → เปิด/ติดตั้ง SSL (Let's Encrypt ฟรี) ให้โดเมน

## เวลาจะอัปเดตเนื้อหาภายหลัง
แก้โค้ด → `npm run build` → อัป `out/` ทับใน `public_html` ใหม่ (ไม่ต้องรีสตาร์ทอะไร ไม่มี server)

## (ออปชัน) `.htaccess` ใน public_html — custom 404 + บีบอัด
```apache
ErrorDocument 404 /404.html
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml
</IfModule>
```

> หมายเหตุ: ถ้าใช้ FTP แทน File Manager — ต่อด้วย FileZilla (FTP host/user/pass ดูใน hPanel → FTP Accounts) แล้วลากไฟล์ใน `out/` เข้า `public_html`
> `/content-review` จะเข้าถึงได้สาธารณะตามที่เลือกไว้ (เป็นไฟล์ static หน้าหนึ่ง การแก้สถานะเก็บใน localStorage ของ browser แต่ละเครื่อง)

---

# 🖥️ Hostinger VPS (KVM) — build บน server แล้วเสิร์ฟ static ด้วย Nginx

เหมาะกับ KVM1/KVM2/ฯลฯ ที่มี root SSH + RAM แยก → build บน server ได้เลย ไม่ต้องอัปจากคอม และเพราะเว็บเป็น static เสิร์ฟด้วย Nginx ตรง ๆ ไม่ต้องมี Node process รันค้าง (สมมติเป็น Ubuntu เปล่า; ถ้า VPS มี control panel เช่น CyberPanel/CloudPanel ให้ตั้ง document root ไปที่ `out/` ผ่านแผงแทน)

```bash
# 1) เข้า VPS (พอร์ต VPS = 22)
ssh root@<VPS_IP>

# 2) ติดตั้ง Node 22 + git
apt update && apt install -y git
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
node -v   # ควร v22.x

# 3) เอา source ขึ้น + build (git clone repo ของคุณ หรืออัป source zip แล้วแตก)
mkdir -p /var/www && cd /var/www
git clone <YOUR_REPO_URL> stroke-unit
cd stroke-unit
npm ci
npm run build         # ได้ /var/www/stroke-unit/out

# 4) ติดตั้ง nginx
apt install -y nginx
```

สร้าง `/etc/nginx/sites-available/stroke-unit`:
```nginx
server {
    listen 80;
    server_name your-domain.com;        # หรือใส่ <VPS_IP> ถ้ายังไม่มีโดเมน
    root /var/www/stroke-unit/out;       # ชี้ตรงไปที่ไฟล์ static
    index index.html;

    location / {
        try_files $uri $uri/ $uri.html /404.html;
    }
}
```
เปิดใช้งาน + HTTPS + firewall:
```bash
ln -s /etc/nginx/sites-available/stroke-unit /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default      # เอา default page ออก
nginx -t && systemctl reload nginx

# HTTPS ฟรี (ทำเมื่อมีโดเมนชี้มาที่ VPS แล้ว)
apt install -y certbot python3-certbot-nginx
certbot --nginx -d your-domain.com

# firewall
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable
```

อัปเดตภายหลัง: `cd /var/www/stroke-unit && git pull && npm ci && npm run build` (Nginx เสิร์ฟ `out/` ตัวใหม่ทันที ไม่ต้อง reload ก็ได้)

> ทำไมไม่ต้องใช้ PM2/`next start`: เพราะ static export ไม่มี server runtime — Nginx เสิร์ฟไฟล์ตรง ๆ เบากว่าและพังยากกว่า ถ้าวันหลังต้องการ SSR จริง ค่อยใช้ส่วน "ทางเลือกขั้นสูง" ด้านล่าง

---

# ทางเลือกขั้นสูง (ถ้าอยากได้ SSR / Node server แทน static) — VPS + Nginx

> ส่วนด้านล่างนี้เก็บไว้เป็นทางเลือก ไม่จำเป็นถ้าใช้วิธี static ข้างบนแล้ว

## 0. สิ่งที่ต้องมี

- VPS Ubuntu 22.04+ (เข้าผ่าน SSH ได้, มีสิทธิ์ sudo)
- โดเมนชี้ A record มาที่ IP ของ VPS (ถ้าจะทำ HTTPS) — ถ้ายังไม่มีโดเมน รันด้วย IP:80 ไปก่อนได้
- โค้ดโปรเจกต์ (แนะนำผ่าน Git; ถ้าไม่มี repo ใช้ rsync/scp ก็ได้)

> **สำคัญมาก (กับดักที่เจอจริง):** อย่าก๊อป `node_modules/` และ `.next/` จากเครื่อง Windows ขึ้น server เด็ดขาด เพราะ Next 16 มี native binary (SWC) แยกตาม OS — Windows ได้ `swc-win32`, Linux ต้องใช้ `swc-linux`. ให้ `npm ci` ใหม่บน server เสมอ (`.gitignore` กันสองโฟลเดอร์นี้ไว้แล้ว)

---

## 1. เตรียม server + ติดตั้ง Node 22

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl

# Node.js 22 (LTS) ผ่าน NodeSource
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

node -v   # ควรเป็น v22.x
npm -v
```

---

## 2. ดึงโค้ดขึ้น server

วางโปรเจกต์ไว้ที่ `/var/www/stroke-unit` (เปลี่ยน path ได้)

**ทางเลือก A — Git (แนะนำ)**
```bash
sudo mkdir -p /var/www && sudo chown -R $USER:$USER /var/www
cd /var/www
git clone <YOUR_REPO_URL> stroke-unit
cd stroke-unit
```

**ทางเลือก B — rsync จากเครื่องตัวเอง** (รันบนเครื่อง local, ข้าม node_modules/.next)
```bash
rsync -av --exclude node_modules --exclude .next \
  ./ user@SERVER_IP:/var/www/stroke-unit/
```

---

## 3. ติดตั้ง dependencies + build

```bash
cd /var/www/stroke-unit
npm ci            # ติดตั้งตรงตาม package-lock.json + ดึง SWC ของ Linux อัตโนมัติ (ต้องมีเน็ต)
npm run build     # ต้องขึ้น "Compiled successfully" และ generate route รวม /content-review
```

ทดสอบรันชั่วคราว (กด Ctrl+C เพื่อหยุด):
```bash
npm run start     # next start ที่พอร์ต 3000
# อีกหน้าต่าง: curl -I http://localhost:3000  → ควรได้ HTTP 200
```

---

## 4. รันให้อยู่ตลอด (เลือกอย่างใดอย่างหนึ่ง)

### ทางเลือก A — PM2 (ง่ายสุด)
```bash
sudo npm install -g pm2

cd /var/www/stroke-unit
PORT=3000 pm2 start npm --name stroke-unit -- start

pm2 save                 # จำ process ไว้
pm2 startup              # คัดลอกคำสั่งที่มันพิมพ์ออกมาไปรัน เพื่อให้ start เองตอน reboot
pm2 status               # ดูสถานะ
pm2 logs stroke-unit     # ดู log
```
เวลามีโค้ดใหม่: `git pull && npm ci && npm run build && pm2 restart stroke-unit`

### ทางเลือก B — systemd service
สร้างไฟล์ `/etc/systemd/system/stroke-unit.service`:
```ini
[Unit]
Description=Stroke Unit Next.js
After=network.target

[Service]
Type=simple
WorkingDirectory=/var/www/stroke-unit
ExecStart=/usr/bin/npm run start
Environment=NODE_ENV=production
Environment=PORT=3000
Restart=on-failure
User=www-data

[Install]
WantedBy=multi-user.target
```
แล้ว:
```bash
sudo chown -R www-data:www-data /var/www/stroke-unit
sudo systemctl daemon-reload
sudo systemctl enable --now stroke-unit
sudo systemctl status stroke-unit
```

---

## 5. Nginx เป็น reverse proxy

```bash
sudo apt install -y nginx
```
สร้าง `/etc/nginx/sites-available/stroke-unit`:
```nginx
server {
    listen 80;
    server_name your-domain.com;   # หรือใส่ IP ของ server ถ้ายังไม่มีโดเมน

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
เปิดใช้งาน:
```bash
sudo ln -s /etc/nginx/sites-available/stroke-unit /etc/nginx/sites-enabled/
sudo nginx -t          # ทดสอบ config
sudo systemctl reload nginx
```
ตอนนี้เปิด `http://your-domain.com` (หรือ `http://SERVER_IP`) ควรเห็นเว็บแล้ว

---

## 6. HTTPS (Let's Encrypt) — ทำเมื่อมีโดเมน

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
# certbot จะแก้ nginx ให้รองรับ 443 + ต่ออายุอัตโนมัติ
```

---

## 7. Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'   # เปิด 80 + 443
sudo ufw enable
sudo ufw status
```

---

## 8. ขั้นตอน redeploy เวลามีอัปเดต

```bash
cd /var/www/stroke-unit
git pull
npm ci
npm run build
pm2 restart stroke-unit          # หรือ: sudo systemctl restart stroke-unit
```

---

## หมายเหตุเฉพาะโปรเจกต์นี้

- พอร์ตเริ่มต้น `next start` = 3000 (ตั้ง `PORT=` ได้ถ้าต้องเปลี่ยน) — ให้ตรงกับ `proxy_pass` ใน Nginx
- ไม่ต้องตั้ง env var ใด ๆ สำหรับ MVP นี้
- **`/content-review` เปิดสาธารณะ** (ตามที่เลือกไว้) — ใครก็เข้าได้ และจะเห็น reviewer note + record ที่เป็น draft/archived; การกดแก้สถานะเก็บใน localStorage ของ browser แต่ละเครื่องเท่านั้น ไม่กระทบข้อมูลกลาง ถ้าวันหลังอยากซ่อน แค่เอา item ออกจาก `navigationItems` ใน `components/layout/SidebarNavigation.tsx` หรือเพิ่ม auth
- ต้องใช้ Node 20+ (พัฒนา/ทดสอบบน Node 22)
```
