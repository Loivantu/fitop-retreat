// GET /can/<ma>-<slug> — trang chi tiết một căn ĐÃ DUYỆT, render server-side.
// Mỗi căn = một URL được index, có meta + OG + JSON-LD Product + breadcrumb.
// Ẩn địa chỉ chi tiết & liên hệ chủ nhà; khách liên hệ FiTop.
import { admin } from './_lib/supabase.js';
import { SITE, BIZ, canUrl, maFromSlug, esc } from './_lib/seo.js';

const BUCKET = 'can-anh';
const imgUrl = (p) => `${process.env.SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${p}`;
const LOAI_TEN = { can_ho: 'Căn hộ', homestay: 'Homestay', hotel: 'Khách sạn', villa: 'Villa', nha_nguyen_can: 'Nhà nguyên căn', khac: 'Lưu trú' };
const DV = { dem: 'đ/đêm', thang: 'đ/tháng', ban: 'đ' };
const fmt = (n) => Number(n).toLocaleString('vi-VN');

function page404() {
  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Không tìm thấy căn — FiTop Retreat</title>
<style>body{font-family:system-ui,sans-serif;background:#16202E;color:#fff;display:grid;place-items:center;height:100vh;margin:0;text-align:center}a{color:#E3C77A}</style>
</head><body><div><h1>Không tìm thấy căn này</h1><p>Căn có thể đã ngừng khai thác hoặc chưa được duyệt.</p>
<p><a href="/can-ho">← Xem các căn đang khai thác</a></p></div></body></html>`;
  return new Response(html, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

export default async (req) => {
  const slug = decodeURIComponent(new URL(req.url).pathname.replace(/^\/can\//, ''));
  const ma = maFromSlug(slug);
  if (!ma) return page404();

  const sb = admin();
  const { data: r, error } = await sb.from('can_ky_gui')
    .select('ma, ten, loai, tinh, so_phong, dien_tich, gia, gia_don_vi, mo_ta, tien_ich, anh, created_at')
    .eq('ma', ma).eq('trang_thai', 'da_duyet').maybeSingle();
  if (error || !r) return page404();

  const loaiTen = LOAI_TEN[r.loai] || 'Lưu trú';
  const anh = (r.anh || []).map(imgUrl);
  const og = anh[0] || BIZ.logo;
  const canonical = canUrl(r.ma, r.ten);
  const giaTxt = r.gia ? `${fmt(r.gia)} ${DV[r.gia_don_vi] || ''}` : 'Liên hệ';
  const facts = [r.so_phong ? `${r.so_phong} phòng` : '', r.dien_tich ? `${r.dien_tich} m²` : '', r.tinh || ''].filter(Boolean).join(' · ');
  const title = `${r.ten} — ${loaiTen}${r.tinh ? ' ' + r.tinh : ''} | FiTop Retreat`;
  const descBase = r.mo_ta ? r.mo_ta.replace(/\s+/g, ' ').slice(0, 155)
    : `${loaiTen} ${r.ten}${r.tinh ? ' tại ' + r.tinh : ''}${facts ? ' — ' + facts : ''}. Do FiTop Retreat quản lý & khai thác. Liên hệ để thuê hoặc hợp tác.`;

  // JSON-LD: Product + Offer + Breadcrumb
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: r.ten,
        description: descBase,
        image: anh.length ? anh : [BIZ.logo],
        category: loaiTen,
        brand: { '@type': 'Organization', name: BIZ.name },
        url: canonical,
        ...(r.gia ? {
          offers: {
            '@type': 'Offer', price: Math.round(r.gia), priceCurrency: 'VND',
            availability: 'https://schema.org/InStock', url: canonical,
            seller: { '@type': 'Organization', name: BIZ.name },
          },
        } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: SITE + '/' },
          { '@type': 'ListItem', position: 2, name: 'Căn đang khai thác', item: SITE + '/can-ho' },
          { '@type': 'ListItem', position: 3, name: r.ten, item: canonical },
        ],
      },
    ],
  };

  const gallery = anh.length
    ? `<div class="gal">${anh.map((u, i) => `<img src="${esc(u)}" alt="${esc(r.ten)} — ảnh ${i + 1}" loading="${i ? 'lazy' : 'eager'}">`).join('')}</div>`
    : '';
  const tis = (r.tien_ich || []).length
    ? `<div class="tis">${r.tien_ich.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : '';

  const html = `<!DOCTYPE html>
<html lang="vi"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-WRFRYW6S9B"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-WRFRYW6S9B');document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a'):null;if(!a||!a.href)return;if(/zalo\\.me|^tel:/i.test(a.href)){gtag('event','contact',{method:/^tel:/i.test(a.href)?'call':'zalo'});}},true);</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(descBase)}">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/png" href="/favicon.png">
<meta property="og:type" content="product"><meta property="og:title" content="${esc(r.ten)} — ${esc(loaiTen)}">
<meta property="og:description" content="${esc(descBase)}"><meta property="og:image" content="${esc(og)}">
<meta property="og:url" content="${canonical}"><meta property="og:site_name" content="FiTop Retreat">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700&family=Lora:wght@500&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
:root{--navy:#16202E;--gold:#C69A3A;--gold-dk:#8C6A1E;--gold-bg:#FBF3E2;--sand:#F7F4EE;--ink:#1A1F26;--ink-2:#56606C;--ink-3:#8A929C;--line:#E2DED6}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Be Vietnam Pro',system-ui,sans-serif;color:var(--ink);background:var(--sand);line-height:1.6}
a{color:inherit;text-decoration:none}h1{font-family:'Lora',serif}
.nav{background:rgba(22,32,46,.97);border-bottom:1px solid rgba(198,154,58,.2)}
.nav-in{max-width:980px;margin:0 auto;padding:13px 22px;display:flex;align-items:center;gap:16px}
.logo{display:flex;align-items:center;gap:5px;font-size:20px;font-weight:700;color:#fff}.logo span{color:var(--gold);font-weight:300}.logo img{width:28px;border-radius:6px;background:#fff;padding:2px}
.nav a.l{margin-left:auto;font-size:14px;color:#B9C2CC}
.wrap{max-width:980px;margin:0 auto;padding:0 22px}
.crumb{font-size:13px;color:var(--ink-3);padding:14px 0}.crumb a:hover{color:var(--gold-dk)}
.gal{display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;border-radius:14px;overflow:hidden;margin-bottom:22px}
.gal img{width:100%;height:100%;object-fit:cover;display:block;aspect-ratio:4/3}
.gal img:first-child{grid-row:span 2;aspect-ratio:auto;height:100%}
@media(max-width:640px){.gal{grid-template-columns:1fr 1fr}.gal img:first-child{grid-column:span 2;grid-row:auto}}
.head{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start;margin-bottom:14px}
.badge{display:inline-block;background:var(--gold-bg);color:var(--gold-dk);font-size:12px;font-weight:700;padding:4px 11px;border-radius:20px}
h1{font-size:26px;color:var(--navy);margin:8px 0 4px}.loc{color:var(--ink-3);font-size:14px}
.gia{font-family:'Lora',serif;font-size:26px;color:var(--gold-dk);font-weight:600;white-space:nowrap}
.facts{display:flex;gap:18px;flex-wrap:wrap;font-size:14px;color:var(--ink-2);border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:14px 0;margin:16px 0}
.mota{font-size:15px;white-space:pre-wrap;margin-bottom:18px}
.tis{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px}.tis span{font-size:13px;background:#fff;border:1px solid var(--line);padding:6px 12px;border-radius:20px;color:var(--ink-2)}
.cta{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:30px}.cta a{flex:1;min-width:170px;text-align:center;padding:14px;border-radius:10px;font-weight:600}
.cta .z{background:var(--gold);color:#16202E}.cta .c{background:var(--navy);color:#fff}
footer{background:#0F1722;color:#9AA4AE;padding:26px 0;font-size:13px;text-align:center;margin-top:20px}footer a{color:#E3C77A}
</style></head>
<body>
<nav class="nav"><div class="nav-in"><a class="logo" href="/"><img src="/logo-fitop.png" alt="FiTop">FiTop<span>Retreat</span></a><a class="l" href="/can-ho">← Tất cả căn</a></div></nav>
<div class="wrap">
  <div class="crumb"><a href="/">Trang chủ</a> › <a href="/can-ho">Căn đang khai thác</a> › ${esc(r.ten)}</div>
  ${gallery}
  <div class="head">
    <div><span class="badge">${esc(loaiTen)}</span><h1>${esc(r.ten)}</h1>${r.tinh ? `<div class="loc">📍 ${esc(r.tinh)}</div>` : ''}</div>
    <div class="gia">${esc(giaTxt)}</div>
  </div>
  ${facts ? `<div class="facts">${[r.so_phong ? `🛏 ${r.so_phong} phòng` : '', r.dien_tich ? `📐 ${r.dien_tich} m²` : '', r.tinh ? `📍 ${esc(r.tinh)}` : ''].filter(Boolean).map((f) => `<span>${f}</span>`).join('')}</div>` : ''}
  ${r.mo_ta ? `<div class="mota">${esc(r.mo_ta)}</div>` : ''}
  ${tis}
  <div class="cta">
    <a class="z" href="${esc(BIZ.zalo)}" target="_blank" rel="noopener">💬 Liên hệ FiTop qua Zalo</a>
    <a class="c" href="tel:0937116819">📞 Gọi 0937 116 819</a>
  </div>
  <p style="font-size:12px;color:var(--ink-3);margin-bottom:26px">Mã căn: ${esc(r.ma)} · Căn do FiTop Retreat quản lý &amp; khai thác. Liên hệ FiTop để được tư vấn, đặt phòng hoặc hợp tác khai thác.</p>
</div>
<footer><div class="wrap">FiTop Retreat · Quản lý &amp; bán phòng villa / homestay / căn hộ · <a href="https://zalo.me/0937116819" target="_blank" rel="noopener">Zalo 0937 116 819</a> · <a href="/dang-ky-can">Ký gửi căn của bạn</a></div></footer>
</body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=600',
    },
  });
};

export const config = { path: '/can/:slug' };
