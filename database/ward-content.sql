-- เนื้อหาหน้า "ข้อมูลหอ" (ward.html) รันครั้งเดียวใน Supabase SQL Editor
-- เพิ่มของใหม่อย่างเดียว ไม่แตะตาราง orders, users, share_tokens, order_presets

-- หนึ่งแถวต่อหนึ่งหมวด เช่น kpi, documents, team
create table public.ward_content (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text not null
);

-- เปิด RLS โดยไม่มี policy: คีย์ทั่วไปอ่านและเขียนไม่ได้ ใช้ได้เฉพาะเซิร์ฟเวอร์ของ portal
alter table public.ward_content enable row level security;
revoke all on table public.ward_content from anon, authenticated;
grant all on table public.ward_content to service_role;

-- ที่เก็บรูปแบบไม่สาธารณะ รับเฉพาะรูป ไม่เกิน 8 MB ต่อไฟล์
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ward-media', 'ward-media', false, 8388608, array['image/jpeg', 'image/png', 'image/webp']);
