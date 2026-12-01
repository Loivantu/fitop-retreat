// GET /api/nhat-ky   — đọc nhật ký thao tác quản trị. Chỉ admin/staff.
//
//   ?limit=100            số dòng, tối đa 500
//   ?ai=email             lọc theo người thao tác
//   ?bang=orders|leads|can_ky_gui
//   ?doi_tuong=FT12345    lọc theo một đơn / một lead / một căn
//   ?tu=2026-11-01        từ ngày (YYYY-MM-DD)
//
// Không có đường nào để sửa hay xoá — cố ý. Bảng đã chặn ở tầng cơ sở dữ liệu,
// ở đây chặn thêm lần nữa bằng cách không viết hàm ghi.
import { admin, json } from './_lib/supabase.js';
import { requireAdmin } from './_lib/adminauth.js';

export default async (req) => {
  if (req.method !== 'GET') return json(405, { error: 'method_not_allowed' });

  const sb = admin();
  const g = await requireAdmin(req, sb);
  if (!g.ok) return json(g.status, { error: g.error });

  const u = new URL(req.url);
  const n = Math.min(Math.max(parseInt(u.searchParams.get('limit') || '100', 10) || 100, 1), 500);

  let q = sb.from('nhat_ky_quan_tri')
    .select('id, khi, ai, cach, hanh_dong, bang, doi_tuong, truoc, sau, chi_tiet')
    .order('khi', { ascending: false })
    .limit(n);

  const ai = (u.searchParams.get('ai') || '').trim();
  const bang = (u.searchParams.get('bang') || '').trim();
  const dt = (u.searchParams.get('doi_tuong') || '').trim();
  const tu = (u.searchParams.get('tu') || '').trim();

  if (ai) q = q.eq('ai', ai);
  if (bang) q = q.eq('bang', bang);
  if (dt) q = q.eq('doi_tuong', dt);
  if (/^\d{4}-\d{2}-\d{2}$/.test(tu)) q = q.gte('khi', tu + 'T00:00:00Z');

  const { data, error } = await q;
  if (error) {
    // Bảng chưa tạo thì nói rõ ra, đừng trả 500 trống khiến phải đi mò.
    if (/relation .* does not exist/i.test(error.message || '')) {
      return json(503, { error: 'chua_chay_020_nhatky_sql' });
    }
    return json(500, { error: 'loi_doc', detail: error.message });
  }

  return json(200, { ok: true, so_dong: (data || []).length, items: data || [] });
};

export const config = { path: '/api/nhat-ky' };
