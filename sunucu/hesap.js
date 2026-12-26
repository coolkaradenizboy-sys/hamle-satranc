// Hesap açma ve şifre kurtarma. Supabase Edge Function olarak çalışır (adı: hesap).
// Oyuncudan e-posta istenmez: kullanıcı adı, şifre ve bir kez gösterilen kurtarma kodu vardır.
const HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ALAN = '@oyuncu.hamle.invalid'; // giriş sistemi e-posta biçimi ister; bu adres gerçek değildir
export const sade = ad => ad.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, h => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[h]);
export const adUygun = ad => typeof ad === 'string' && /^[A-Za-zÇĞİÖŞÜçğıöşü0-9_]{3,16}$/.test(ad);
const sifreUygun = (s, ad) => typeof s === 'string' && s.length >= 8 && new TextEncoder().encode(s).length <= 72 && sade(s) !== sade(ad);
const ozetle = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
const kodUret = () => { let k = ''; while (k.length < 16) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 248 && k.length < 16) k += HARF[x % 31]; return k; };
const kodTemiz = k => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const goster = k => k.match(/.{4}/g).join('-');

// s: { rpc(ad, veri), hesapAc(eposta, sifre), sifreYaz(id, sifre), hesapSil(id) }
export async function islem(q, ip, s) {
  if (!q || !adUygun(q.ad)) return [400, { hata: 'ad' }];
  if (!sifreUygun(q.sifre, q.ad)) return [400, { hata: 'sifre' }];
  const anahtar = sade(q.ad), yer = (await ozetle('hamle' + ip)).slice(0, 24);
  if (q.is === 'kayit') {
    if (!await s.rpc('sinir_say', { p_anahtar: 'deneme:' + yer, p_azami: 40, p_saniye: 3600 })) return [429, { hata: 'sinir' }];
    if (await s.rpc('oyuncu_bul', { p_anahtar: anahtar })) return [409, { hata: 'alinmis' }];
    if (!await s.rpc('sinir_say', { p_anahtar: 'kayit:' + yer, p_azami: 8, p_saniye: 3600 })) return [429, { hata: 'sinir' }];
    const id = await s.hesapAc(anahtar + ALAN, q.sifre), kod = kodUret();
    if (!id) return [409, { hata: 'alinmis' }];
    try { await s.rpc('oyuncu_ekle', { p_id: id, p_ad: q.ad, p_anahtar: anahtar, p_ozet: await ozetle(kod) }); }
    catch (e) { await s.hesapSil(id); throw e; }
    return [200, { kod: goster(kod) }];
  }
  if (q.is === 'kurtar') {
    if (!await s.rpc('sinir_say', { p_anahtar: 'kurtar:' + yer, p_azami: 10, p_saniye: 3600 }) || !await s.rpc('sinir_say', { p_anahtar: 'kurtar:' + anahtar, p_azami: 10, p_saniye: 3600 })) return [429, { hata: 'sinir' }];
    const o = await s.rpc('oyuncu_bul', { p_anahtar: anahtar });
    if (!o || o.ozet !== await ozetle(kodTemiz(q.kod))) return [403, { hata: 'kod' }];
    const kod = kodUret();
    await s.sifreYaz(o.id, q.sifre);
    await s.rpc('oyuncu_ozet', { p_id: o.id, p_ozet: await ozetle(kod) });
    return [200, { kod: goster(kod) }];
  }
  return [400, { hata: 'is' }];
}

export function supabase(url, k) {
  const b = { apikey: k, 'Content-Type': 'application/json', ...(k.startsWith('eyJ') ? { Authorization: 'Bearer ' + k } : {}) };
  const iste = async (y, m, v) => { const r = await fetch(url + y, { method: m, headers: b, body: v && JSON.stringify(v) }), t = await r.text(); return { ok: r.ok, durum: r.status, d: t ? JSON.parse(t) : null }; };
  const sart = r => { if (!r.ok) throw new Error('sunucu ' + r.durum); return r.d; };
  return {
    rpc: async (ad, v) => sart(await iste('/rest/v1/rpc/' + ad, 'POST', v)),
    hesapAc: async (email, password) => { const r = await iste('/auth/v1/admin/users', 'POST', { email, password, email_confirm: true }); return r.durum === 422 ? null : sart(r).id; },
    sifreYaz: async (id, password) => sart(await iste('/auth/v1/admin/users/' + id, 'PUT', { password })),
    hesapSil: async id => sart(await iste('/auth/v1/admin/users/' + id, 'DELETE')),
    saglik: async () => sart(await iste('/rest/v1/rpc/oyuncu_bul', 'POST', { p_anahtar: '-' })) === null && sart(await iste('/auth/v1/admin/users?per_page=1', 'GET')) !== null,
  };
}

if (globalThis.Deno?.serve) {
  const izin = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Content-Type': 'application/json' };
  const anahtar = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
  const s = supabase(Deno.env.get('SUPABASE_URL'), anahtar);
  Deno.serve(async r => {
    if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: izin });
    let c = [400, { hata: 'is' }];
    try {
      if (r.method === 'GET') c = [200, { durum: await s.saglik() ? 'iyi' : 'bozuk' }]; // sağlık kontrolü: veri tabanına ve hesap sistemine ulaşıyor mu
      else { const t = await r.text(); if (r.method === 'POST' && t.length < 2000) c = await islem(JSON.parse(t), (r.headers.get('x-forwarded-for') || '').split(',')[0].trim(), s); }
    } catch (e) { console.error(e.message); c = [500, { hata: 'sunucu' }]; }
    return new Response(JSON.stringify(c[1]), { status: c[0], headers: izin });
  });
}
