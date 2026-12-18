// Feed de Google de netgaming.ar (RSS) -> CSV de ChatGPT. Solo lee la tienda.
const COLUMNAS = 'item_id,title,description,url,brand,seller_name,image_url,availability,price,sale_price,condition,gtin,mpn,product_category,target_countries,store_country';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', iexcl: '¡', iquest: '¿', deg: '°', ndash: '–', mdash: '—', rdquo: '”', ldquo: '“', rsquo: '’', lsquo: '‘', hellip: '…', trade: '™', reg: '®', copy: '©', times: '×', bull: '•', middot: '·' };
const decodificar = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] !== '#') return ENT[e] ?? m;
  const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n <= 0x10ffff ? String.fromCodePoint(n) : m;
});
const unaLinea = (s) => s.replace(/\s+/g, ' ').trim();
const sinHtml = (s) => unaLinea(decodificar(s.replace(/<\/?[a-z!][^>]*>/gi, ' ')));
const cortar = (s, n) => (s.length <= n ? s : Array.from(s).slice(0, n).join('').trim());

function campos(item) {
  const c = {};
  for (const m of item.matchAll(/<(?:g:)?([a-z_]+)>([\s\S]*?)<\/(?:g:)?\1>/g)) {
    if (m[1] in c) continue;
    const v = m[2].trim();
    c[m[1]] = v.startsWith('<![CDATA[') ? v.slice(9, -3).trim() : decodificar(v);
  }
  return c;
}
function disponibilidad(v = '') {
  const k = v.toLowerCase().trim().replace(/[\s-]+/g, '_').replace(/^preorder$/, 'pre_order');
  return ['in_stock', 'out_of_stock', 'pre_order', 'backorder'].includes(k) ? k : 'unknown';
}
const celda = (v) => (/[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);

export function convertir(xml) {
  const filas = [COLUMNAS];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const c = campos(m[1]);
    const t = (k) => unaLinea(c[k] ?? '');
    const titulo = cortar(sinHtml(c.title ?? ''), 150);
    const tipo = sinHtml(c.product_type ?? '');
    filas.push([
      t('id'), titulo, cortar(sinHtml(c.description ?? '') || titulo, 1500), t('link'), t('brand') || 'NET Gaming', 'NET Gaming',
      t('image_link'), disponibilidad(c.availability), t('price'), t('sale_price') !== t('price') ? t('sale_price') : '',
      /outlet/i.test(tipo) ? 'refurbished' : t('condition') || 'new', t('gtin'), t('mpn'), tipo, '["AR"]', 'AR',
    ].map(celda).join(','));
  }
  return filas.join('\r\n') + '\r\n';
}
