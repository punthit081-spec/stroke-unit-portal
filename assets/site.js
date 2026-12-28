// ส่วนที่ทุกหน้าหลังล็อกอินใช้ร่วมกัน: เมนู admin เปลี่ยนรหัสผ่าน และออกจากระบบ
(() => {
  const byId = (id) => document.getElementById(id);

  byId('logout')?.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    location.href = 'login.html';
  });

  fetch('/api/session', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((session) => {
    if (!session) return;
    if (session.role === 'admin' && byId('adminLink')) byId('adminLink').hidden = false;
    if (session.canChangePassword && byId('changePassword')) byId('changePassword').hidden = false;
  }).catch(() => {});

  byId('changePassword')?.addEventListener('click', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'ownPasswordTitle');
    dialog.innerHTML = `<h2 id="ownPasswordTitle">เปลี่ยนรหัสผ่านของฉัน</h2>
      <form class="stack">
        <p class="form-error" role="alert" hidden></p>
        <label>รหัสผ่านปัจจุบัน<input class="input" type="password" name="currentPassword" autocomplete="current-password" required></label>
        <label>รหัสผ่านใหม่ อย่างน้อย 10 ตัว<input class="input" type="password" name="newPassword" autocomplete="new-password" minlength="10" required></label>
        <label>พิมพ์รหัสผ่านใหม่อีกครั้ง<input class="input" type="password" name="repeat" autocomplete="new-password" required></label>
        <div class="row-actions"><button class="btn btn-primary">เปลี่ยนรหัสผ่าน</button><button class="btn" type="button" data-close>ยกเลิก</button></div>
      </form>`;
    const form = dialog.querySelector('form'), error = dialog.querySelector('.form-error');
    const fail = (message) => { error.textContent = message; error.hidden = false; };
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => dialog.remove());
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const { currentPassword, newPassword, repeat } = Object.fromEntries(new FormData(form));
      if (newPassword !== repeat) return fail('รหัสผ่านใหม่สองช่องไม่ตรงกัน');
      const button = form.querySelector('.btn-primary');
      button.disabled = true;
      try {
        const response = await fetch('/api/account/password', {
          method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword, newPassword })
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) return fail(data?.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาลองใหม่');
        form.innerHTML = '<p role="status">เปลี่ยนแล้ว ครั้งหน้าให้ใช้รหัสใหม่ เครื่องอื่นที่เปิดบัญชีนี้ค้างไว้ถูกออกจากระบบแล้ว</p><div class="row-actions"><button class="btn btn-primary" formmethod="dialog" type="button">ปิด</button></div>';
        form.querySelector('button').addEventListener('click', () => dialog.close());
        form.querySelector('button').focus();
      } catch {
        fail('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ไม่แน่ใจว่าเปลี่ยนแล้วหรือยัง ลองเข้าระบบด้วยรหัสใหม่ดูก่อน');
      } finally {
        button.disabled = false;
      }
    });
    document.body.append(dialog);
    dialog.showModal();
  });
})();
