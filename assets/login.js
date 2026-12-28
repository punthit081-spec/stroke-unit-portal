// ฟอร์มเข้าสู่ระบบ ทำงานได้เองแม้ภาพ 3 มิติโหลดไม่ขึ้น
(() => {
  const form = document.getElementById('login'), error = document.getElementById('loginError');
  const button = form.querySelector('button[type="submit"]'), password = form.elements.password;
  const fail = (message) => { error.textContent = message; error.hidden = false; };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    error.hidden = true;
    try {
      const response = await fetch('/api/login', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.elements.username.value, password: password.value })
      });
      const result = await response.json().catch(() => null);
      if (response.ok) { location.href = 'index.html'; return; }
      fail(result?.message || 'เซิร์ฟเวอร์ตอบผิดปกติ กรุณาลองใหม่');
      if (response.status === 401) { password.value = ''; password.focus(); }
    } catch {
      fail('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    }
    button.disabled = false;
  });

  document.getElementById('showPassword').addEventListener('change', (event) => { password.type = event.target.checked ? 'text' : 'password'; });
})();
