// Hesap: kayıt, giriş, şifre kurtarma, ilerlemeyi ve online odaları sunucuda tutma.
// Oyun kodu (uygulama.js) veriye window.claude.use('db') ile ulaşır; Claude dışında bu dosya aynı kapıyı kendi sunucumuza açar.
(() => {
const A = window.HAMLE_AYAR || {};
if (!A.url || !A.anahtar) return; // sunucu ayarlanmadıysa oyun hesapsız çalışır
const YER = 'hamle-oturum', bekle = t => new Promise(r => setTimeout(r, t));
const kacis = s => String(s).replace(/[&<>"']/g, h => '&#' + h.charCodeAt(0) + ';');
const sade = ad => ad.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, h => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[h]);

/* ---------- oturum ---------- */
const oku = () => { try { const o = JSON.parse(localStorage.getItem(YER)); return o?.id && o.y ? o : null; } catch (e) { return null; } };
let O = oku();
const sakla = o => { O = o; try { o ? localStorage.setItem(YER, JSON.stringify(o)) : localStorage.removeItem(YER); } catch (e) {} };
const gonder = async (yol, veri, jeton) => {
  let r; try { r = await fetch(A.url + yol, { method: 'POST', headers: { apikey: A.anahtar, 'Content-Type': 'application/json', ...(jeton ? { Authorization: 'Bearer ' + jeton } : {}) }, body: JSON.stringify(veri || {}), signal: AbortSignal.timeout(15000) }); }
  catch (e) { throw { hata: 'ag' }; }
  const m = await r.text(); let d = null; try { d = m ? JSON.parse(m) : null; } catch (e) {}
  return { ok: r.ok, durum: r.status, d };
};
const oturumYaz = (d, ad) => sakla({ ...(O?.id === d.user.id ? { puan: O.puan } : {}), id: d.user.id, ad, a: d.access_token, y: d.refresh_token, son: Date.now() + d.expires_in * 1000 });
// süresi dolmak üzereyse yeniler; iki sekme aynı anda yenilemesin diye sırayla
const kilitli = f => navigator.locks ? navigator.locks.request('hamle-oturum', f) : f();
async function jeton(zorla) {
  if (O && !zorla && O.son - Date.now() > 60000) return O.a;
  return kilitli(async () => {
    const s = oku(); if (!s) { if (O) bitti(); throw { hata: 'giris' }; }
    if (s.a !== O?.a && s.son - Date.now() > 60000) { O = s; return O.a; }
    const r = await gonder('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.y });
    if (r.ok) { oturumYaz(r.d, s.ad); return O.a; }
    if (r.durum >= 400 && r.durum < 500 && r.durum !== 429) { bitti(); throw { hata: 'giris' }; }
    throw { hata: 'ag' };
  });
}
const bitti = () => { sakla(null); mod = 'giris'; uyari = 'Oturumun kapandı, tekrar giriş yap.'; window.HAMLE?.hesap(true); };
async function cagir(is, veri) {
  let r = await gonder('/rest/v1/rpc/' + is, veri, await jeton());
  if (r.durum === 401) r = await gonder('/rest/v1/rpc/' + is, veri, await jeton(true));
  if (r.ok) return r.d;
  const h = r.d?.message, m = { sinir: 'Çok sık oda kurdun, biraz sonra tekrar dene.', dolu: 'Bu oda kodu dolu, tekrar dene.', yok: 'Bu oda kapanmış.', sure: 'Bu süre seçilemiyor.', sira: 'Maç bu arada değişti.' }[h];
  throw { hata: h || 'ag', mesaj: m };
}

/* ---------- oyunun beklediği veri kapısı ---------- */
const goruntu = (id, v) => ({ id, exists: !!v, data: () => v ? structuredClone(v) : undefined, metadata: { fromCache: false, hasPendingWrites: false } });
// belli aralıkla bakar, sekme öne gelince beklemeden bakar
function izle(is, ara) {
  let dur = 0, z = 0, mesgul = 0;
  const tur = async () => { if (dur || mesgul) return; clearTimeout(z); mesgul = 1; let son = 0; try { son = await is() === false; } catch (e) { son = e?.hata === 'giris'; } mesgul = 0; if (!dur && !son) z = setTimeout(tur, ara()); };
  const gel = () => { if (!document.hidden) tur(); }; document.addEventListener('visibilitychange', gel); tur();
  return () => { dur = 1; clearTimeout(z); document.removeEventListener('visibilitychange', gel); };
}
const ilerleme = tur => ({
  id: tur, get: async () => goruntu(tur, await cagir('ilerleme_oku', { p_tur: tur })), set: v => cagir('ilerleme_yaz', { p_tur: tur, p_veri: v }),
  onSnapshot(f) { return izle(async () => f(goruntu(tur, await cagir('ilerleme_oku', { p_tur: tur }))), () => document.hidden ? 6e5 : 9e4); },
});
function oda(kod) {
  let son = null, ver = null, degisti = Date.now(), ist = {};
  // biten süreli maçın puanını sunucuya hesaplatır; sonuç odanın kaydına yazılır
  const puanIste = async () => {
    const v = son; if (v?.durum !== 'bitti' || !v.sure || v.fb !== null || v.h.length < 2) return;
    if (ist.no !== v.no) ist = { no: v.no, n: 0, t: 0 }; if (ist.n > 4 || Date.now() - ist.t < 2500) return; ist.n++; ist.t = Date.now();
    const r = await gonder('/functions/v1/puan', { kod, no: v.no }, await jeton()); if (r.ok) al(await cagir('oda_oku', { p_kod: kod }));
  };
  const al = v => { if (v && son && v.surum < son.surum) return; if (v?.surum !== son?.surum) degisti = Date.now(); son = v; ver?.(goruntu(kod, v)); puanIste().catch(() => {}); };
  const ref = {
    id: kod, get: async () => { son = await cagir('oda_oku', { p_kod: kod }); return goruntu(kod, son); }, acquire: async () => ({ acquired: true }),
    set: async v => al(await cagir('oda_kur', { p_kod: kod, p_siyah: !v.beyaz, p_av: v.avB || v.avS, ...(v.sure ? { p_sure: v.sure, p_ek: v.ek } : {}) })),
    sureBitti: async berabere => al(await cagir('oda_is', { p_kod: kod, p_is: berabere ? 'sureb' : 'sure' })),
    delete: () => cagir('oda_sil', { p_kod: kod }),
    async update(v) {
      const is = p_is => cagir('oda_is', { p_kod: kod, p_is });
      if (v.h && !v.h.length) { // rövanş: rakip de aynı anda basmış olabilir
        const no = son?.no; try { return al(await is('rovans')); } catch (e) { if (e.hata !== 'sira') throw e; const y = await cagir('oda_oku', { p_kod: kod }); if (!(y?.no > no)) throw e; return al(y); }
      }
      if (v.h) return al(await cagir('oda_hamle', { p_kod: kod, p_no: son?.no || 0, p_sira: v.h.length - 1, p_hamle: v.h.at(-1), p_son: v.son?.s || null }));
      if (v.son) return al(await is(v.son.s === 'pes' ? 'pes' : 'anlas'));
      if ('teklif' in v) return al(await is(v.teklif < 0 ? 'ret' : 'teklif'));
      return al(await cagir('oda_katil', { p_kod: kod, p_av: v.avB || v.avS }));
    },
    onSnapshot(f, hata) {
      let ilk = 1; ver = f;
      const birak = izle(async () => { let v; try { v = await cagir('oda_oku', { p_kod: kod, p_surum: ilk ? 0 : son?.surum || 0 }); } catch (e) { if (e.hata === 'giris') hata?.({ code: 'revoked' }); throw e; } if (ver !== f) return false; if (!v?.ayni) { ilk = 0; al(v); } else puanIste().catch(() => {}); return !!v; },
        // süreli maçta rakibi beklerken sık, sıra bendeyken seyrek bakar
        () => { const s = son, ben = s?.siyah === O?.id ? 1 : 0; return s?.durum === 'bitti' ? 3000 : document.hidden ? 8000 : s?.sure && s.durum === 'oyun' ? s.h.length % 2 === ben ? 2500 : 700 : Date.now() - degisti > 18e4 ? 4000 : 1400; });
      return () => { ver = null; birak(); };
    },
  };
  return ref;
}
const db = {
  doc(yol) { const p = yol.split('/'); return p[0] === 'oda' ? oda(p[1]) : ilerleme(p[3]); },
  collection: () => { const k = { where: () => k, limit: () => k, onSnapshot: f => izle(async () => f({ docs: (await cagir('oda_listesi')).map(o => goruntu(o.kod, o)) }), () => document.hidden ? 3e4 : 5000) }; return k; },
};
const kisi = { id: async () => O?.id || null, can: async () => true, isOwner: async () => false };
window.claude = { use: async ad => !O ? null : ad === 'db' ? db : ad === 'user' ? kisi : null };

/* ---------- ekran ---------- */
const YAZI = { ad: 'Kullanıcı adı 3 ile 16 karakter arası olmalı. Harf, rakam ve alt çizgi kullanabilirsin.', sifre: 'Şifre en az 8 karakter olmalı ve kullanıcı adınla aynı olmamalı.', alinmis: 'Bu ad alınmış, başka bir ad dene.', sinir: 'Çok fazla deneme oldu. Bir saat sonra tekrar dene.', kod: 'Kullanıcı adı ya da kurtarma kodu yanlış.', giris: 'Kullanıcı adı ya da şifre yanlış.' };
let mod = '', uyari = '', kod = '', silS = 0, adS = '', kopya = '', is = 0;
const yaz = () => window.HAMLE?.yenile();
const alan = (id, ad, ek) => `<label class="gir">${ad}<input id="${id}" ${ek}></label>`;
function panel() {
  if (kod) return `<div class="koc iyi hsp"><strong>Kurtarma kodun</strong><p class="kkod">${kod}</p>Şifreni unutursan hesabını yalnızca bu kodla geri alırsın. Ekran görüntüsünü al ya da bir yere yaz, tekrar gösterilmeyecek.<div class="dug"><button data-a="hkopya">${kopya || 'Kodu kopyala'}</button><button class="ana" data-a="hkodtamam">Sakladım</button></div></div>`;
  if (O) return `<div class="sira hsp"><div><strong>Hesabın açık</strong><p class="sol">Altınların, puanın ve derslerin hesabında saklanıyor.</p></div><button data-a="hcikis">Çıkış yap</button></div>`;
  if (!mod) return `<div class="koc hsp"><strong>Kayıt ol, ilerlemen kaybolmasın.</strong> Altınların ve puanın her cihazda seninle gelir, online maç oynarsın.<div class="dug"><button class="ana" data-a="hmod:kayit">Kayıt ol</button><button data-a="hmod:giris">Giriş yap</button></div></div>`;
  const k = mod === 'kayit', u = mod === 'kurtar';
  return `<form id="hesapf" class="hsp" novalidate><h3>${k ? 'Kayıt ol' : u ? 'Yeni şifre belirle' : 'Giriş yap'}</h3>${alan('h-ad', 'Kullanıcı adı', `maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false" value="${kacis(adS)}"`)}${u ? alan('h-kod', 'Kurtarma kodu', 'maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"') : ''}${alan('h-sifre', u ? 'Yeni şifre' : 'Şifre', `type="password" maxlength="72" autocomplete="${mod === 'giris' ? 'current' : 'new'}-password"`)}<p class="not" id="h-not" role="alert">${uyari}</p><div class="dug"><button class="ana" id="h-gonder">${k ? 'Kayıt ol' : u ? 'Şifremi değiştir' : 'Giriş yap'}</button><button type="button" data-a="hmod:">Vazgeç</button></div>${k ? '<p class="sol">E-posta istemiyoruz. <a href="gizlilik.html">Neleri saklıyoruz?</a></p>' : ''}<div class="dug"><button type="button" class="duz" data-a="hmod:${k ? 'giris' : 'kayit'}">${k ? 'Zaten hesabım var' : 'Hesabım yok'}</button>${u ? '' : '<button type="button" class="duz" data-a="hmod:kurtar">Şifremi unuttum</button>'}</div></form>`;
}
const altPanel = () => !O || kod ? '' : silS ? '<div class="koc hata">Hesabın, altınların ve ilerlemen kalıcı olarak silinir. Geri alınamaz.<div class="dug"><button class="ana" data-a="hsil">Evet, sil</button><button data-a="hsilsor">Vazgeç</button></div></div>' : '<button class="duz" data-a="hsilsor">Hesabımı sil</button>';
async function girisYap(ad, sifre) {
  const r = await gonder('/auth/v1/token?grant_type=password', { email: sade(ad) + '@oyuncu.hamle.invalid', password: sifre });
  if (!r.ok) throw { hata: r.durum === 429 ? 'sinir' : r.durum < 500 ? 'giris' : 'ag' };
  oturumYaz(r.d, ad); await benAl();
}
const benAl = async () => { const b = await cagir('ben'); if (b?.ad && b.id === O?.id) { sakla({ ...O, ad: b.ad, puan: b.puan }); yaz(); } };
document.addEventListener('submit', async e => {
  if (e.target.id !== 'hesapf') return; e.preventDefault(); if (is) return;
  const g = i => document.getElementById(i), not = m => { const n = g('h-not'); if (n) n.textContent = m; }, ad = (adS = g('h-ad').value.trim()), sifre = g('h-sifre').value, m = mod;
  if (!/^[A-Za-zÇĞİÖŞÜçğıöşü0-9_]{3,16}$/.test(ad)) return not(YAZI.ad);
  if (m !== 'giris' && (sifre.length < 8 || sade(sifre) === sade(ad))) return not(YAZI.sifre);
  is = 1; const b = g('h-gonder'), eski = b.textContent; b.disabled = true; b.textContent = 'Bekle…'; not('');
  try {
    let yeni = '';
    if (m !== 'giris') { const r = await gonder('/functions/v1/hesap', { is: m, ad, sifre, kod: g('h-kod')?.value }); if (!r.ok) throw { hata: r.d?.hata }; yeni = r.d.kod; }
    kod = yeni; try { await girisYap(ad, sifre); } catch (x) { if (yeni) { mod = ''; uyari = ''; yaz(); } throw x; }
    mod = uyari = kopya = ''; window.HAMLE?.hesap();
  } catch (x) { not(YAZI[x?.hata] || 'Bağlantı kurulamadı, tekrar dene.'); }
  is = 0; if (b.isConnected) { b.disabled = false; b.textContent = eski; }
});
const eylem = {
  hmod(m) { adS = document.getElementById('h-ad')?.value || adS; mod = m; uyari = ''; if (m && window.HAMLE.sekme !== 'profil') return window.HAMLE.profil(); yaz(); document.getElementById('h-ad')?.focus(); },
  async hkopya() { try { await navigator.clipboard.writeText(kod); kopya = 'Kopyalandı'; } catch (e) { kopya = 'Elle yaz'; } yaz(); },
  hkodtamam() { kod = kopya = ''; yaz(); }, hsilsor() { silS = !silS; yaz(); },
  async hcikis() { const a = O?.a; await Promise.race([window.HAMLE.bosalt().catch(() => {}), bekle(5000)]); gonder('/auth/v1/logout?scope=local', {}, a).catch(() => {}); sakla(null); mod = kod = ''; window.HAMLE.hesap(); },
  async hsil() { try { await cagir('hesap_sil'); } catch (e) { silS = 0; return yaz(); } silS = 0; sakla(null); mod = kod = adS = ''; window.HAMLE.hesap(); },
};
addEventListener('storage', e => { if (e.key !== YER) return; const eski = O?.id; O = oku(); if (O?.id !== eski) window.HAMLE?.hesap(); }); // başka sekmede giriş ya da çıkış
window.HESAP = { get id() { return O?.id || ''; }, get ad() { return O?.ad || ''; }, get puan() { return O?.puan; }, puanYaz(p) { if (O) sakla({ ...O, puan: p }); }, panel, altPanel, eylem };
if (O) setTimeout(() => benAl().catch(() => {}), 1500); // puan başka cihazda değişmiş olabilir
})();
