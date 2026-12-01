-- ============================================================
-- 020_nhatky.sql — Nhật ký thao tác quản trị
-- FiTop Retreat · 30/11/2026 · chạy trên dự án `fitop-retreat`
--
-- Vì sao cần: mã truy cập quản trị cho xem doanh thu và xác nhận
-- thanh toán. Hôm nay nếu một đơn bị đổi trạng thái sai thì không
-- có chỗ nào truy ra ai đổi, đổi lúc nào, đổi từ gì sang gì.
--
-- An toàn khi chạy lại nhiều lần. Không xoá, không sửa dữ liệu đã có.
-- ============================================================

create table if not exists public.nhat_ky_quan_tri (
  id          bigserial primary key,
  khi         timestamptz not null default now(),
  ai          text        not null,          -- email người thao tác
  cach        text,                          -- 'passcode' hoặc 'supabase'
  hanh_dong   text        not null,          -- xac_nhan_thanh_toan, doi_buoc, duyet_can...
  bang        text,                          -- orders | leads | can_ky_gui
  doi_tuong   text,                          -- mã đơn, id lead, id căn
  truoc       jsonb,                         -- giá trị trước khi sửa
  sau         jsonb,                         -- giá trị sau khi sửa
  chi_tiet    jsonb
);

comment on table public.nhat_ky_quan_tri is
  'Ghi lại mọi thao tác ghi của người có quyền quản trị. Chỉ thêm, không sửa, không xoá.';

create index if not exists nhat_ky_khi_idx
  on public.nhat_ky_quan_tri (khi desc);
create index if not exists nhat_ky_doi_tuong_idx
  on public.nhat_ky_quan_tri (bang, doi_tuong);
create index if not exists nhat_ky_ai_idx
  on public.nhat_ky_quan_tri (ai, khi desc);

-- ------------------------------------------------------------
-- Quyền: chỉ nhân sự đọc được. Việc ghi đi qua service_role nên
-- không cần chính sách insert — service_role vượt RLS.
-- Cố tình KHÔNG có chính sách update hay delete: nhật ký mà sửa
-- được thì không còn là nhật ký.
-- ------------------------------------------------------------
alter table public.nhat_ky_quan_tri enable row level security;

drop policy if exists nhat_ky_doc on public.nhat_ky_quan_tri;
create policy nhat_ky_doc on public.nhat_ky_quan_tri
  for select using (public.is_staff());

-- ------------------------------------------------------------
-- Chặn sửa và xoá ở tầng cơ sở dữ liệu, kể cả khi gọi bằng
-- service_role. Chỉ còn cách tắt trigger mới sửa được — và việc
-- tắt trigger thì không xảy ra do nhầm tay.
-- ------------------------------------------------------------
create or replace function public.nhat_ky_chi_them()
returns trigger language plpgsql as $$
begin
  raise exception 'Nhật ký quản trị chỉ được thêm, không được %.', tg_op;
end $$;

drop trigger if exists nhat_ky_chi_them_trg on public.nhat_ky_quan_tri;
create trigger nhat_ky_chi_them_trg
  before update or delete on public.nhat_ky_quan_tri
  for each row execute function public.nhat_ky_chi_them();

-- Muốn dọn bản ghi quá cũ thì làm tay trong SQL editor, ba câu:
--   alter table public.nhat_ky_quan_tri disable trigger nhat_ky_chi_them_trg;
--   delete from public.nhat_ky_quan_tri where khi < now() - interval '400 days';
--   alter table public.nhat_ky_quan_tri enable  trigger nhat_ky_chi_them_trg;
-- Cố ý không viết sẵn thành hàm: xoá nhật ký phải là việc có người quyết định,
-- không phải một nút bấm nhầm được.

-- ------------------------------------------------------------
-- Kiểm nhanh sau khi chạy
-- ------------------------------------------------------------
select
  (select count(*) from information_schema.tables
     where table_schema='public' and table_name='nhat_ky_quan_tri')      as co_bang,
  (select count(*) from pg_indexes
     where schemaname='public' and tablename='nhat_ky_quan_tri')          as so_chi_muc,
  (select count(*) from pg_trigger where tgname='nhat_ky_chi_them_trg')   as co_chot_chan,
  (select count(*) from pg_policies
     where schemaname='public' and tablename='nhat_ky_quan_tri')          as so_chinh_sach;
