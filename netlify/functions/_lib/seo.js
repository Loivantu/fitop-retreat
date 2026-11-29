// Tiện ích SEO dùng chung cho sitemap, trang chi tiết căn, IndexNow.
export const SITE = 'https://fitop.com.vn';

// Khoá IndexNow — phải khớp file public/<key>.txt
export const INDEXNOW_KEY = '23e6b1be5798d7dc8bbf0ec3eb279a32';

// Thông tin doanh nghiệp (NAP) — đồng bộ với footer web, dùng cho schema.
export const BIZ = {
  legalName: 'CÔNG TY TNHH TƯ VẤN & DỊCH VỤ FITOP',
  name: 'FiTop Retreat',
  taxId: '0317740194',
  phone: '+84937116819',
  zalo: 'https://zalo.me/0937116819',
  logo: SITE + '/logo-fitop.png',
  street: 'Lầu 5, số 15 Trần Khắc Chân',
  ward: 'Phường Tân Định',
  city: 'Thành phố Hồ Chí Minh',
  country: 'VN',
};

// Bỏ dấu tiếng Việt → slug a-z0-9, nối gạch ngang.
export function slugify(s) {
  return String(s == null ? '' : s)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60).replace(/-+$/g, '');
}

// Đường dẫn trang chi tiết căn: /can/kg-9f3a2c-ten-can
export function canPath(ma, ten) {
  const m = String(ma || '').toLowerCase();
  const s = slugify(ten);
  return s ? `/can/${m}-${s}` : `/can/${m}`;
}
export function canUrl(ma, ten) { return SITE + canPath(ma, ten); }

// Lấy lại mã KG-XXXXXX từ slug trong URL (vd "kg-9f3a2c-ten" → "KG-9F3A2C")
export function maFromSlug(slug) {
  const m = /(kg-[0-9a-f]{6})/i.exec(String(slug || ''));
  return m ? m[1].toUpperCase() : null;
}

// Escape cho nội dung nhúng trong HTML.
export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Gửi URL cho IndexNow (Bing/Yandex...) — không chặn luồng nếu lỗi.
export async function pingIndexNow(urls) {
  const list = (Array.isArray(urls) ? urls : [urls]).filter(Boolean);
  if (!list.length) return { ok: false, skipped: 'no_url' };
  try {
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'fitop.com.vn',
        key: INDEXNOW_KEY,
        keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
        urlList: list,
      }),
    });
    return { ok: r.ok, status: r.status };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
