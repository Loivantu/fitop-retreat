// GET /sitemap.xml — sơ đồ trang tự cập nhật.
// Gồm các trang tĩnh công khai + mọi căn đã duyệt (mỗi căn một URL chi tiết).
// Thêm/duyệt căn mới là sitemap tự có, không phải sửa tay.
import { admin } from './_lib/supabase.js';
import { SITE, canPath } from './_lib/seo.js';

const STATIC = [
  { loc: '/', priority: '1.0', changefreq: 'weekly' },
  { loc: '/villa', priority: '0.9', changefreq: 'weekly' },
  { loc: '/can-ho', priority: '0.9', changefreq: 'daily' },
  { loc: '/blog', priority: '0.7', changefreq: 'weekly' },
  { loc: '/mau', priority: '0.6', changefreq: 'monthly' },
  { loc: '/mo-hinh', priority: '0.8', changefreq: 'monthly' },
  { loc: '/mo-hinh/nha-hang', priority: '0.7', changefreq: 'monthly' },
  { loc: '/mo-hinh/food-hall', priority: '0.7', changefreq: 'monthly' },
  { loc: '/mo-hinh/khach-san', priority: '0.7', changefreq: 'monthly' },
  { loc: '/mo-hinh/resort', priority: '0.7', changefreq: 'monthly' },
];

const tag = (u) =>
  `  <url>\n    <loc>${u.loc}</loc>\n` +
  (u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : '') +
  (u.changefreq ? `    <changefreq>${u.changefreq}</changefreq>\n` : '') +
  (u.priority ? `    <priority>${u.priority}</priority>\n` : '') +
  `  </url>\n`;

export default async () => {
  const urls = STATIC.map((s) => ({ loc: SITE + s.loc, priority: s.priority, changefreq: s.changefreq }));

  try {
    const sb = admin();
    const { data } = await sb.from('can_ky_gui')
      .select('ma, ten, duyet_at, created_at')
      .eq('trang_thai', 'da_duyet')
      .order('created_at', { ascending: false })
      .limit(5000);
    (data || []).forEach((r) => {
      const d = r.duyet_at || r.created_at;
      urls.push({
        loc: SITE + canPath(r.ma, r.ten),
        lastmod: d ? new Date(d).toISOString().slice(0, 10) : undefined,
        changefreq: 'weekly',
        priority: '0.7',
      });
    });
  } catch (e) {
    console.error('sitemap: loi doc can —', e.message); // vẫn trả sitemap trang tĩnh
  }

  // Bài blog — đọc manifest public/blog-posts.json (tự cập nhật khi thêm bài)
  try {
    const res = await fetch(`${SITE}/blog-posts.json`, { headers: { 'cache-control': 'no-cache' } });
    if (res.ok) {
      const j = await res.json();
      (j.posts || []).forEach((p) => {
        if (!p.slug) return;
        urls.push({
          loc: `${SITE}/blog/${p.slug}`,
          lastmod: p.date || undefined,
          changefreq: 'monthly',
          priority: '0.6',
        });
      });
    }
  } catch (e) {
    console.error('sitemap: loi doc blog —', e.message);
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(tag).join('') +
    `</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};

export const config = { path: '/sitemap.xml' };
