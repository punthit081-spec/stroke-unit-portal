import { LESSONS } from '../content';

const ROLES = [
  { name: 'Incharge', does: 'รับ order ดูงานที่เลยเวลา ยืนยันงาน และส่งลิงก์ให้ทีม', where: 'เข้าสู่ระบบด้วยบัญชีของตัวเอง' },
  { name: 'Member', does: 'ดูงานเรียงตามเวลา ติ๊ก และบันทึกผลจากมือถือ', where: 'เปิดลิงก์ที่ Incharge ส่งให้ ไม่ต้องมีบัญชี' },
  { name: 'ผู้ดูแลระบบ', does: 'สร้างบัญชี ตั้งรหัสใหม่ และปิดลิงก์ที่ส่งผิดคน', where: 'เมนูผู้ดูแลระบบหลังเข้าสู่ระบบ' }
];

export function Start() {
  return (
    <div className="start">
      <div>
        <h2>แต่ละคนเริ่มตรงไหน</h2>
        <dl className="roles">{ROLES.map(({ name, does, where }) => <div key={name}><dt>{name}</dt><dd>{does}<small>{where}</small></dd></div>)}</dl>
        <a className="btn btn-primary" href="#login">เข้าสู่ระบบ</a>
      </div>
      <div>
        <h2>บทเรียนที่เปิดให้คนในวอร์ด</h2>
        <ul className="lessons">{LESSONS.map(({ id, title, href }) => <li key={id}><a href={href}>{title}</a></li>)}<li><a href="/learning/cases/">ฝึกเคส</a></li></ul>
        <p className="source">ต้องเข้าสู่ระบบก่อน ถ้าเพิ่งย้ายมาและยังไม่มีบัญชี ให้ขอจากผู้ดูแลระบบของวอร์ด</p>
      </div>
    </div>
  );
}
