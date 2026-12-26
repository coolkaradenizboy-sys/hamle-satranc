// Biten süreli maçın puanını verir. Supabase Edge Function olarak çalışır (adı: puan).
// Hamleleri baştan oynatır: kural dışı hamle yapan ya da olmayan bir sonucu bildiren taraf kaybetmiş sayılır.
// Giriş yapmış herhangi bir oyuncu isteyebilir, istek sonucu etkilemez: maç kaydı sunucudan okunur ve yalnızca bir kez işlenir.
import Motor from './motor.mjs';

// beyazın puanı: 1, 0.5 ya da 0
export function sonuc(h, son) {
  const M = Motor(); M.yukle();
  for (let i = 0; i < h.length; i++) { const m = M.bul(h[i]); if (!m) return i % 2 ? 1 : 0; M.yap(m); }
  const sonOynayan = (h.length - 1) % 2;
  if (son.s === 'pes' || son.s === 'anlasma') return son.k;
  if (son.s === 'sure') { const c = h.length % 2; for (let s = 0; s < 120; s++) { const p = s & 136 ? 0 : M.tahta[s]; if (p && p >> 3 !== c && (p & 7) !== 6) return c; } return 0.5; }
  if (M.sonuc() !== son.s) return sonOynayan ? 1 : 0;
  return son.s === 'mat' ? (sonOynayan ? 0 : 1) : 0.5;
}
// s: { rpc(ad, veri) }
export async function islem(q, s) {
  if (!q || !/^[A-Z0-9]{4}$/.test(q.kod) || !Number.isInteger(q.no) || q.no < 0 || q.no > 1e6) return [400, { hata: 'is' }];
  const m = await s.rpc('mac_al', { p_kod: q.kod, p_no: q.no });
  if (!m) return [200, { islendi: false }];
  return [200, { islendi: await s.rpc('mac_puanla', { p_id: m.id, p_k: sonuc(m.h, m.son) }) }];
}

if (globalThis.Deno?.serve) {
  const izin = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Content-Type': 'application/json' };
  const url = Deno.env.get('SUPABASE_URL'), k = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
  const s = { rpc: async (ad, v) => { const r = await fetch(url + '/rest/v1/rpc/' + ad, { method: 'POST', headers: { apikey: k, 'Content-Type': 'application/json', ...(k.startsWith('eyJ') ? { Authorization: 'Bearer ' + k } : {}) }, body: JSON.stringify(v) }), t = await r.text(); if (!r.ok) throw new Error('sunucu ' + r.status); return t ? JSON.parse(t) : null; } };
  const girisli = async r => { const j = r.headers.get('authorization') || ''; return j.length > 50 && (await fetch(url + '/auth/v1/user', { headers: { apikey: k, Authorization: j } })).ok; };
  Deno.serve(async r => {
    if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: izin });
    let c = [400, { hata: 'is' }];
    try {
      if (r.method === 'GET') c = [200, { durum: await s.rpc('mac_al', { p_kod: '----', p_no: 0 }) === null && sonuc(['f2f3', 'e7e5', 'g2g4', 'd8h4'], { s: 'mat' }) === 0 ? 'iyi' : 'bozuk' }]; // sağlık kontrolü
      else if (!await girisli(r)) c = [401, { hata: 'giris' }];
      else { const t = await r.text(); if (r.method === 'POST' && t.length < 200) c = await islem(JSON.parse(t), s); }
    } catch (e) { console.error(e.message); c = [500, { hata: 'sunucu' }]; }
    return new Response(JSON.stringify(c[1]), { status: c[0], headers: izin });
  });
}
