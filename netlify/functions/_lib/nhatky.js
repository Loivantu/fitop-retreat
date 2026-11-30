// Ghi nhật ký thao tác quản trị.
//
// Nguyên tắc: ghi nhật ký KHÔNG BAO GIỜ được làm hỏng việc chính. Nếu bảng
// chưa tạo, mạng chập hay Supabase bận, hàm này nuốt lỗi và trả về false —
// đơn hàng vẫn được xác nhận, lead vẫn được đổi bước. Mất một dòng nhật ký
// còn hơn mất một đơn.
//
// Bảng chỉ cho thêm; chốt chặn nằm ở tầng cơ sở dữ liệu (020_nhatky.sql).

/**
 * @param {import('@supabase/supabase-js').SupabaseClient} sb  client service_role
 * @param {object} g   kết quả requireAdmin() — lấy email và cách đăng nhập
 * @param {object} v   { hanh_dong, bang, doi_tuong, truoc, sau, chi_tiet }
 * @returns {Promise<boolean>}
 */
export async function ghiNhatKy(sb, g, v) {
  try {
    const { error } = await sb.from('nhat_ky_quan_tri').insert({
      ai: String(g?.email || 'khong_ro').slice(0, 160),
      cach: g?.by || null,
      hanh_dong: String(v.hanh_dong || '').slice(0, 60),
      bang: v.bang ? String(v.bang).slice(0, 40) : null,
      doi_tuong: v.doi_tuong != null ? String(v.doi_tuong).slice(0, 80) : null,
      truoc: v.truoc ?? null,
      sau: v.sau ?? null,
      chi_tiet: v.chi_tiet ?? null,
    });
    if (error) {
      console.error('nhatky: khong ghi duoc —', error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.error('nhatky: loi —', e.message);
    return false;
  }
}
