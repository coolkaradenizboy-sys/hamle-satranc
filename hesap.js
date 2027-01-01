// Hesap: kayıt, giriş, şifre kurtarma ve maçları sunucuda saklama.
// Uygulama (uygulama.js) veriye window.claude.use('db') ile ulaşır; Claude dışında bu dosya aynı kapıyı kendi sunucumuza açar.
(() => {
const A = window.HAMLE_AYAR || {};
if (!A.url || !A.anahtar) return; // sunucu ayarlanmadıysa uygulama hesapsız çalışır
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
const oturumYaz = (d, ad) => sakla({ id: d.user.id, ad, a: d.access_token, y: d.refresh_token, son: Date.now() + d.expires_in * 1000 });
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
  throw { hata: r.d?.message || 'ag' };
}

/* ---------- uygulamanın beklediği veri kapısı ---------- */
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
const db = { doc: yol => ilerleme(yol.split('/')[3]) };
const kisi = { id: async () => O?.id || null, can: async () => true, isOwner: async () => false };
window.claude = { use: async ad => !O ? null : ad === 'db' ? db : ad === 'user' ? kisi : null };

/* ---------- ekran ---------- */
const YAZI = { ad: 'Kullanıcı adı 3 ile 16 karakter arası olmalı. Harf, rakam ve alt çizgi kullanabilirsin.', sifre: 'Şifre en az 8 karakter olmalı ve kullanıcı adınla aynı olmamalı.', alinmis: 'Bu ad alınmış, başka bir ad dene.', sinir: 'Çok fazla deneme oldu. Bir saat sonra tekrar dene.', kod: 'Kullanıcı adı ya da kurtarma kodu yanlış.', giris: 'Kullanıcı adı ya da şifre yanlış.' };
let mod = '', uyari = '', kod = '', silS = 0, adS = '', kopya = '', is = 0;
const yaz = () => window.HAMLE?.yenile();
const alan = (id, ad, ek) => `<label class="gir">${ad}<input id="${id}" ${ek}></label>`;
function panel() {
  if (kod) return `<div class="koc iyi hsp"><strong>Kurtarma kodun</strong><p class="kkod">${kod}</p>Şifreni unutursan hesabını yalnızca bu kodla geri alırsın. Ekran görüntüsünü al ya da bir yere yaz, tekrar gösterilmeyecek.<div class="dug"><button data-a="hkopya">${kopya || 'Kodu kopyala'}</button><button class="ana" data-a="hkodtamam">Sakladım</button></div></div>`;
  if (O) return `<div class="sira hsp"><div><strong>Hesabın açık</strong><p class="sol">Maçların ve ayarların hesabında saklanıyor.</p></div><button data-a="hcikis">Çıkış yap</button></div>`;
  if (!mod) return `<div class="koc hsp"><strong>Kayıt ol, maçların kaybolmasın.</strong> Telefonda da bilgisayarda da aynı maçları görürsün.<div class="dug"><button class="ana" data-a="hmod:kayit">Kayıt ol</button><button data-a="hmod:giris">Giriş yap</button></div></div>`;
  const k = mod === 'kayit', u = mod === 'kurtar';
  return `<form id="hesapf" class="hsp" novalidate><h3>${k ? 'Kayıt ol' : u ? 'Yeni şifre belirle' : 'Giriş yap'}</h3>${alan('h-ad', 'Kullanıcı adı', `maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false" value="${kacis(adS)}"`)}${u ? alan('h-kod', 'Kurtarma kodu', 'maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"') : ''}${alan('h-sifre', u ? 'Yeni şifre' : 'Şifre', `type="password" maxlength="72" autocomplete="${mod === 'giris' ? 'current' : 'new'}-password"`)}<p class="not" id="h-not" role="alert">${uyari}</p><div class="dug"><button class="ana" id="h-gonder">${k ? 'Kayıt ol' : u ? 'Şifremi değiştir' : 'Giriş yap'}</button><button type="button" data-a="hmod:">Vazgeç</button></div>${k ? '<p class="sol">E-posta istemiyoruz. <a href="gizlilik.html">Neleri saklıyoruz?</a></p>' : ''}<div class="dug"><button type="button" class="duz" data-a="hmod:${k ? 'giris' : 'kayit'}">${k ? 'Zaten hesabım var' : 'Hesabım yok'}</button>${u ? '' : '<button type="button" class="duz" data-a="hmod:kurtar">Şifremi unuttum</button>'}</div></form>`;
}
const altPanel = () => !O || kod ? '' : silS ? '<div class="koc hata">Hesabın ve içindeki bütün maçların kalıcı olarak silinir. Geri alınamaz.<div class="dug"><button class="ana" data-a="hsil">Evet, sil</button><button data-a="hsilsor">Vazgeç</button></div></div>' : '<button class="duz" data-a="hsilsor">Hesabımı sil</button>';
async function girisYap(ad, sifre) {
  const r = await gonder('/auth/v1/token?grant_type=password', { email: sade(ad) + '@oyuncu.hamle.invalid', password: sifre });
  if (!r.ok) throw { hata: r.durum === 429 ? 'sinir' : r.durum < 500 ? 'giris' : 'ag' };
  oturumYaz(r.d, ad); await benAl();
}
const benAl = async () => { const b = await cagir('ben'); if (b?.ad && b.id === O?.id) { sakla({ ...O, ad: b.ad }); } };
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
  hmod(m) { adS = document.getElementById('h-ad')?.value || adS; mod = m; uyari = ''; if (m && window.HAMLE.sekme !== 'ayar') return window.HAMLE.profil(); yaz(); document.getElementById('h-ad')?.focus(); },
  async hkopya() { try { await navigator.clipboard.writeText(kod); kopya = 'Kopyalandı'; } catch (e) { kopya = 'Elle yaz'; } yaz(); },
  hkodtamam() { kod = kopya = ''; yaz(); }, hsilsor() { silS = !silS; yaz(); },
  async hcikis() { const a = O?.a; await Promise.race([window.HAMLE.bosalt().catch(() => {}), bekle(5000)]); gonder('/auth/v1/logout?scope=local', {}, a).catch(() => {}); sakla(null); mod = kod = ''; window.HAMLE.hesap(); },
  async hsil() { try { await cagir('hesap_sil'); } catch (e) { silS = 0; return yaz(); } silS = 0; sakla(null); mod = kod = adS = ''; window.HAMLE.hesap(); },
};
addEventListener('storage', e => { if (e.key !== YER) return; const eski = O?.id; O = oku(); if (O?.id !== eski) window.HAMLE?.hesap(); }); // başka sekmede giriş ya da çıkış
window.HESAP = { get id() { return O?.id || ''; }, get ad() { return O?.ad || ''; }, panel, altPanel, eylem };
})();
