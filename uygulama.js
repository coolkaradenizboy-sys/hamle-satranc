{
const $=id=>document.getElementById(id),kis=(x,a,b)=>Math.min(b,Math.max(a,x)),bekle=t=>new Promise(r=>setTimeout(r,t));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const M=Motor(),F0='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',MATP=29000;
// kendi sitemizde miyiz: maç listesi çekme, hesap ve paylaşma bağlantısı yalnız orada çalışır
const SITE=!!window.HAMLE_AYAR;

/* ===== taşlar ve tahtalar: çizimler tasarim.js içinde ===== */
const DZ=Tasarim();{const e=document.createElement('style');e.textContent=DZ.stil();document.head.append(e);document.body.insertAdjacentHTML('afterbegin',DZ.ortak())}
let takim='ahsap';const cizili={};
const tasS=(p,ek='',t=takim)=>`<svg viewBox="0 0 100 100" ${ek}>${cizili[t+p]??=DZ.TAS[t].ciz(p&7,p>>3)}</svg>`;
const TAS=[0,{ad:'piyon',s:'piyonun',b:'piyonunu',e:'piyonuna',r:'piyonunu'},{ad:'at',s:'atın',b:'atını',e:'atına',r:'atını'},{ad:'fil',s:'filin',b:'filini',e:'filine',r:'filini'},{ad:'kale',s:'kalen',b:'kaleni',e:'kalene',r:'kalesini'},{ad:'vezir',s:'vezirin',b:'vezirini',e:'vezirine',r:'vezirini'},{ad:'şah',s:'şahın',b:'şahını',e:'şahına',r:'şahını'}];

/* ===== kayıt =====
 D.arsiv: maçlar [{id,tur,h,renk,k,ad,d,t,...}], D.sil: silinen maçların zamanı, D.ay: ayarlar, D.ayt: ayarların son değiştiği an.
 Eski uygulamanın alanları (puan, bulmaca, altın) dokunulmadan durur. Motor sonuçları ayrı durur, çünkü yalnız bu cihazda işe yarar. */
const AZAMI=80,BOS=()=>({v:1,arsiv:[],sil:{},ay:{},ayt:0});
let D=BOS();
const AYV={tas:'ahsap',tahta:'ceviz',ses:1,ok:1,teh:1,motor:0,hiz:1,kay:'cc',cc:'',li:''};
const ay=k=>D.ay?.[k]??AYV[k];
const kaydet=()=>{try{localStorage.setItem('hamle1',JSON.stringify(D))}catch(e){}esSor()};
const ayar=(k,v)=>{D.ay={...D.ay,[k]:v};D.ayt=Date.now();kaydet()};
function arsivEkle(o){const e=D.arsiv.find(x=>x.id===o.id);if(e)return Object.assign(e,o);const y={t:Date.now(),d:null,...o};delete D.sil[o.id];D.arsiv=[y,...D.arsiv].slice(0,AZAMI);return y}
// motor sonuçları: en son 40 maç, yer kalmazsa en eskiler gider
const SAK='hamle-an',sakOku=()=>{try{return JSON.parse(localStorage.getItem(SAK))||{}}catch(e){return{}}};
function sakYaz(id,p){const s=sakOku();if(p)s[id]={t:Date.now(),p};else delete s[id];let l=Object.entries(s).sort((a,b)=>b[1].t-a[1].t).slice(0,40);for(;;){try{localStorage.setItem(SAK,JSON.stringify(Object.fromEntries(l)));return}catch(e){if(!l.length)return;l=l.slice(0,l.length>>1)}}}

/* ===== ses ===== */
let ac;const ses=t=>{if(!ay('ses'))return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){return}const c=ac,z=c.currentTime,v=(f,d,g,w=0,tip='sine')=>{const o=c.createOscillator(),a=c.createGain();o.type=tip;o.frequency.setValueAtTime(f,z+w);a.gain.setValueAtTime(g,z+w);a.gain.exponentialRampToValueAtTime(.0008,z+w+d);o.connect(a).connect(c.destination);o.start(z+w);o.stop(z+w+d)};
 if(t==='oyna'){v(210,.07,.35,0,'triangle');v(620,.03,.12)}if(t==='al'){v(150,.1,.4,0,'triangle');v(480,.05,.2,.02,'square')}if(t==='sah'){v(660,.12,.2);v(880,.16,.16,.09)}if(t==='iyi')[523,659,784].forEach((f,i)=>v(f,.2,.16,i*.08));if(t==='kotu')v(150,.25,.25,0,'sawtooth')};
// M, hamle oynandıktan sonraki konumdayken: şah, alma ya da sıradan hamle sesi
const hSes=al=>ses(M.tehdit()?'sah':al?'al':'oyna');

/* ===== tahta =====
 T.mo: motorun okları [nereden, nereye, renk, kalınlık, koyuluk], T.roz: hamle rozeti [kare, renk, işaret],
 T.ciz: kullanıcının çizdikleri [{a,z,r}] (a===z ise kare işareti), T.kalem: telefonda çizim açık mı */
const PAL=[['Turuncu','#f09a1c'],['Yeşil','#4fae35'],['Kırmızı','#e0382e'],['Mavi','#2788dc']];
const T={ters:false,el:new Map,tahta:new Int8Array(128),mod:null,sec:-1,im:-1,yenen:[],fark:0,mo:[],roz:null,ciz:[],kalem:0,kr:0,
 kur(){const k=$('kareler');k.innerHTML='';this.k={};for(let y=0;y<8;y++)for(let x=0;x<8;x++){const s=this.ters?y*16+7-x:(7-y)*16+x,b=document.createElement('b');if(((s>>4)+(s&7))%2===0)b.className='k';if(!x)b.dataset.r=(s>>4)+1;if(y===7)b.dataset.f='abcdefgh'[s&7];k.append(b);this.k[s]=b}for(const[s,e]of this.el)this.yer(e,s)},
 yer(e,s){const x=this.ters?7-(s&7):s&7,y=this.ters?s>>4:7-(s>>4);e.style.transform=`translate(${x*100}%,${y*100}%)`},
 cevir(t){if(this.ters!==t){this.ters=t;this.kur();this.boya();this.okYaz()}},
 goster(b,son,hizli){const yeni=[],bosta=[];for(let s=0;s<120;s++){if(s&136)continue;const o=this.tahta[s],n=b[s];if(o===n){const e=o&&this.el.get(s);if(e&&!e.classList.contains('sur'))this.yer(e,s);continue}if(o)bosta.push([s,o,this.el.get(s)]);if(n)yeni.push([s,n])}for(const[s]of bosta)this.el.delete(s);
  if(son)yeni.sort((x,y)=>(y[0]===son[1])-(x[0]===son[1]));for(const[s,p]of yeni){let i=son&&s===son[1]?bosta.findIndex(z=>z[0]===son[0]):-1;if(i<0)i=bosta.findIndex(z=>z[1]===p);let e;if(i>=0){e=bosta.splice(i,1)[0];if(e[1]!==p)e[2].innerHTML=tasS(p);e=e[2]}else{e=document.createElement('div');e.className='t';e.innerHTML=tasS(p);$('taslar').append(e);e.style.transition='none';this.yer(e,s);e.offsetWidth;e.style.transition=''}if(hizli){e.style.transition='none';this.yer(e,s);e.offsetWidth;e.style.transition=''}else this.yer(e,s);this.el.set(s,e)}
  for(const z of bosta)z[2].remove();this.tahta=Int8Array.from(b);this.son=son;this.sec=-1;this.boya()},
 yenile(){for(const[s,e]of this.el)e.innerHTML=tasS(this.tahta[s])},
 boya(){for(const s in this.k){const c=this.k[s].classList;c.remove('son','sec','git','al','sah','isr');this.k[s].innerHTML=''}if(this.son)for(const s of this.son)this.k[s]?.classList.add('son');if(this.sahK>=0)this.k[this.sahK]?.classList.add('sah');for(const[s,c]of this.isr||[])this.k[s]?.classList.add(c);
  if(this.sec>=0){this.k[this.sec].classList.add('sec');for(const u of this.mod?.hamleler?.(this.sec)||[]){const z=M.kareNo(u.slice(2,4)),b=this.k[z];b.classList.add(this.tahta[z]?'al':'git');b.innerHTML='<i></i>'}}},
 mrk(s){return[((this.ters?7-(s&7):s&7)+.5)*100,((this.ters?s>>4:7-(s>>4))+.5)*100]},
 // ok tek parça çokgendir. At hamlesi L biçiminde döner: önce uzun, sonra kısa kenar
 okYol(a,z,w=21){const[x,y]=this.mrk(a),[X,Y]=this.mrk(z),dx=X-x,dy=Y-y,h=w/2,u=w*1.55,b=w*1.75,bas=30;let e,f,p;
  if(Math.abs(dx*dy)===20000){const yat=Math.abs(dx)>Math.abs(dy),q=yat?Math.sign(dy):Math.sign(dx),r=yat?Math.sign(dx):Math.sign(dy);[e,f]=yat?[[r,0],[0,q]]:[[0,r],[q,0]];p=[[bas,-h],[200+h,-h],[200+h,100-b],[200+u,100-b],[200,100],[200-u,100-b],[200-h,100-b],[200-h,h],[bas,h]]}
  else{const d=Math.hypot(dx,dy)||1;e=[dx/d,dy/d];f=[-e[1],e[0]];p=[[bas,-h],[d-b,-h],[d-b,-u],[d,0],[d-b,u],[d-b,h],[bas,h]]}
  return'M'+p.map(([m,n])=>`${(x+e[0]*m+f[0]*n).toFixed(1)} ${(y+e[1]*m+f[1]*n).toFixed(1)}`).join('L')+'Z'},
 okYaz(gecici){const l=gecici?[...this.ciz,gecici]:this.ciz,k=l.filter(c=>c.a===c.z);
  $('isk').innerHTML=k.map(c=>{const[x,y]=this.mrk(c.a);return`<rect x="${x-50}" y="${y-50}" width="100" height="100" fill="${PAL[c.r][1]}" opacity=".78"/>`}).join('');
  let h=this.mo.map(([a,z,r,w=21,o=.85])=>`<path class="mok" d="${this.okYol(a,z,w)}" fill="${r}" opacity="${o}"/>`).join('')+l.filter(c=>c.a!==c.z).map(c=>`<path class="kok" d="${this.okYol(c.a,c.z)}" fill="${PAL[c.r][1]}" opacity=".85"/>`).join('');
  if(this.roz){const[x,y]=this.mrk(this.roz[0]),X=kis(x+36,30,770),Y=kis(y-36,30,770),m=this.roz[2];h+=`<circle cx="${X}" cy="${Y}" r="25" fill="${this.roz[1]}" stroke="#fff" stroke-width="4"/><text x="${X}" y="${Y+10}" text-anchor="middle" font-size="${m.length>1?25:29}" font-weight="700" fill="#fff">${m}</text>`}$('ok').innerHTML=h},
 oklar(l=[],roz=null){this.mo=l;this.roz=roz;this.okYaz()},
 // aynı ok aynı renkle ikinci kez çizilince silinir, başka renkle çizilince rengi değişir
 isaretle(c){const i=this.ciz.findIndex(x=>x.a===c.a&&x.z===c.z);if(i<0)this.ciz.push(c);else if(this.ciz[i].r===c.r)this.ciz.splice(i,1);else this.ciz[i]=c;this.okYaz()},
 sal(){const t=$('tahta');t.classList.remove('sal');t.offsetWidth;t.classList.add('sal')}};
const DGR=[0,1,3,3,5,9,0];
const gosterM=(son,hizli)=>{T.yenen=M.alinan();T.fark=0;for(let s=0;s<120;s++){const p=s&136?0:M.tahta[s];if(p)T.fark+=(p>>3?-1:1)*DGR[p&7]}T.sahK=M.tehdit()?M.sah[M.sira]:-1;T.goster(M.tahta,son,hizli)};
const sonU=u=>u?[M.kareNo(u.slice(0,2)),M.kareNo(u.slice(2,4))]:null;
{const t=$('tahta');let sur=null,cz=null,giris='';const nk=e=>{const r=t.getBoundingClientRect(),x=kis((e.clientX-r.left)/r.width*8|0,0,7),y=kis((e.clientY-r.top)/r.height*8|0,0,7);return T.ters?y*16+7-x:(7-y)*16+x};
 const dene=(a,z)=>{const h=(T.mod?.hamleler?.(a)||[]).filter(u=>u.slice(2,4)===M.kare(z));if(!h.length)return false;T.sec=-1;if(h.length>1)terfiSor(h);else T.mod.oyna(h[0]);return true};
 const tut=e=>{try{t.setPointerCapture(e.pointerId)}catch(x){}};
 T.tik=s=>{if(T.mod?.kare)return T.mod.kare(s);if(T.sec>=0&&T.sec!==s&&dene(T.sec,s))return;T.sec=T.sec!==s&&T.mod?.hamleler?.(s)?.length?s:-1;T.boya()};
 t.addEventListener('pointerdown',e=>{giris='p';if(e.target.closest('#terfi')||cz)return;const s=nk(e);
  if(e.button===2||T.kalem&&!e.button){if(T.mod?.kare||!T.cizAc)return;cz={a:s,z:s,r:e.button===2?e.shiftKey?1:e.ctrlKey?2:e.altKey?3:0:T.kr};tut(e);return T.okYaz(cz)}
  if(e.button)return;if(T.mod?.kare){tut(e);sur=null;return T.mod.kare(s)}if(T.sec>=0&&T.sec!==s&&dene(T.sec,s))return;const el=T.el.get(s);
  if(el&&T.mod?.hamleler?.(s)?.length){const ay=T.sec===s;T.sec=s;T.boya();sur={s,el,ay,x:e.clientX,y:e.clientY,g:0};tut(e)}else{T.sec=-1;T.boya();if(T.ciz.length){T.ciz.length=0;T.okYaz()}}});
 t.addEventListener('contextmenu',e=>e.preventDefault());
 t.addEventListener('pointermove',e=>{if(cz){const z=nk(e);if(z!==cz.z){cz.z=z;T.okYaz(cz)}return}if(T.mod?.kare&&e.buttons&1)return T.mod.kare(nk(e),1);if(!sur)return;if(!sur.g&&Math.hypot(e.clientX-sur.x,e.clientY-sur.y)<6)return;sur.g=1;sur.el.classList.add('sur');const r=t.getBoundingClientRect(),w=r.width/8;sur.el.style.transform=`translate(${e.clientX-r.left-w/2}px,${e.clientY-r.top-w*.62}px)`});
 const birak=e=>{if(cz){const c=cz;cz=null;if(e.type==='pointercancel')T.okYaz();else T.isaretle(c);return}if(T.mod?.birak)T.mod.birak();if(!sur)return;const q=sur;sur=null;q.el.classList.remove('sur');if(q.g){const z=nk(e);if(z===q.s||e.type==='pointercancel'||!dene(q.s,z))T.yer(q.el,q.s)}else if(q.ay){T.sec=-1;T.boya()}};t.addEventListener('pointerup',birak);t.addEventListener('pointercancel',birak);
 // tahta klavyeyle (Tab) seçildiyse oklar karelerde gezer; fareyle tıklandıysa oklar hamleleri gezmeye devam eder
 document.addEventListener('keydown',e=>{if(e.key==='Tab')giris='k'},true);t.addEventListener('focus',()=>{T.klav=giris==='k';t.classList.toggle('klv',T.klav)});
 t.addEventListener('keydown',e=>{if(!T.klav)return;const d={ArrowUp:16,ArrowDown:-16,ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();e.stopPropagation();const y=T.im<0?4:T.im+(T.ters?-d:d);if(!(y&136))T.im=y;for(const s in T.k)T.k[s].classList.toggle('im',+s===T.im)}if((e.key==='Enter'||e.key===' ')&&T.im>=0){e.preventDefault();e.stopPropagation();T.tik(T.im)}});t.addEventListener('blur',()=>{T.klav=0;for(const s in T.k)T.k[s].classList.remove('im')})}
function terfiSor(h){const k=$('terfi');k.firstElementChild.innerHTML=[5,4,3,2].map(t=>`<button data-t="${'..nbrq'[t]}" aria-label="${TAS[t].ad}">${tasS(M.sira*8+t)}</button>`).join('');k.className='ac';k.onclick=e=>{const b=e.target.closest('[data-t]');k.className='';if(b)T.mod.oyna(h.find(u=>u[4]===b.dataset.t));else T.boya()}}
const yasalU=s=>M.yasal().map(M.uci).filter(u=>u.slice(0,2)===M.kare(s));

/* ===== açılışlar: acilis.js (Lichess chess-openings, CC0). Konumun kısa özetiyle aranır ===== */
const ACN=(window.ACILIS?.ad||'').split('|'),ACK=new Map;{const k=window.ACILIS?.k||'',a=window.ACILIS?.a||'';for(let i=0;i<k.length;i+=10)ACK.set(k.slice(i,i+7),parseInt(k.slice(i+7,i+10),36));for(let i=0;i<a.length;i+=7)ACK.set(a.slice(i,i+7),-1)}
const acOzet=s=>{let a=0x811c9dc5,b=0x1b873593;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b+c,0x85ebca6b)>>>0;b=(b^b>>>13)>>>0}return(a*16+(b&15)).toString(36).padStart(7,'0')};
// M'deki konum kitapta mı: undefined yok, -1 adsız ara konum, diğerleri ad sırası
const kitapM=()=>ACK.get(acOzet(M.fen().split(' ').slice(0,2).join(' ')));
// verilen hamlelerin vardığı son bilinen açılış: {eco, ad}
function acilisAd(fen,h){let y=-1;M.oku(fen,[]);for(const u of h.slice(0,40)){const m=M.bul(u);if(!m)break;M.yap(m);const n=kitapM();if(n>=0)y=n}return y<0?null:{eco:ACN[y].slice(0,3),ad:ACN[y].slice(4)}}

/* ===== antrenörün açıklamaları ===== */
const HT={mat:'Mata izin vermek',kacmat:'Matı kaçırmak',asma:'Taşı boşta bırakmak',catal:'Çatala düşmek',hesap:'Birkaç hamle ötesini görmemek',firsat:'Kazanç fırsatını kaçırmak',konum:'Zayıf hamle seçimi'};
const vur=(a,s)=>{const p=M.tahta[a],t=p&7,dr=(s>>4)-(a>>4),df=(s&7)-(a&7);if(t===1)return dr===(p>>3?-1:1)&&Math.abs(df)===1;if(t===2)return Math.abs(dr*df)===2;if(t===6)return Math.max(Math.abs(dr),Math.abs(df))===1;if(dr&&df&&Math.abs(dr)!==Math.abs(df))return false;const c=dr&&df;if(t===3&&!c||t===4&&c)return false;const d=Math.sign(dr)*16+Math.sign(df);let q=a+d;while(q!==s){if(M.tahta[q])return false;q+=d}return true};
const catalMi=z=>{const p=M.tahta[z],c=p>>3,o=[];if((p&7)===6)return o;for(let s=0;s<120;s++){if(s&136)continue;const q=M.tahta[s];if(!q||q>>3===c||(q&7)===1)continue;if(vur(z,s)&&((q&7)===6||M.DEGER[q&7]>M.DEGER[p&7]+60||M.enUcuz(s,c^1)<0))o.push(s)}return o.sort((x,y)=>M.DEGER[M.tahta[y]&7]-M.DEGER[M.tahta[x]&7])};
const malz=()=>{let w=0;for(let s=0;s<120;s++){if(s&136)continue;const p=M.tahta[s];if(p&&(p&7)<6)w+=(p>>3?-1:1)*M.DEGER[p&7]}return w};
function sanlar(fen,H,l,n=5){M.oku(fen,H);const o=[];for(const u of l.slice(0,n)){const m=M.bul(u);if(!m)break;o.push(M.san(m));M.yap(m)}return o.join(' ')}
// H: oyuncunun hamlesinden önceki hamleler, u: oynanan, en: en iyi satır, sonra: hamleden sonraki puan ve rakibin devamı
function acikla(fen,H,u,en,sonra){
 M.oku(fen,H);const c=M.sira,w=c?-1:1,mE=M.bul(en.uci),sE=M.san(mE),kE=mE>>17&1?M.degis(mE):0,aE=M.tahta[mE>>7&127]&7,mU=M.bul(u),tU=M.tahta[mU&127]&7,zU=mU>>7&127,aU=mU&127;
 if(sonra.puan<=-MATP){const n=Math.ceil((30000+sonra.puan)/2);return{tur:'mat',m:n<=1?'Bu hamleden sonra rakip hemen mat ediyor.':`Bu hamle ${n} hamlede mata izin veriyor.`}}
 if(en.puan>=MATP){const n=Math.ceil((30000-en.puan)/2);return{tur:'kacmat',m:n<=1?`Tek hamlede mat vardı: <strong>${sE}</strong>.`:`${n} hamlede mat vardı. İlk hamlesi <strong>${sE}</strong>.`}}
 const r0=sonra.pv[0];M.oku(fen,H);const m0=malz()*w;
 if(r0){M.yap(mU);const r=M.bul(r0);if(r){const z=r>>7&127,al=M.tahta[z]&7,k=r>>17&1?M.degis(r):0,sR=M.san(r);
  if(k>=100&&al){if(z===zU)return{tur:'asma',m:`Taşını ${M.kare(z)} karesine koydun ama orası güvenli değil. Rakip <strong>${sR}</strong> ile ${TAS[al].b} alıyor.`};
   M.geri();const koruyor=vur(aU,z);let once=0;if(!M.tehdit()){M.bos();const x=M.bul(r0);if(x)once=M.degis(x);M.bosGeri()}M.yap(mU);
   if(once>=100)return{tur:'asma',m:`Rakip zaten ${M.kare(z)} karesindeki ${TAS[al].b} tehdit ediyordu. Onu kurtarmadan başka hamle yaptın.`};
   return{tur:'asma',m:koruyor?`Oynadığın ${TAS[tU].ad}, ${M.kare(z)} karesindeki ${TAS[al].b} koruyordu. Artık sahipsiz.`:`${M.kare(z)} karesindeki ${TAS[al].s} artık alınabiliyor: <strong>${sR}</strong>.`}}
  M.yap(r);const h=catalMi(z);if(h.length>1&&M.enUcuz(z,c)<0||h.length>1&&(M.tahta[z]&7)<=3&&h.some(s=>(M.tahta[s]&7)>3))return{tur:'catal',m:`Rakip <strong>${sR}</strong> oynayınca ${h.slice(0,2).map(s=>TAS[M.tahta[s]&7].e).join(' ve ')} aynı anda vuruyor. Buna çatal denir.`}}
  M.oku(fen,[...H,u]);let n=0;for(const x of sonra.pv.slice(0,6)){const m=M.bul(x);if(!m)break;M.yap(m);n++}if(n%2&&M.sayi){}const m1=malz()*w;if(m0-m1>=200)return{tur:'hesap',m:`Birkaç hamle sonra taş kaybediyorsun: <strong>${sanlar(fen,[...H,u],sonra.pv,4)}</strong>.`}}
 if(kE>=100&&aE)return{tur:'firsat',m:`<strong>${sE}</strong> ile rakibin ${TAS[aE].r} kazanabilirdin.`};
 M.oku(fen,H);for(const x of en.pv.slice(0,5)){const m=M.bul(x);if(!m)break;M.yap(m)}if(malz()*w-m0>=200)return{tur:'firsat',m:`Taş kazandıran bir yol vardı: <strong>${sanlar(fen,H,en.pv,3)}</strong>.`};
 M.oku(fen,H);let ek='';if(mE>>17&8)ek=' Rok atıp şahını güvene almak daha önemliydi.';else if(M.tam<11){if(tU===5)ek=' Açılışta vezir erken çıkarsa kovalanır, önce at ve filleri çıkar.';else if(tU===1&&[0,7].includes(aU&7))ek=' Kenar piyonu merkeze yardım etmiyor, taş geliştirmek daha iyi.';else if(H.filter((_,i)=>i%2===H.length%2).some(x=>x.slice(2,4)===M.kare(aU))&&tU>1)ek=' Açılışta aynı taşı ikinci kez oynamak zaman kaybettirir.'}
 return{tur:'konum',m:`Daha güçlü hamle <strong>${sE}</strong> idi.${ek}${r0&&!ek?` Şimdi rakibin en iyi cevabı <strong>${sanlar(fen,[...H,u],[r0],1)}</strong>.`:''}`}}
// iyi bir hamlenin ne işe yaradığı
function ovgu(fen,H,u){M.oku(fen,H);const x=M.bul(u),c=M.sira,a=x&127,z=x>>7&127,t=M.tahta[a]&7,al=x>>17&1?M.tahta[z]&7||1:0,k=al?M.degis(x):0;let kac=0;if(!M.tehdit()&&t>1){M.bos();kac=M.yasal().some(y=>y>>17&1&&(y>>7&127)===a&&M.degis(y)>=100);M.bosGeri()}
 M.yap(x);const s=M.sonuc();if(s==='mat')return'Mat!';if(M.san&&x>>17&8)return'Şahın güvende, kalen de oyuna girdi.';if(k>=100)return`Rakibin ${TAS[al].r} kazandın.`;if(al&&kac)return`Tehdit altındaki ${TAS[t].s}, gitmeden önce rakibin ${TAS[al].r} aldı.`;const f=catalMi(z);if(f.length>1&&M.enUcuz(z,c^1)<0)return`${f.slice(0,2).map(q=>TAS[M.tahta[q]&7].e).join(' ve ').replace(/^./,q=>q.toLocaleUpperCase('tr-TR'))} aynı anda vuruyorsun. Buna çatal denir.`;
 if(M.tehdit())return'Şah çekip rakibi cevap vermeye zorladın.';if(kac)return`Tehdit altındaki ${TAS[t].b} kurtardın.`;M.bos();let en=0,q=0;for(const y of M.yasal())if(y>>17&1){const d=M.degis(y);if(d>en&&d>=200){en=d;q=M.tahta[y>>7&127]&7}}M.bosGeri();if(q&&q<6)return`Şimdi rakibin ${TAS[q].r} tehdit ediyorsun.`;if(al)return'Dengeli bir taş değişimi.';
 if(H.length<24&&(t===2||t===3)&&a>>4===(c?7:0))return`${TAS[t].ad[0].toLocaleUpperCase('tr-TR')+TAS[t].b.slice(1)} oyuna soktun.`;if(t===1&&H.length<16&&[51,52,67,68].includes(z))return'Merkezde yer açtın.';if(t===4&&!Array.from({length:8},(_,r)=>M.tahta[r*16+(z&7)]).some(p=>p===1+c*8))return'Kaleni açık bir sütuna koydun.';return''}

/* ===== motorlar =====
 Stockfish: açık kaynak (GPL-3, sf/ klasöründe değiştirilmeden durur), kendi işçisinde UCI ile konuşur. Açılamazsa bizim motor kullanılır.
 Çağrı: w({fen,hamle,ms,cok,akis}) -> {satir:[{uci,puan,pv}],d}. puan sıradakinin gözünden. akis(satirlar, derinlik) arama sürerken çağrılır.
 w.dur(q): aramayı erken bitirir, o ana kadarki sonuç döner. */
function yedekIsci(){let w=null,no=0;const bk={};try{w=new Worker('motor.js?0dc8110a');w.onmessage=e=>{bk[e.data.no]?.(e.data.r);delete bk[e.data.no]};w.onerror=()=>{w=null;for(const k in bk){bk[k](null);delete bk[k]}}}catch(e){}
 let yedek;const f=({fen,hamle,ms,cok})=>new Promise(r=>{const q={is:'ara',fen,hamle,ms:Math.min(ms,1500),cok},son=x=>r({satir:x.satir||[],d:x.derinlik||0}),yer=()=>setTimeout(()=>{yedek=yedek||Motor();yedek.oku(fen,hamle);son(yedek.ara({...q,ms:Math.min(ms,250)}))},20);if(!w)return yer();const n=++no;bk[n]=x=>x===null||x?.hata?yer():son(x);w.postMessage({...q,no:n})});f.dur=()=>{};return f}
function sfIsci(){return new Promise((tamam,olmadi)=>{const w=new Worker('sf/stockfish-19-lite-single.js'),sira=[];let is=null,hazir=0;const z=setTimeout(()=>{w.terminate();olmadi(Error('geç'))},25000);w.onerror=e=>{e.preventDefault?.();clearTimeout(z);w.terminate();if(!hazir)olmadi(Error('açılmadı'));is?.r(null);is=null;for(const q of sira.splice(0))q.r(null)};
 const sonraki=()=>{if(is||!sira.length)return;is=sira.shift();is.d=new Map;const q=is.q;w.postMessage('setoption name MultiPV value '+(q.cok||1));w.postMessage(`position ${q.fen===F0?'startpos':'fen '+q.fen}${q.hamle.length?' moves '+q.hamle.join(' '):''}`);w.postMessage(`go movetime ${q.ms}`)};
 // en derin tamamlanmış satırlar
 const enDerin=()=>{const l=[...is.d.entries()].sort((a,b)=>b[0]-a[0]),en=Math.max(0,...l.map(x=>x[1].filter(Boolean).length)),s=l.find(x=>x[1][0]&&x[1].filter(Boolean).length===en);return{satir:s?s[1].filter(Boolean):[],d:s?s[0]:0}};
 const f=q=>new Promise(r=>{sira.push({q,r});sonraki()});f.dur=q=>{if(is?.q===q)w.postMessage('stop');else{const i=sira.findIndex(x=>x.q===q);if(i>=0)sira.splice(i,1)[0].r(null)}};
 w.onmessage=e=>{const l=String(e.data);if(l==='uciok'){w.postMessage('setoption name Hash value 16');w.postMessage('isready');return}if(l==='readyok'){if(!hazir){hazir=1;clearTimeout(z);tamam(f)}return}if(!is)return;
  if(l.startsWith('info')){const m=/ depth (\d+) .*?(?:multipv (\d+) )?score (cp|mate) (-?\d+)( \w+bound)?.* pv (.+)$/.exec(l);if(!m||m[5])return;const d=+m[1],n=+(m[2]||1),v=+m[4],pv=m[6].trim().split(' ');if(!is.d.has(d))is.d.set(d,[]);is.d.get(d)[n-1]={uci:pv[0],puan:m[3]==='mate'?v>0?30001-2*v:-30000-2*v:kis(v,1-MATP,MATP-1),pv};if(is.q.akis&&d>5){const s=enDerin();if(s.d===d)is.q.akis(s.satir,d)}}
  else if(l.startsWith('bestmove')){const s=enDerin(),b=is;is=null;b.r(s);sonraki()}};w.postMessage('uci')})}
let sfL=null;
const motorlar=()=>sfL||(sfL=Promise.all(Array.from({length:(navigator.hardwareConcurrency||2)>=4&&(navigator.deviceMemory||4)>=4?2:1},sfIsci)).then(l=>Object.assign(l,{sf:1}),()=>Object.assign([yedekIsci(),yedekIsci()],{sf:0})));
const yuzde=c=>100/(1+Math.exp(-.00368*kis(c,-1500,1500)));

/* ===== maç analizi =====
 A.h hamleler, A.fen başlangıç, A.s0 ilk hamleyi yapan renk, A.bak: ana maçta kaçıncı hamleden sonrası görünüyor.
 Önce her konum kısa aranır, sonra hata, feda ve tek doğru hamle adayları daha uzun. Sınıflar kazanma şansındaki kayba bakar.
 A.r[i]: i. konumun en iyi satırı, A.s2[i]: ikinci en iyi, A.es[i]: i. hamlenin öncesi (e) ve sonrası (z), A.k[i]: yüzde kayıp, A.oz[i]: özel sınıf.
 A.vr: varyantlar [{b: kaçıncı hamleden sonra, h}], A.dal: içinde bulunulan varyant {b,h,n: kaçıncı hamlesi, ad, gec: motorun gösterdiği},
 A.dene: "Tekrar dene" sorusu, A.ozet: özet ekranı açık, A.serbest: boş tahta (maç değil) */
const AZS={mu:['Muhteşem','#0e8f9b','!!'],ha:['Harika','#3a78b8','!'],en:['En iyi','#1d8a4e','★'],cok:['Çok iyi','#4b9a62','✓'],iyi:['İyi','#6b9a7c',''],kit:['Kitap','#8b6f47','K'],haf:['Hafif hata','#a87000','?!'],hat:['Hata','#d2591a','?'],ka:['Kaçan fırsat','#c9434f','×'],agr:['Ağır hata','#b71c1c','??']},AZK=Object.keys(AZS);
const OKR={en:'#4fa52f',ceza:'#d93a2b',mot:['#1f7fd6','#5aa4e0','#8fc1ea']};
let AZ=null;const azSak=new Map;
const rk=(A,i)=>(i+A.s0)&1,bey=(A,i,p)=>rk(A,i)?-p:p,noY=(A,i)=>`${A.t0+((i+A.s0)>>1)}${rk(A,i)?'…':'.'}`;
// kazanma şansı (yüzde). Aynı üstünlük ustada kesin kazançken 1000 puanlı oyuncuda değildir, eğri maçın puan ortalamasına göre yatar
const sans=(A,p)=>Math.abs(p)>=MATP?p>0?100:0:100/(1+Math.exp(-(.0018+.0008*kis(((A.elo?.[0]||1000)+(A.elo?.[1]||1000))/2000,.4,2.35))*p));
const azTur=(A,i)=>{const k=A.k[i];if(k===undefined)return'';if(A.oz[i])return A.oz[i];if(A.kit[i])return'kit';if(k<5)return A.h[i]===A.es[i].e.uci||k<.3?'en':k<2?'cok':'iyi';
 const b=sans(A,A.es[i].e.puan),s=sans(A,-A.es[i].z.puan);if(A.es[i].e.puan>=MATP&&-A.es[i].z.puan<MATP&&s>=50||k>=10&&A.k[i-1]>=10&&b>=65&&s>=35)return'ka';return k<10?'haf':k<20?'hat':'agr'};
const azBenim=(A,i)=>A.renk<0||rk(A,i)===A.renk;
const azYeni=o=>{const p=o.fen.split(' ');return{k:[],es:[],r:[],s2:[],m:[],iyi:{},kit:[],oz:{},cz:{},i:0,tam:0,vr:[],ck:{},s0:p[1]==='b'?1:0,t0:+p[5]||1,...o}};
function analizAc(o,n){if(!o.h.length)return;cnDur();otoDur();const don=sekme==='analiz'?AZ?.don||'ana':sekme;let A=azSak.get(o.id);if(!A){A=azYeni(o);const p=sakOku()[o.id]?.p;if(p)try{pakAc(A,p)}catch(e){A=azYeni(o)}}AZ=A;Object.assign(A,{don,bak:n??A.h.length,dal:null,dene:null,ozet:n===undefined?1:0,oyn:0,ters:o.renk===1,ad:o.ad,y:o.y});if(o.elo)A.elo=o.elo;if(o.clk)A.clk=o.clk;git('analiz');if(!A.tam)azKos(A)}
function serbestAc(fen=F0,h=[]){cnDur();otoDur();const don=sekme==='analiz'?'ana':sekme;AZ=azYeni({id:'sb'+Date.now(),h:[...h],fen,renk:-1,ad:['Beyaz','Siyah'],y:'',serbest:1});Object.assign(AZ,{don,bak:h.length,dal:null,dene:null,ozet:0,tam:1,ters:fen.split(' ')[1]==='b'&&!h.length});git('analiz')}
/* motor sonuçlarını küçültüp saklar: aynı maç bu cihazda ikinci kez anında açılır */
const pkS=s=>s?[s.puan,(s.pv?.length?s.pv:[s.uci]).slice(0,6).join(' ')]:0,pkA=x=>x?{puan:x[0],pv:x[1]?x[1].split(' '):[],uci:x[1].split(' ')[0]||''}:undefined;
const paket=A=>({k:A.k,oz:A.oz,kit:A.kit.map(x=>x?1:0),r:A.r.map(pkS),s2:A.s2.map(pkS),es:A.es.map(x=>x.der?[pkS(x.e),pkS(x.z)]:0),iyi:A.iyi,sf:A.sf,cz:A.cz,vr:A.vr.map(v=>[v.b,v.h.join(' ')]),ck:A.ck});
function pakAc(A,p){const N=A.h.length;if(p.k.length!==N||p.r.length!==N+1)throw 0;Object.assign(A,{k:p.k,oz:p.oz,kit:p.kit.map(Boolean),r:p.r.map(pkA),s2:p.s2.map(pkA),iyi:p.iyi,sf:p.sf,cz:p.cz||{},ck:p.ck||{},vr:(p.vr||[]).map(([b,h])=>({b,h:h.split(' '),n:0}))});A.es=p.es.map((x,i)=>x?{e:pkA(x[0]),z:pkA(x[1]),der:1}:{e:A.r[i],z:A.r[i+1]});A.tam=1;azBitir(A);azSak.set(A.id,A)}
const azSakla=A=>{if(A?.tam&&!A.serbest)sakYaz(A.id,paket(A))};
function azHam(A,i){const x=A.es[i],e=x?.der?x.e:A.r[i],z=x?.der?x.z:A.r[i+1],u=A.h[i];if(!u||!e||!z)return;const s=-z.puan;let k=u===e.uci?0:Math.max(0,sans(A,e.puan)-sans(A,s));if(A.kit[i]){if(k<8)k=0;else A.kit[i]=false}if(k&&e.puan>=MATP&&s<MATP)k=Math.max(k<5&&s>600?6:k,s>600?6:14);A.es[i]={e,z,der:x?.der};A.k[i]=Math.round(k*10)/10;A.m[i]=undefined}
// hamle bir taşı gerçekten feda ediyor mu
function feda(A,i){M.oku(A.fen,A.h.slice(0,i));const x=M.bul(A.h[i]);if(!x)return false;const t=M.tehdit(),sh=(M.tahta[x&127]&7)===6;if(sh)return false;const al=x>>17&1?DGR[M.tahta[x>>7&127]&7]*100:0;M.yap(x);return M.yasal().some(y=>y>>17&1&&(!t||(y>>7&127)===(x>>7&127))&&M.degis(y)-al>=200)}
// sıradan taş alma ya da geri alma: tek doğru hamle olsa da "harika" sayılmaz
function kolay(A,i){M.oku(A.fen,A.h.slice(0,i));const x=M.bul(A.h[i]);return!x||M.sayi<2||!!(x>>17&1)&&(M.degis(x)>=200||!!A.h[i-1]&&A.h[i-1].slice(2,4)===A.h[i].slice(2,4))}
const tekDogru=(A,i,e,d)=>!A.kit[i]&&A.h[i]===e.uci&&!!d&&sans(A,e.puan)-sans(A,d.puan)>=10&&e.puan<29999&&sans(A,e.puan)>=40&&sans(A,d.puan)<90;
async function azKos(A){if(A.kos)return;A.kos=1;const N=A.h.length,bos={puan:0,pv:[],uci:''},sur=()=>AZ===A,kat=[.55,1,2.6][ay('hiz')]||1;M.oku(A.fen,A.h);const bit=M.sonuc();M.oku(A.fen,[]);for(let i=0;i<N;i++){M.yap(M.bul(A.h[i]));A.kit[i]=i<40&&(i===0||A.kit[i-1])&&kitapM()!==undefined}azGoster(1);
 const birak=()=>{A.kos=0;A.i=0;A.n2=undefined},W=await motorlar();if(!sur())return birak();A.sf=W.sf;const ara=async(w,H,ms,cok)=>(await w({fen:A.fen,hamle:H,ms:ms*kat|0,cok}))?.satir||[];let s=0,j=0;const son=bit==='mat'?{...bos,puan:-30000}:bos,ms=(W.sf?N>90?170:240:N>90?200:280)*(W.length>1?1:.7);
 const tur=async w=>{while(sur()){const i=s++;if(i>N)return;if(A.r[i]&&i<N){A.i++;continue}const l=i===N&&bit?[son]:await ara(w,A.h.slice(0,i),A.kit[i]?90:ms,2);if(!sur())return;A.r[i]=l[0]||bos;A.s2[i]=l[1];A.i++;if(i)azHam(A,i-1);azHam(A,i);azCiz()}};
 await Promise.all(W.map(tur));if(!sur())return birak();for(let i=0;i<N;i++)azHam(A,i);const l=A.k.map((k,i)=>k>=5||!A.kit[i]&&k<2&&feda(A,i)||tekDogru(A,i,A.r[i],A.s2[i])&&!kolay(A,i)?i:-1).filter(i=>i>=0);A.i2=0;A.n2=l.length;
 const derin=async w=>{while(sur()){const i=l[j++];if(i===undefined)return;const H=A.h.slice(0,i),u=A.h[i],a=await ara(w,H,W.sf?600:650,3),z=i+1===N&&bit?son:(await ara(w,[...H,u],W.sf?400:480,1))[0]||bos;if(!sur())return;
  if(a[0]){A.es[i]={e:a[0],z,der:1};A.r[i]=a[0];A.s2[i]=a[1];A.r[i+1]=z;A.iyi[i]=a.filter(x=>sans(A,a[0].puan)-sans(A,x.puan)<4).map(x=>x.uci);azHam(A,i);const d=a.find(x=>x.uci!==u);if(!A.kit[i]&&A.k[i]<2&&d&&-z.puan>=0&&sans(A,d.puan)<90&&feda(A,i))A.oz[i]='mu';else if(tekDogru(A,i,a[0],d)&&!kolay(A,i))A.oz[i]='ha'}A.i2++;azCiz()}};
 await Promise.all(W.map(derin));if(!sur())return birak();A.tam=1;A.kos=0;azBitir(A);azSak.set(A.id,A);azSakla(A);
 // maçın özeti kayda geçer: Maçlarım ekranı ve istatistik buradan okur
 const ka=D.arsiv.find(x=>x.id===A.id);if(ka){const sy={},ht={},c=A.renk;A.k.forEach((k,i)=>{if(c>=0&&rk(A,i)!==c)return;const t=azTur(A,i);sy[t]=(sy[t]||0)+1;if(c>=0&&k>=10){const y=azAcik(A,i).tur;ht[y]=(ht[y]||0)+1}});Object.assign(ka,{d:c<0?null:A.d[c],dr:c<0?null:A.d[1-c],sy,ht,g:1,...(A.ac?{ac:A.ac.eco+' '+A.ac.ad}:{})});kaydet()}
 azGoster(1);panel()}
/* özet: doğruluk, bölümler, tahmini seviye, önemli anlar */
const dogL=l=>l.length?Math.round(l.reduce((t,k)=>t+kis(103.17*Math.exp(-.04354*k)-3.17,0,100),0)/l.length):0;
const SVT=[[0,100],[40,300],[55,500],[65,750],[72,1000],[78,1300],[83,1600],[88,1900],[92,2200],[96,2500],[100,2800]];
function azBitir(A){const N=A.h.length;A.ac=acilisAd(A.fen,A.h);A.d=[0,1].map(c=>dogL(A.k.filter((_,i)=>rk(A,i)===c)));A.bl=[];let b=0;M.yukle(A.fen);
 for(let i=0;i<N;i++){let n=0,g=[0,0];for(let s=0;s<120;s++){const p=s&136?0:M.tahta[s],t=p&7;if(t<2||t>5)continue;n++;if(s>>4===(p>>3?7:0))g[p>>3]++}if(b<2&&n<=6)b=2;else if(b<1&&(n<=10||i>=24||Math.min(...g)<4&&i>=12))b=1;A.bl[i]=b;M.yap(M.bul(A.h[i]))}
 A.bd=[0,1,2].map(q=>[0,1].map(c=>{const l=A.k.filter((_,i)=>rk(A,i)===c&&A.bl[i]===q);return l.length?dogL(l):null}));
 // seviye: yalnız maç ortadayken oynanan hamleler sayılır; az hamle varsa bilinen puana ya da 1000'e yaklaşır
 A.sv2=[0,1].map(c=>{const l=A.k.map((k,i)=>{const{e,z}=A.es[i],y=yuzde(e.puan);return rk(A,i)!==c||A.kit[i]||y<=5||y>=95?-1:k>0&&z?Math.max(0,y-yuzde(-z.puan)):0}).filter(k=>k>=0);const d=l.length?dogL(l):0,q=Math.max(1,SVT.findIndex(x=>x[0]>=d)),[a,x]=SVT[q-1],[e,y]=SVT[q],ham=x+(y-x)*(d-a)/(e-a),on=A.elo?.[c]||1000,w=l.length/(l.length+15);return l.length<3?null:Math.round((on+(ham-on)*w)/50)*50});
 const kit=A.kit.lastIndexOf(true);A.an=A.h.map((_,i)=>i).filter(i=>{const t=azTur(A,i);return i===kit&&i>1||(azBenim(A,i)?['mu','ha','ka','hat','agr']:['mu','agr']).includes(t)});
 // temiz maçta küçük hatalar da önemli an sayılır
 if(A.an.filter(i=>azBenim(A,i)&&A.k[i]>=5).length<3)A.an=[...A.an,...A.k.map((k,i)=>i).filter(i=>azBenim(A,i)&&azTur(A,i)==='haf').sort((a,b)=>A.k[b]-A.k[a]).slice(0,3)].sort((a,b)=>a-b);
 // düşünme süreleri (PGN'de saat varsa)
 A.sr=null;if(A.clk?.length>=N-1&&N>6){const ek=A.inc||0,bas=A.sure0||Math.max(A.clk[0]||0,A.clk[1]||0);A.sr=A.h.map((_,i)=>{const o=i>1?A.clk[i-2]:bas,y=A.clk[i];return o===undefined||y===undefined?null:Math.max(0,Math.round((o-y+ek)*10)/10)})}}
const sanN=(A,i)=>`${noY(A,i)} ${sanlar(A.fen,A.h.slice(0,i),[A.h[i]],1)}`;
function azOzetY(A){const en=f=>A.k.map((k,i)=>[k,i]).filter(([k,i])=>k>=10&&f(i)).sort((a,b)=>b[0]-a[0])[0]?.[1],o=[];
 if(A.renk<0){const i=en(()=>true);return i===undefined?'İki taraf da ciddi hata yapmadı.':`Maçın kırıldığı an ${sanN(A,i)} oldu.`}
 const d=A.d[A.renk],b=en(i=>rk(A,i)===A.renk),r=en(i=>rk(A,i)!==A.renk);o.push(d>=92?'Çok temiz oynadın.':d>=82?'İyi bir maç çıkardın.':d>=70?'İnişli çıkışlı bir maçtı.':'Zor bir maçtı, öğrenecek çok şey var.');
 if(r!==undefined&&(b===undefined||A.k[r]>A.k[b]))o.push(`Rakibin ${sanN(A,r)} ile fırsat verdi${azTur(A,r+1)&&A.k[r+1]<5?', sen de değerlendirdin':''}.`);if(b!==undefined)o.push(`En pahalı hatan ${sanN(A,b)}.`);else if(r===undefined)o.push('Ciddi bir hata yapmadın.');
 if(A.sr){const h=A.k.map((k,i)=>i).filter(i=>A.k[i]>=10&&rk(A,i)===A.renk&&A.sr[i]!==null),c=h.filter(i=>A.sr[i]<5);if(h.length>1&&c.length*2>=h.length)o.push(`${h.length} hatanın ${c.length} tanesini 5 saniyeden kısa sürede oynadın.`)}return o.join(' ')}
const azAcik=(A,i)=>acikla(A.fen,A.h.slice(0,i),A.h[i],A.es[i].e,{puan:-A.es[i].z.puan,pv:A.es[i].z.pv});
function azMetin(A,i){if(A.m[i]!==undefined)return A.m[i];const t=azTur(A,i),{e,z}=A.es[i],H=A.h.slice(0,i),u=A.h[i],ben=azBenim(A,i),en=()=>`<strong>${sanlar(A.fen,H,[e.uci],1)}</strong>`,ov=()=>ben?ovgu(A.fen,H,u):'';let m='';
 if(t==='kit')m=esc(acilisAd(A.fen,A.h.slice(0,i+1))?.ad||'Bilinen bir açılış hamlesi')+'.';else if(t==='mu')m=ben?'Taşını feda ettin ve bu en güçlü hamleydi!':'Rakibin taşını feda etti ve bu en güçlü hamleydi.';
 else if(t==='ha')m=(sans(A,e.puan)<65?'Dengeyi koruyan tek hamle buydu. ':A.s2[i]&&sans(A,A.s2[i].puan)<65?'Kazanca götüren tek hamle buydu. ':'Üstünlüğü büyüten tek hamle buydu. ')+ov();else if(t==='en')m=ov()||(ben?'En güçlü hamleyi buldun.':'Rakibin en güçlü hamleyi buldu.');
 else if(t==='cok'||t==='iyi')m=`${ov()} ${t==='iyi'||!ben?`Biraz daha iyisi ${en()}.`:''}`.trim()||`Neredeyse ${en()} kadar iyi.`;else if(!ben)m=`${t==='ka'?'Rakibin fırsatı kaçırdı':'Rakibin hatası'}. Doğrusu ${en()}.${z.uci&&A.k[i]>=10?` En iyi cevabın <strong>${sanlar(A.fen,[...H,u],[z.uci],1)}</strong>.`:''}`;
 else if(t==='haf')m=`Daha iyisi ${en()}.`;else m=(t==='ka'&&e.puan<MATP?'Rakibin hata yapmıştı, fırsatı kaçırdın. ':'')+azAcik(A,i).m;return A.m[i]=m}

/* ===== konum ve değer ===== */
const azHamleler=A=>A.dene?[...A.h.slice(0,A.dene.i),...(A.dene.u?[A.dene.u]:[])]:A.dal?[...A.h.slice(0,A.dal.b),...A.dal.h.slice(0,A.dal.n)]:A.h.slice(0,A.bak);
// canlı aramaların sonucu: konum -> {l: satırlar, d: derinlik, son: bitti}
const CN=new Map,cnK=(A,H)=>A.fen+'|'+H.join();let cnQ=null,cnW=null;
// beyazın gözünden değer; bilinmiyorsa son bilinen değer durur
function azDeger(){const A=AZ;if(A.dene)return A.r[A.dene.i]?bey(A,A.dene.i,A.r[A.dene.i].puan):0;const H=azHamleler(A),c=CN.get(cnK(A,H))?.l[0];if(c&&(A.dal||A.serbest||ay('motor')))return A.sonD=bey(A,H.length,c.puan);if(!A.dal&&!A.serbest)for(let i=A.bak;i>=0;i--)if(A.r[i])return A.sonD=bey(A,i,A.r[i].puan);return A.sonD||0}
const degerY=p=>Math.abs(p)>=30000?'mat':Math.abs(p)>=MATP?`${p<0?'−':'+'}M${Math.ceil((30000-Math.abs(p))/2)}`:`${p<0?'−':'+'}${(Math.abs(p)/100).toFixed(1).replace('.',',')}`;
function cnDur(){if(cnQ){const q=cnQ;cnQ=null;cnW?.dur(q)}}
const motAc=A=>!!A&&!A.ozet&&!A.dene&&!!ay('motor');
// ekrandaki konumu arar: motor açıkken üç satır, kapalıyken yalnız varyantın değeri
async function canli(){const A=AZ;if(!A||sekme!=='analiz'||A.ozet||A.dene||A.oyn||!(motAc(A)||A.dal||A.serbest)||!A.tam&&!A.dal)return cnDur();
 const H=azHamleler(A),k=cnK(A,H),cok=motAc(A)?3:1;if(cnQ?.k===k&&cnQ.cok===cok)return;cnDur();const v=CN.get(k);if(v?.son&&(v.cok>=cok||v.bit))return;
 M.oku(A.fen,H);const s=M.sonuc();if(s==='mat'||s==='pat'||s==='yetersiz'){CN.set(k,{l:[{puan:s==='mat'?-30000:0,uci:'',pv:[]}],d:0,son:1,bit:s});return cnCiz()}
 const q=cnQ={fen:A.fen,hamle:H,ms:cok>1?A.serbest||A.tam?5000:700:800,cok,k,akis(l,d){CN.set(k,{l,d,cok});if(cnQ===q)cnCiz()}};const W=await motorlar();if(cnQ!==q)return;cnW=W[0];const r=await cnW(q);if(CN.size>500)CN.delete(CN.keys().next().value);if(r?.satir.length)CN.set(k,{l:r.satir,d:r.d,cok,son:cnQ===q});if(cnQ===q){cnQ=null;cnCiz()}}
let cnZ=0;function cnCiz(){if(cnZ)return;cnZ=setTimeout(()=>{cnZ=0;if(!AZ||sekme!=='analiz'||AZ.ozet)return;motYaz();azOk();barYaz();if(AZ.dal||AZ.serbest)azKart()},90)}
function motYaz(){const e=$('mot'),A=AZ;if(!e||!A)return;const H=azHamleler(A),v=CN.get(cnK(A,H)),sat=v?.l||[];M.oku(A.fen,H);
 const b=v?.bit?{mat:'Mat, maç bitti.',pat:'Pat, berabere.',yetersiz:'Mat edecek taş kalmadı.'}[v.bit]:'';e.innerHTML=`<p>${v?.bit?b:`${A.sf===0?'Motor':'Stockfish'}${v?`, derinlik ${v.d}`:' düşünüyor…'}`}</p>${[0,1,2].map(i=>{const x=!v?.bit&&sat[i];if(!x)return'<div></div>';const p=bey(A,H.length,x.puan);return`<button data-a="mo:${i}"><b class="${p<0?'s':''}">${degerY(p)}</b><span>${numSan(A,H,x.pv,10)}</span></button>`}).join('')}`}
// satırı hamle numaralarıyla yazar
function numSan(A,H,pv,n=8){M.oku(A.fen,H);const o=[];let i=H.length;for(const u of pv.slice(0,n)){const m=M.bul(u);if(!m)break;o.push((rk(A,i)&&o.length?'':noY(A,i)+' ')+M.san(m));M.yap(m);i++}return o.join(' ')}

/* ===== tahtayı ve oklarını çizme ===== */
function azOk(){const A=AZ;if(!A||sekme!=='analiz')return;const H=azHamleler(A),i=A.bak-1,l=[];let roz=null;
 if(!A.dene&&!A.ozet){if(motAc(A)){const v=CN.get(cnK(A,H));(v?.l||[]).forEach((x,j)=>{if(x.uci&&(!j||Math.abs(sans(A,v.l[0].puan)-sans(A,x.puan))<12))l.unshift([...sonU(x.uci),OKR.mot[j],[24,17,12][j],[.85,.6,.5][j]])})}
  else if((A.dal||A.serbest)&&!A.oyn&&ay('ok')){const x=CN.get(cnK(A,H))?.l[0];if(x?.uci)l.push([...sonU(x.uci),OKR.en])}
  if(!A.dal&&!A.serbest&&i>=0){const t=azTur(A,i),{e,z}=A.es[i]||{};if(t&&t!=='iyi')roz=[sonU(A.h[i])[1],AZS[t][1],AZS[t][2]];if(!motAc(A)&&t&&!['kit','en','ha','mu'].includes(t)&&A.k[i]>=2){if(ay('teh')&&A.k[i]>=10&&z?.uci)l.push([...sonU(z.uci),OKR.ceza,15,.75]);if(ay('ok')&&e?.uci)l.push([...sonU(e.uci),OKR.en])}}
  if(A.dal&&A.dal.n){const s=dalSinif(A);if(s)roz=[sonU(H.at(-1))[1],AZS[s][1],AZS[s][2]]}}
 T.oklar(l,roz&&roz[2]?roz:null)}
// denenen hamlenin sınıfı: öncesi ve sonrası biliniyorsa kayba bakılır
function dalSinif(A){const d=A.dal;if(d.gec||!d.n)return'';const H=azHamleler(A),o=H.slice(0,-1),z=CN.get(cnK(A,H))?.l[0],e=CN.get(cnK(A,o))?.l[0]||(d.n===1?A.r[d.b]:null);if(!z||!e)return'';const k=e.uci===H.at(-1)?0:Math.max(0,sans(A,e.puan)-sans(A,-z.puan));return k<.3?'en':k<2?'cok':k<5?'iyi':k<10?'haf':k<20?'hat':'agr'}
function azGoster(hizli){const A=AZ;if(sekme!=='analiz'||!A)return;const l=azHamleler(A);M.oku(A.fen,l);T.cevir(!!A.ters);T.isr=A.dene?.ip&&!A.dene.u?[[M.kareNo(A.es[A.dene.i].e.uci.slice(0,2)),'isr']]:null;gosterM(sonU(l.at(-1)),hizli);
 T.cizAc=!A.ozet;const ck=l.join();T.ciz=A.ozet?[]:(A.ck[ck]??=[]);azOk();T.mod=A.oyn||A.ozet?null:{hamleler:s=>{if(A.dene?.u)return[];M.oku(A.fen,azHamleler(A));return M.tahta[s]&&M.tahta[s]>>3===M.sira?yasalU(s):[]},oyna:u=>A.dene?deneOyna(u):azOyna(u)};barYaz();barlar();canli()}
const azSes=A=>{const H=azHamleler(A);if(!H.length)return;M.oku(A.fen,H.slice(0,-1));const m=M.bul(H.at(-1));M.yap(m);hSes(m>>17&1)};
// ana maçın n. hamlesine git
function azGit(n,sessiz){const A=AZ,y=kis(n,0,A.h.length);A.oyn=0;const ileri=y===A.bak+1&&!A.dal;if(A.dene||A.ozet){A.dene=null;A.ozet=0;A.dal=null;A.bak=y;panel();azGoster();return azSec()}A.dal=null;A.bak=y;if(ileri&&!sessiz)azSes(A);azGoster();azYenile()}
function azYenile(){motYaz();azKart();azSec()}
// bir hamle ileri ya da geri; varyantın içindeyse varyantta gezer
function azAdim(d){const A=AZ;otoDur(d>0?0:1);if(A.dene)return E.azmac();if(!A.dal)return azGit(A.bak+d);A.oyn=0;const v=A.dal,n=v.n+d;if(n<1){A.dal=null;A.bak=v.b;azGoster();return azYenile()}if(n>v.h.length)return;v.n=n;if(d>0)azSes(A);azGoster();azYenile()}
function dalAc(b,h,n=h.length,ek){const A=AZ;let v=!ek&&A.vr.find(v=>v.b===b&&h.every((u,i)=>v.h[i]===u));if(!v){v={b,h:[...h],...ek};if(!ek)A.vr.push(v)}A.dal=v;v.n=n;A.bak=b}
function azOyna(u){const A=AZ;otoDur();azDeger();if(!A.dal&&u===A.h[A.bak])return azGit(A.bak+1);
 if(!A.dal&&A.serbest&&A.bak===A.h.length){A.h.push(u);A.bak++}else if(!A.dal)dalAc(A.bak,[u]);
 else{const d=A.dal;if(d.gec){dalAc(d.b,[...d.h.slice(0,d.n),u])}else if(d.h[d.n]===u)d.n++;else if(d.n===d.h.length){d.h.push(u);d.n++}else dalAc(d.b,[...d.h.slice(0,d.n),u])}
 azSes(A);azGoster();hamYaz();azYenile();azSakla(A)}
// en iyi devamı ya da hatanın cezasını tahtada oynatır
async function hatOyna(b,pv,ad){const A=AZ,no=A.oyn=Math.random(),l=[],H=A.h.slice(0,b);otoDur();for(const u of pv.slice(0,5)){M.oku(A.fen,[...H,...l]);if(!M.bul(u))break;l.push(u)}if(!l.length){A.oyn=0;return}dalAc(b,l,0,{ad,gec:1});const d=A.dal;azGoster();azYenile();for(let i=1;i<=l.length;i++){await bekle(720);if(AZ!==A||A.oyn!==no)return;d.n=i;azSes(A);azGoster();azKart()}await bekle(250);if(AZ!==A||A.oyn!==no)return;A.oyn=0;azGoster(1);azYenile()}
/* otomatik oynatma */
let otoZ=0;function otoDur(koru){if(!otoZ||koru===0)return;clearInterval(otoZ);otoZ=0;otoYaz()}
const otoYaz=()=>{const b=$('otoB');if(b){b.innerHTML=SIM(otoZ?'dur':'oynat');b.setAttribute('aria-label',otoZ?'Durdur':'Otomatik oynat')}};
function otoBas(){const A=AZ;if(otoZ)return otoDur();if(A.dene)E.azmac();if(A.dal){A.bak=A.dal.b;A.dal=null}if(A.bak>=A.h.length)azGit(0);otoZ=setInterval(()=>{if(AZ!==A||sekme!=='analiz'||A.dal||A.dene||A.ozet||A.bak>=A.h.length)return otoDur();azGit(A.bak+1);if(A.bak>=A.h.length)otoDur()},1000);otoYaz();azGit(A.bak+1)}

/* ===== Tekrar dene: hatadan önceki konumda daha iyisini bul ===== */
function deneAc(i){const A=AZ;otoDur();cnDur();A.oyn=0;A.dal=null;A.ozet=0;A.bak=i+1;A.dene={i,m:''};azGoster();panel()}
async function deneOyna(u){const A=AZ,q=A.dene,i=q.i,H=A.h.slice(0,i),{e}=A.es[i],san=sanlar(A.fen,H,[u],1);if(q.is)return;if(u===A.h[i]){q.m=`${san} maçta oynadığın hamle. Başka bir şey dene.`;T.sal();azGoster(1);return azKart()}
 const tamam=m=>{q.is=0;q.bitti=1;q.m=m;if(!q.cv)A.cz[i]=1;ses('iyi');azSakla(A);azKart()};q.u=u;azGoster();if(u===e.uci||(A.iyi[i]||[]).includes(u))return tamam(`<strong>${san}</strong> doğru! ${ovgu(A.fen,H,u)}`);
 q.is=1;azKart();const W=await motorlar(),s=(M.oku(A.fen,[...H,u]),M.sonuc()),r=s?{puan:s==='mat'?-30000:0,pv:[],uci:''}:(await W[0]({fen:A.fen,hamle:[...H,u],ms:500,cok:1}))?.satir?.[0];if(AZ!==A||A.dene!==q||!r)return;
 const k=sans(A,e.puan)-sans(A,-r.puan);if(k<3)return tamam(`<strong>${san}</strong> da iyi! ${ovgu(A.fen,H,u)}`);const a=k>=10?acikla(A.fen,H,u,{...e,puan:Math.min(e.puan,MATP-1)},{puan:-r.puan,pv:r.pv}):null;await bekle(350);if(AZ!==A||A.dene!==q)return;q.is=0;q.u=null;
 // doğru cevabı ele vermeden neden olmadığını söyle
 q.m=`<strong>${san}</strong> olmaz. ${a&&['asma','catal','mat','hesap'].includes(a.tur)?a.m:'Bundan daha güçlüsü var.'}`;ses('kotu');azGoster();azKart()}

/* ===== inceleme ekranı ===== */
const SIMGE={geri:'M15 5l-8 7 8 7',ileri:'M9 5l8 7-8 7',oynat:'M7 5l12 7-12 7z',dur:'M8 5v14M16 5v14',cevir:'M7 4v14M3.500 8L7 4l3.500 4M17 20V6M13.500 16l3.500 4 3.500-4',kalem:'M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19 4 20M14 6.500l3.500 3.500',motor:'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',paylas:'M12 15V3.500M7.500 8L12 3.500 16.500 8M5 12v8h14v-8'};
const SIM=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIMGE[k]}"/></svg>`;
const rnAv=r=>`<span class="av">${tasS(r?14:6,'aria-hidden="true"')}</span>`;
function yenenY(r){const l=T.yenen.filter(p=>p>>3!==r).map(p=>p&7).sort(),f=T.fark*(r?-1:1),ad=[...new Set(l)].map(t=>`${l.filter(x=>x===t).length} ${TAS[t].ad}`).join(', ');return`<span class="yen"${l.length?` role="img" aria-label="Aldığı taşlar: ${ad}"`:''}>${[...new Set(l)].map(t=>`<span>${l.filter(x=>x===t).map(()=>tasS(t+(r?0:8))).join('')}</span>`).join('')}${f>0?`<b>+${f}</b>`:''}</span>`}
const surY=s=>s===undefined||s===null?'':s>=3600?`${s/3600|0}:${String(s/60%60|0).padStart(2,'0')}:${String(s%60|0).padStart(2,'0')}`:`${s/60|0}:${String(s%60|0).padStart(2,'0')}`;
function barlar(){const A=sekme==='analiz'?AZ:null;$('cer').classList.toggle('oyn',!!A);for(const[id,c]of[['oyU',T.ters?0:1],['oyA',T.ters?1:0]]){const e=$(id);if(!A){e.innerHTML='';continue}let st='';if(A.clk&&!A.dal)for(let i=A.bak-1;i>=0;i--)if(rk(A,i)===c){st=surY(A.clk[i]);break}
  e.innerHTML=`${rnAv(c)}<div><span class="ad"><strong>${esc(A.ad[c])}</strong>${A.elo?.[c]?`<small>${A.elo[c]}</small>`:''}</span>${yenenY(c)}</div>${st?`<small class="sa">${st}</small>`:''}${A.d&&!A.serbest?`<b class="dog">%${A.d[c]}</b>`:''}`}}
function barYaz(){const b=$('bar'),c=$('cer'),A=sekme==='analiz'?AZ:null;c.classList.toggle('yok',!A);if(!A)return;const H=azHamleler(A);M.oku(A.fen,H);const mt=M.sonuc()==='mat',p=mt?M.sira?30000:-30000:azDeger(),y=Math.abs(p)>=MATP?p>0?100:0:kis(yuzde(p),4,96);b.classList.toggle('ters',T.ters);b.firstElementChild.style.height=y+'%';const d=b.lastElementChild;d.textContent=mt?'#':Math.abs(p)>=MATP?'M'+Math.ceil((30000-Math.abs(p))/2):(Math.abs(p)/100).toFixed(1).replace('.',',');d.className=p>=0?'b':'s';d.style[T.ters===(p>=0)?'top':'bottom']='3px';d.style[T.ters===(p>=0)?'bottom':'top']='auto'}
function azKart(){const A=AZ,k=$('azk');if(!k)return;const i=A.bak-1;let h,c='',B;
 // düğmeler yazının içinde değil, üstteki sabit yuvalarda durur; işe yaramayan sönük kalır, hiçbiri kaymaz
 const dg=(a,y,v=1,s='')=>`<button${v?` data-a="${a}"`:' disabled'}${s&&v?` class="${s}"`:''}>${y}</button>`,sn=A.an?.some(x=>x>=A.bak);
 if(A.dene){const q=A.dene;c=q.bitti?' iyi':'';h=`${q.m||`<strong>Tekrar dene.</strong> Maçta ${sanN(A,q.i)} oynadın. Daha iyisini tahtada bul.`}${q.is?' Bakıyorum…':''}`;B=dg('denip','İpucu',!q.bitti&&!q.ip&&!q.is)+dg('dencv','Cevabı göster',!q.bitti&&!q.is)+dg('azmac',q.bitti?'Maça dön':'Vazgeç')}
 else if(A.dal){const d=A.dal,H=azHamleler(A),v=CN.get(cnK(A,H)),x=v?.l[0],s=dalSinif(A);h=`<div class="azb"><strong>${d.ad||'Varyant'}</strong>${s?`<span style="background:${AZS[s][1]}">${AZS[s][0]}</span>`:''}${x?`<em>${degerY(bey(A,H.length,x.puan))}</em>`:''}</div>${d.n?numSan(A,A.h.slice(0,d.b),d.h.slice(0,d.n),24):'…'}${A.oyn?'':v?.bit?'<br>Maç burada biter.':x?.uci?`<br>En iyi devam <strong>${sanlar(A.fen,H,[x.uci],1)}</strong>.`:'<br>Bakıyorum…'}`;
  B=dg('vsil:'+A.vr.indexOf(d),'Varyantı sil',!d.gec)+dg('enoyna','En iyi hamle',!A.oyn&&!!x?.uci)+dg('azmac',A.serbest?'Geri dön':'Maça dön',1,'ana')}
 else if(A.serbest){const v=CN.get(cnK(A,azHamleler(A))),x=v?.l[0],a=acilisAd(A.fen,azHamleler(A));h=`<div class="azb"><strong>${a?esc(a.ad):A.h.length?'Serbest analiz':'Taşları oynat'}</strong>${x?`<em>${degerY(azDeger())}</em>`:''}</div>${v?.bit?'Maç burada biter.':x?.uci?`En iyi devam <strong>${sanlar(A.fen,azHamleler(A),[x.uci],1)}</strong>.`:'İki tarafı da sen oynatırsın, motor en iyi hamleyi okla gösterir.'}`;B=dg('sbgeri','Geri al',A.h.length>0)+dg('enoyna','En iyi hamle',!!x?.uci)+dg('kur','Konum kur')}
 else if(i<0)h='Başlangıç konumu. Oklarla ilerle ya da <strong>Sonraki önemli an</strong>a bas. Tahtada başka hamle de deneyebilirsin.';
 else{const t=azTur(A,i),{z}=A.es[i]||{};c=['hat','agr','ka'].includes(t)?' hata':['mu','ha'].includes(t)?' iyi':'';const sr=A.sr?.[i];h=`<div class="azb"><strong>${sanN(A,i)}</strong>${t?`<span style="background:${AZS[t][1]}">${AZS[t][0]}</span>`:''}${sr!=null?`<small>${sr<10?String(sr).replace('.',','):Math.round(sr)} sn</small>`:''}${t?`<em>${degerY(azDeger())}</em>`:''}</div>${t?azMetin(A,i):'Bu hamleye bakıyorum…'}${A.cz[i]?' <strong>Tekrarda doğrusunu buldun.</strong>':''}`;
  const kt=A.k[i]>=5&&t!=='kit';B=dg('azdene:'+i,'Tekrar dene',kt&&azBenim(A,i)&&A.tam&&!A.cz[i],'ana')+dg('azeniyi','En iyi hamle',kt)+dg('azneden','Neden kötü?',kt&&A.k[i]>=10&&z?.pv.length)}
 B??=dg('','Tekrar dene',0)+dg('','En iyi hamle',0)+dg('','Neden kötü?',0);
 if(T.kalem)B=PAL.map(([ad,r],j)=>`<button data-a="kalemr:${j}" aria-pressed="${T.kr===j}" aria-label="${ad}"><i style="background:${r}"></i></button>`).join('')+'<button data-a="kalemsil">Temizle</button>';
 k.className='koc'+c;k.innerHTML=h;const z=$('azd');z.className='azd'+(T.kalem?' pal':'');z.innerHTML=B;const s=$('azs');if(s){s.textContent=A.serbest?'Maçı analiz et':sn||!A.tam?'Sonraki önemli an':'Özete dön';s.disabled=A.serbest?A.h.length<4:!A.tam}const o=$('azo');if(o)o.hidden=!!A.serbest||A.tam&&!sn;M.oku(A.fen,azHamleler(A))}
function azGraf(){const A=AZ,g=$('azg');if(!g)return;const N=A.h.length,y=[];let s=50;for(let i=0;i<=N;i++){if(A.r[i])s=sans(A,bey(A,i,A.r[i].puan));else if(!A.tam&&i>A.i)break;y.push(s)}
 g.innerHTML=`<svg viewBox="0 0 ${N} 100" preserveAspectRatio="none" aria-hidden="true"><path fill="#fff" d="M0 100L${y.map((v,i)=>i+' '+(100-v).toFixed(1)).join('L')}L${y.length-1} 100Z"/><path d="M0 50H${N}" stroke="#8aa0b0" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="3 4"/></svg>${A.k.map((k,i)=>{const t=azTur(A,i);return y[i+1]!==undefined&&(['mu','ha','ka','hat','agr'].includes(t)&&azBenim(A,i)||t==='agr'||t==='mu')?`<i style="left:${(i+1)/N*100}%;top:${kis(100-y[i+1],6,94)}%;background:${AZS[t][1]}"></i>`:''}).join('')}${A.ozet?'':`<u style="left:${A.bak/N*100}%"></u>`}`}
const azSim=(A,i)=>{const t=azTur(A,i);return['mu','ha','haf','hat','ka','agr'].includes(t)?AZS[t][2]:''},azSn=(A,i)=>({mu:'hm',ha:'hh',haf:'h1',hat:'h2',ka:'h2',agr:'h3'})[azTur(A,i)]||'';
// hamle listesi; varyantlar ayrıldıkları hamlenin altında kendi satırında durur
function hamIc(){const A=AZ;M.oku(A.fen,[]);const S=A.h.map(u=>{const m=M.bul(u),s=M.san(m);M.yap(m);return s});let o='',no=1;const vr=b=>A.vr.map((v,j)=>{if(v.b!==b)return'';no=1;const s=sanlar(A.fen,A.h.slice(0,b),v.h,60).split(' ');return`<div class="vr">${s.map((x,n)=>`${!n||!rk(A,b+n)?`<span>${noY(A,b+n)}</span>`:''}<button data-a="azv:${j}:${n+1}">${x}</button>`).join('')}<button class="vx" data-a="vsil:${j}" aria-label="Varyantı sil">×</button></div>`}).join('');
 S.forEach((s,i)=>{o+=(no||!rk(A,i)?`<span>${noY(A,i)}</span>`:'')+`<button data-a="az:${i+1}" class="${azSn(A,i)}">${s}<sup>${azSim(A,i)}</sup></button>`;no=0;o+=vr(i)});return o+vr(A.h.length)||'<p class="sol">Hamleler burada görünecek.</p>'}
function hamYaz(){const l=$('ham');if(l)l.innerHTML=hamIc()}
function azSec(){const A=AZ,l=$('ham'),u=document.querySelector('#azg u');if(u)u.style.left=A.bak/A.h.length*100+'%';if(!l)return;l.querySelector('.bu')?.classList.remove('bu');const j=A.dal&&!A.dal.gec?A.vr.indexOf(A.dal):-1,b=l.querySelector(j>=0?`[data-a="azv:${j}:${A.dal.n}"]`:`[data-a="az:${A.bak}"]`);if(b){b.classList.add('bu');l.scrollTop=b.offsetTop-l.offsetTop-40}else l.scrollTop=0}
let azZ=0;function azCiz(){if(azZ)return;azZ=setTimeout(()=>{azZ=0;const A=AZ;if(!A||A.tam||sekme!=='analiz')return;const p=$('azp');if(p){const y=A.n2===undefined?A.i/(A.h.length+1)*.6:.6+.4*(A.n2?A.i2/A.n2:1);p.style.width=y*100+'%'}azGraf();const l=$('ham');if(l)A.k.forEach((k,i)=>{const b=l.querySelector(`[data-a="az:${i+1}"]`);if(!b)return;b.className=azSn(A,i)+(!A.dal&&A.bak===i+1?' bu':'');const s=b.querySelector('sup');if(s)s.textContent=azSim(A,i)});if($('azk')&&!A.dal&&!A.dene){azGoster(1);azKart()}},220)}
const azIs=()=>'<div class="azi" role="status">Maç inceleniyor<div><i id="azp"></i></div></div>';
function azOzetP(A){const sy=(c,t)=>{const l=A.k.map((_,i)=>i).filter(i=>rk(A,i)===c&&azTur(A,i)===t);return l.length?`<button data-a="az:${l[0]+1}" aria-label="${AZS[t][0]}, ${esc(A.ad[c])}: ${l.length}. İlkine git">${l.length}</button>`:'<b>0</b>'},yz=v=>v===null?'<b>–</b>':`<b>%${v}</b>`,cz=Object.keys(A.cz).length,d2=c=>dogL(A.k.map((k,i)=>A.cz[i]?0:k).filter((_,i)=>rk(A,i)===c));
 const ort=c=>{const l=(A.sr||[]).filter((s,i)=>s!==null&&rk(A,i)===c);return l.length?Math.round(l.reduce((a,b)=>a+b,0)/l.length)+' sn':'–'};
 return`<div class="sira"><div><h2>Maç analizi</h2><p class="sol">${esc(A.y)}</p></div><button class="gen" data-a="azkapa">Kapat</button></div>${A.tam?`<div class="koc">${azOzetY(A)}</div>`:azIs()}<div id="azg" role="img" aria-label="Maç boyunca kimin üstün olduğu"></div>
 ${A.tam?`<div class="azt"><span></span><strong>${esc(A.ad[0])}</strong><strong>${esc(A.ad[1])}</strong><span>Doğruluk</span><b class="by">%${A.d[0]}</b><b class="by">%${A.d[1]}</b>${A.sv2.some(Boolean)?`<span>Bu maçtaki seviye</span>${A.sv2.map(v=>`<b>${v||'–'}</b>`).join('')}`:''}${A.sr?`<span>Hamle başına süre</span><b>${ort(0)}</b><b>${ort(1)}</b>`:''}</div>${cz?`<p class="koc iyi">${cz} hatanı tekrar denemede düzelttin.${A.renk>=0?` Öyle oynasaydın doğruluğun %${d2(A.renk)} olurdu.`:''}</p>`:''}`:''}
 <button class="ana bsl" data-a="azbasla">${A.tam?A.an.length?`İncelemeye başla (${A.an.length} önemli an)`:'Hamlelere bak':'Beklemeden hamlelere bak'}</button>
 ${A.tam?`${A.ac?`<p class="acl"><b>${A.ac.eco}</b>${esc(A.ac.ad)}</p>`:''}<div class="azt">${AZK.map(t=>`<span><i style="background:${AZS[t][1]}">${AZS[t][2]}</i>${AZS[t][0]}</span>${sy(0,t)}${sy(1,t)}`).join('')}</div><h3>Bölümler</h3><div class="azt">${['Açılış','Orta oyun','Oyun sonu'].map((a,q)=>`<span>${a}</span>${yz(A.bd[q][0])}${yz(A.bd[q][1])}`).join('')}</div><div class="dug"><button data-a="paylas">Paylaş</button><button data-a="msil:${A.id}">${silS===A.id?'Emin misin? Sil':'Maçı sil'}</button></div><p class="sol">Seviye, bu maçtaki hamlelere bakan bir tahmindir.</p>`:''}`}
function analizP(){const A=AZ;if(!A)return'';if(A.ozet)return azOzetP(A);
 return`<div class="azu"><div class="azn"><button data-a="azd:-1" aria-label="Önceki hamle">${SIM('geri')}</button><button data-a="oto" id="otoB" aria-label="Otomatik oynat">${SIM(otoZ?'dur':'oynat')}</button><button data-a="azd:1" aria-label="Sonraki hamle">${SIM('ileri')}</button><button class="ana" data-a="azan" id="azs">Sonraki önemli an</button></div><div class="azd" id="azd"></div></div>${ay('motor')&&!A.dene?'<div id="mot"></div>':''}${A.tam?'':azIs()}<div class="koc" id="azk" aria-live="polite"></div>
 ${A.serbest?'':'<div id="azg" role="img" aria-label="Maç boyunca kimin üstün olduğu"></div>'}<div id="ham">${hamIc()}</div><button class="gen" id="azo" data-a="azozet">Özete dön</button>`}
const AE={az(n){otoDur();azGit(+n)},azd(d){azAdim(+d)},oto:otoBas,azv(x){const[j,n]=x.split(':').map(Number),A=AZ;otoDur();A.oyn=0;A.dal=A.vr[j];A.dal.n=n;A.bak=A.dal.b;azSes(A);azGoster();azYenile()},
 vsil(j){const A=AZ,v=A.vr[+j];if(!v)return;A.vr.splice(+j,1);if(A.dal===v){A.dal=null;A.bak=v.b}azGoster();hamYaz();azYenile();azSakla(A)},
 mo(i){const A=AZ,H=azHamleler(A),x=CN.get(cnK(A,H))?.l[+i];if(x?.uci)azOyna(x.uci)},enoyna(){AE.mo(0)},
 azkapa(){const A=AZ;otoDur();if(A&&!A.ozet&&!A.serbest)return AE.azozet();git(A?.don||'ana')},azozet(){otoDur();cnDur();Object.assign(AZ,{ozet:1,dal:null,dene:null,oyn:0,bak:AZ.h.length});T.kalem=0;$('panel').scrollTop=0;azGoster();panel();$('panel').scrollTop=0},
 azbasla(){const A=AZ;$('panel').scrollTop=0;azGit(0);if(A.tam&&A.an.length)AE.azan()},azan(){const A=AZ;otoDur();if(A.serbest)return E.sban();const n=A.an.find(x=>x>=A.bak);if(n===undefined)return AE.azozet();azGit(n+1)},
 azmac(){const A=AZ,d=A.dene;A.oyn=0;if(A.dal)A.bak=A.dal.b;A.dal=null;A.dene=null;azGoster();if(d)panel();else azYenile()},
 azdene(i){deneAc(+i)},denip(){AZ.dene.ip=1;azGoster(1);azKart()},dencv(){const A=AZ,q=A.dene,H=A.h.slice(0,q.i),u=A.es[q.i].e.uci;q.cv=1;q.bitti=1;q.u=u;q.m=`Doğrusu <strong>${sanlar(A.fen,H,[u],1)}</strong>. ${ovgu(A.fen,H,u)}`;ses('oyna');azGoster();azKart()},
 azeniyi(){const i=AZ.bak-1;hatOyna(i,AZ.es[i].e.pv,'En iyisi')},azneden(){hatOyna(AZ.bak,AZ.es[AZ.bak-1].z.pv,'Rakibin cevabı')},
 sbgeri(){const A=AZ;if(A.dal)return azAdim(-1);if(A.bak<A.h.length)return azGit(A.bak-1);A.h.pop();A.bak=A.h.length;azGoster();hamYaz();azYenile()},
 sban(){const A=AZ;if(A.h.length<4)return;const id='sba'+ozH(A.fen+A.h.join(''));arsivEkle({id,tur:'sb',h:A.h.join(' '),renk:-1,k:null,ad:'Serbest analiz',...(A.fen===F0?{}:{fen:A.fen})});kaydet();analizAc({id,h:[...A.h],fen:A.fen,renk:-1,ad:['Beyaz','Siyah'],y:'Serbest analiz'})},
 cevir(){if(!AZ)return;AZ.ters=!AZ.ters;azGoster(1)},motor(){ayar('motor',ay('motor')?0:1);panel();azGoster(1);aracYaz()},
 kalem(){T.kalem=T.kalem?0:1;aracYaz();azKart();$('tahta').classList.toggle('kal',!!T.kalem)},kalemr(j){T.kr=+j;azKart()},kalemsil(){T.ciz.length=0;T.okYaz()}};
const ozH=s=>[...s].reduce((t,c)=>(t*31+c.charCodeAt(0))>>>0,7).toString(36);
{const g=e=>{const k=$('azg');if(!k||!AZ||!k.contains(e.target))return false;const r=k.getBoundingClientRect();otoDur();azGit(Math.round((e.clientX-r.left)/r.width*AZ.h.length),1);return true};let s=0;document.addEventListener('pointerdown',e=>{s=!e.button&&g(e)});document.addEventListener('pointermove',e=>{if(s&&e.buttons)g(e)});document.addEventListener('pointerup',()=>{s=0});
 document.addEventListener('keydown',e=>{if(sekme!=='analiz'||!AZ||$('pay').open||e.target.closest?.('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;if(AZ.ozet){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();azGit(e.key==='ArrowRight'?0:AZ.h.length)}return}
  const f={ArrowLeft:()=>azAdim(-1),ArrowRight:()=>azAdim(1),Home:()=>AE.az(0),ArrowUp:()=>AE.az(0),End:()=>AE.az(AZ.h.length),ArrowDown:()=>AE.az(AZ.h.length),' ':()=>AZ.tam&&!AZ.serbest&&AE.azan(),f:AE.cevir,m:AE.motor,x:AE.kalemsil}[e.key.length===1?e.key.toLowerCase():e.key];if(!f||e.key===' '&&e.target.closest?.('button'))return;e.preventDefault();f()})}

/* ===== maçı içeri alma: kullanıcı adı (Chess.com, Lichess), resim (oku.js), PGN, FEN, yapıştırılan yazı ===== */
const YKB=()=>({m:'',not:'',renk:0,is:null,p:null,ad:['Beyaz','Siyah'],l:null});
let YK=YKB(),CK={l:null,not:'',is:0,ad:''}; // CK: kullanıcı adıyla çekilen maç listesi
const taslarEn={N:'A',B:'F',R:'K',Q:'V',K:'Ş'},taslarS={'♘':'A','♞':'A','♗':'F','♝':'F','♖':'K','♜':'K','♕':'V','♛':'V','♔':'Ş','♚':'Ş','♙':'','♟':''};
const SAAT={bullet:'Bullet',ultraBullet:'Bullet',blitz:'Yıldırım',rapid:'Hızlı',classical:'Klasik',daily:'Günlük',correspondence:'Günlük'};
// geçerli bir konumsa tam FEN'i, değilse boş döner
function fenGec(s){const p=String(s).trim().split(/\s+/),r=(p[0]||'').split('/');if(r.length!==8||!r.every(x=>/^[1-8pnbrqkPNBRQK]+$/.test(x)&&[...x].reduce((t,c)=>t+(+c||1),0)===8))return'';if((p[0].match(/k/g)||[]).length!==1||(p[0].match(/K/g)||[]).length!==1||/p/i.test(r[0]+r[7]))return'';
 const at=(x,y)=>{let i=0;for(const c of r[8-y]){if(+c)i+=+c;else if(i++===x)return c}return''},rok=[...(/^[KQkq]+$/.test(p[2]||'')?p[2]:'')].filter(c=>at(4,c<'a'?1:8)===(c<'a'?'K':'k')&&at(/k/i.test(c)?7:0,c<'a'?1:8)===(c<'a'?'R':'r')).join('')||'-',f=[p[0],p[1]==='b'?'b':'w',rok,/^[a-h][36]$/.test(p[3]||'')?p[3]:'-',/^\d+$/.test(p[4]||'')?p[4]:'0',/^[1-9]\d*$/.test(p[5]||'')?p[5]:'1'].join(' ');M.yukle(f);return M.saldiri(M.sah[M.sira^1],M.sira)?'':f}
const pgnBol=y=>y.replace(/\r/g,'').split(/\n(?=\s*\[Event\s)/).filter(x=>/\S/.test(x));
// yazıdan hamleler. İngilizce ve Türkçe harfleri dener, uzun okunanı seçer: {h, hata: anlaşılmayan ilk parça, bas: başlıklar, fen, clk}
function pgnOku(y){const bas={},clk=[...y.matchAll(/\[%clk\s+(\d+):(\d+):([\d.]+)\]/g)].map(m=>m[1]*3600+m[2]*60+ +m[3]);let g=y.replace(/\[(\w+)\s+"([^"]*)"\]/g,(_,a,b)=>{bas[a]=b;return' '}).replace(/\{[^}]*\}/g,' ').replace(/;[^\n]*/g,' ');for(let e='';e!==g;)[e,g]=[g,g.replace(/\([^()]*\)/g,' ')];
 const fen=bas.FEN&&fenGec(bas.FEN)||F0,l=g.replace(/\$\d+/g,' ').replace(/(\d+)\s*\.+/g,' ').split(/[\s,|]+/).filter(t=>t&&!/^(1-0|0-1|1\/2-1\/2|½-½|\*|e\.p\.|[!?+=#-]+)$/.test(t)),sade=s=>s.replace(/[x:=+#!?]|e\.p\.$/g,'').replace(/[Oo]/g,'0');
 let en={h:[]};for(const tr of[0,1]){const h=[];let hata='';M.yukle(fen);for(const t0 of l){let t=t0.replace(/[♔-♟]/g,c=>taslarS[c]);if(!tr)t=t.replace(/[NBRQK](?!-)/g,c=>taslarEn[c]);t=sade(t);const Y=M.yasal();let m=Y.filter(x=>sade(M.san(x))===t);if(!m.length){const u=/^([AFKVŞ]?)([a-h]?[1-8]?)([a-h][1-8])$/.exec(t);if(u)m=Y.filter(x=>{const s=sade(M.san(x)),v=M.uci(x);return(/^[AFKVŞ]/.exec(s)?.[0]||'')===u[1]&&v.slice(2,4)===u[3]&&v.length<5&&[...u[2]].every(c=>v.slice(0,2).includes(c))})}if(!m.length&&/^[a-h][1-8][a-h][1-8][nbrq]?$/.test(t0))m=[M.bul(t0)].filter(Boolean);if(m.length!==1){hata=t0;break}h.push(M.uci(m[0]));M.yap(m[0])}if(h.length>en.h.length||!en.l)en={h,hata,l};if(!hata)break}
 return{...en,bas,fen,clk:clk.length&&Math.abs(clk.length-en.h.length)<2?clk:null}}
const pgnYaz=(h,fen=F0)=>{M.yukle(fen);let i=M.sira,n=M.tam;return h.map((u,j)=>{const m=M.bul(u),s=M.san(m),o=(i?j?'':n+'… ':n+'. ')+s;M.yap(m);if(i)n++;i^=1;return o}).join(' ')};
const benim=ad=>{const s=String(ad||'').toLowerCase();return!!s&&[ay('cc'),ay('li'),D.nick,...(D.adlar||[])].some(x=>x&&x.toLowerCase()===s)};
let okuW=null;
async function griAl(f){const b=await createImageBitmap(f),k=Math.min(1,3000/Math.max(b.width,b.height)),w=Math.round(b.width*k),h=Math.round(b.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(b,0,0,w,h);const d=x.getImageData(0,0,w,h).data,g=new Uint8Array(w*h);for(let i=0;i<g.length;i++)g[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114+.5;return{g,w,h}}
async function dosyaAl(fl){fl=[...fl];if(!fl.length||YK.is)return;YK=YKB();const res=fl.filter(f=>/^image\//.test(f.type)),is=YK.is={y:0};git('yukle');
 const bitir=(m,n)=>{if(YK.is!==is)return;YK.is=null;if(m!==null)YK.m=m;YK.not=n;if(sekme==='yukle')panel()};
 if(!res.length){const y=await fl[0].text().catch(()=>''),l=pgnBol(y);YK.is=null;if(l.length>1){YK.l=l.slice(0,60).map(pgnSatir).filter(Boolean);if(YK.l.length>1)return panel();YK.l=null}const p=pgnOku(y);if(!p.h.length){const f=fenGec(y);if(f)return serbestAc(f);YK.is=is;return bitir(null,'Bu dosyada maç bulamadım. PGN dosyası ya da hamle listesinin resmini seç.')}pgnBas(p);YK.is=is;return bitir(pgnYaz(p.h,p.fen),p.hata?`${(p.h.length>>1)+1}. hamledeki "${p.hata}" anlaşılmadı, gerisini elle ekleyebilirsin.`:`${p.h.length+1>>1} hamle okundu.`)}
 okuW?.terminate();const w=okuW=new Worker('oku.js?fb2c31e9');
 try{const veri=await Promise.all(res.slice(0,6).map(griAl)),s=await new Promise((r,x)=>{w.onmessage=e=>{const d=e.data;if(d.hata)x(Error(d.hata));else if(d.s)r(d.s);else{is.y=d.y;const p=$('ykp');if(p)p.style.width=5+d.y*95+'%'}};w.onerror=()=>x(Error('işçi'));w.postMessage({res:veri,url:'oku.bin?bfcabf5c'})});
  const n=s.h.length;bitir(n>1?pgnYaz(s.h):null,n<2?'Bu resimde hamle listesi bulamadım. Yalnız hamle listesi görünecek şekilde kırpıp tekrar dene.':s.atlanan?`${n+1>>1} hamle okundu ama bazı yerler okunamadı. Aşağıdan kontrol et, yanlışsa düzelt.`:`${n+1>>1} hamle okundu. Yine de bir göz at.`)}
 catch(e){bitir(null,'Resim okunamadı. Başka bir resim dene ya da hamleleri yapıştır.')}w.terminate();if(okuW===w)okuW=null}
const SONC={'1-0':1,'0-1':0,'1/2-1/2':.5};
// başlıklardan adları, kimin sen olduğunu bulur
function pgnBas(p){const b=p.bas;YK.p=p;if(b.White||b.Black)YK.ad=[(b.White||'Beyaz').slice(0,24),(b.Black||'Siyah').slice(0,24)];if(benim(b.Black)&&!benim(b.White))YK.renk=1;else if(benim(b.White))YK.renk=0}
const pgnSatir=pgn=>{const t=k=>new RegExp(`\\[${k}\\s+"([^"]*)"\\]`).exec(pgn)?.[1]||'';return/\d\s*\./.test(pgn.replace(/\[[^\]]*\]/g,''))?{w:t('White')||'Beyaz',b:t('Black')||'Siyah',we:+t('WhiteElo')||0,be:+t('BlackElo')||0,k:SONC[t('Result')]??null,t:Date.parse((t('UTCDate')||t('Date')).replace(/\./g,'-'))||0,tc:'',u:t('Link')||t('Site'),pgn}:null};

/* ----- kullanıcı adıyla maç listesi. İstek doğrudan tarayıcıdan gider, araya bizim sunucumuz girmez ----- */
const cekAl=async(u,o)=>{let r;try{r=await fetch(u,{signal:AbortSignal.timeout(25000),...o})}catch(e){throw'ag'}if(r.status===404||r.status===410)throw'yok';if(r.status===429)throw'cok';if(!r.ok)throw'ag';return r};
const CEK={
 async cc(ad){const a=(await(await cekAl(`https://api.chess.com/pub/player/${encodeURIComponent(ad.toLowerCase())}/games/archives`)).json()).archives||[];let l=[];for(const u of a.slice(-4).reverse()){if(l.length>=20)break;if(!String(u).startsWith('https://api.chess.com/'))continue;l.push(...((await(await cekAl(u)).json()).games||[]).filter(g=>g.rules==='chess'&&g.pgn).reverse())}
  return l.slice(0,20).map(g=>({w:g.white?.username||'Beyaz',b:g.black?.username||'Siyah',we:g.white?.rating||0,be:g.black?.rating||0,k:g.white?.result==='win'?1:g.black?.result==='win'?0:.5,t:(g.end_time||0)*1000,tc:SAAT[g.time_class]||'',u:g.url||'',pgn:g.pgn}))},
 async li(ad){const y=await(await cekAl(`https://lichess.org/api/games/user/${encodeURIComponent(ad)}?max=20&clocks=true&pgnInJson=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence`,{headers:{Accept:'application/x-ndjson'}})).text();
  return y.trim().split('\n').filter(Boolean).map(x=>JSON.parse(x)).filter(g=>g.pgn&&g.variant==='standard').map(g=>{const o=c=>g.players?.[c]||{};return{w:o('white').user?.name||'Beyaz',b:o('black').user?.name||'Siyah',we:o('white').rating||0,be:o('black').rating||0,k:g.winner==='white'?1:g.winner==='black'?0:.5,t:g.lastMoveAt||g.createdAt||0,tc:SAAT[g.speed]||'',u:'https://lichess.org/'+g.id,pgn:g.pgn}})}};
async function macCek(){const kay=ay('kay'),ad=(ay(kay)||'').trim();if(!ad||!SITE)return;const is=CK={l:null,not:'',is:1,ad:kay+ad};if(sekme==='ana')panel();try{const l=await CEK[kay](ad);if(CK!==is)return;CK.l=l;CK.not=l.length?'':'Bu hesapta bitmiş maç yok.'}catch(e){if(CK!==is)return;CK.not={yok:`"${ad}" adında bir hesap bulamadım. Yazılışını kontrol et.`,cok:'Çok sık istek oldu. Bir dakika sonra tekrar dene.'}[e]||'Maçlar alınamadı. Bağlantını kontrol edip tekrar dene.'}CK.is=0;if(sekme==='ana')panel()}
const gunY=t=>t?new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'short',...(new Date(t).getFullYear()===new Date().getFullYear()?{}:{year:'numeric'})}):'';
const sonucR=k=>k===null||k===undefined?'':`<i class="snc ${k===1?'g':k?'b':'m'}">${k===1?'Kazandın':k?'Berabere':'Kaybettin'}</i>`;
const cekSatir=(g,i,dz)=>{const c=benim(g.b)&&!benim(g.w)?1:benim(g.w)?0:-1,r=c<0?`${g.w} - ${g.b}`:c?g.w:g.b,e=c<0?0:c?g.we:g.be,k=c<0||g.k===null?null:c?1-g.k:g.k,v=g.u&&D.arsiv.find(x=>x.u===g.u&&x.d!=null);return`<button data-a="${dz}:${i}">${tasS(c===1?14:6,'aria-hidden="true"')}<span><strong>${esc(r)}${e?` <small>${e}</small>`:''}</strong><small>${[g.tc,gunY(g.t)].filter(Boolean).join(', ')}</small></span><em>${v?`%${v.d}`:sonucR(k)}</em></button>`};

/* ----- içeri alınan maçı kaydedip analizi açar ----- */
// maçın nasıl bittiği: PGN'deki Termination satırından
const BITIS=[[/resign/i,'terk'],[/checkmate/i,'mat'],[/on time|time forfeit|timeout/i,'süre'],[/abandon/i,'oyundan ayrılma'],[/agreement/i,'anlaşma'],[/stalemate/i,'pat'],[/repetition/i,'konum tekrarı'],[/insufficient/i,'yetersiz taş'],[/50|fifty/i,'elli hamle']];
const bitisAd=t=>(BITIS.find(x=>x[0].test(t||''))||[])[1]||'';
function macAc(p,renk,ek={}){const b=p.bas||{},ad=ek.ad||[(b.White||'Beyaz').slice(0,24),(b.Black||'Siyah').slice(0,24)];M.oku(p.fen,p.h);const s=M.sonuc(),kb=s==='mat'?M.sira?1:0:s&&s!=='tekrar'?.5:ek.k??SONC[b.Result]??null,k=kb===null||renk<0?kb:renk?1-kb:kb,bt=s==='mat'?'mat':bitisAd(b.Termination),gt=ek.t||Date.parse((b.UTCDate||b.Date||'').replace(/\./g,'-'))||0,elo=+b.WhiteElo&&+b.BlackElo?[+b.WhiteElo,+b.BlackElo]:ek.elo||null;
 // aynı hamlelerle biten iki ayrı kısa maç karışmasın: siteden gelen maç adresiyle tanınır, daha önce elle eklenmişse o kayıt sürer
 const hid='dis'+ozH((p.fen===F0?'':p.fen)+p.h.join(''))+(renk<0?'':renk),esk=ek.u&&(D.arsiv.find(x=>x.u===ek.u)||D.arsiv.find(x=>x.id===hid&&!x.u)),id=esk?esk.id:ek.u?'dis'+ozH(ek.u)+(renk<0?'':renk):hid,tc=/^(\d+)(?:\+(\d+))?$/.exec(b.TimeControl||''),e={id,tur:'dis',h:p.h.join(' '),renk,k,ad:renk<0?ad.join(' - '):ad[1-renk],...(renk>=0&&!/^(Beyaz|Siyah)$/.test(ad[renk])?{ben:ad[renk]}:{}),...(elo?{elo}:{}),...(p.fen===F0?{}:{fen:p.fen}),...(bt?{bt}:{}),...(ek.u?{u:ek.u}:{}),...(gt?{gt}:{}),...(p.clk?{c:p.clk.map(x=>Math.round(x*10)).join(','),sc:tc?[+tc[1],+(tc[2]||0)]:null}:{})};
 if(p.h.length>3){arsivEkle(e);kaydet()}arsAc(D.arsiv.find(x=>x.id===id)||e)}
function yukleP(){if(YK.l)return`${baslik('Hangi maç?')}<div class="lis mcl">${YK.l.map((g,i)=>cekSatir(g,i,'dosmac')).join('')}</div>`;
 return`${baslik(YK.is?'Resim okunuyor':YK.not?'Hamleleri kontrol et':'Hamleleri yapıştır')}${YK.is?'<div class="azi" role="status">Hamleler okunuyor<div><i id="ykp" style="width:5%"></i></div></div>':''}
 ${YK.not?`<p class="${/^\d+ hamle okundu\./.test(YK.not)?'koc iyi':'not'}" role="status">${esc(YK.not)}</p>`:YK.is?'':'<p class="sol">PGN, hamle listesi ya da FEN yapıştır.</p>'}<label class="gir">Hamleler<textarea id="ykm" rows="7" spellcheck="false" autocomplete="off" placeholder="1. e4 e5 2. Af3 Ac6 …">${esc(YK.m)}</textarea></label>
 <h3>Sen hangisisin?</h3><div class="dug uc rnk" role="group" aria-label="Sen hangisisin?">${[6,14].map((p,i)=>`<button data-a="ykr:${i}" aria-pressed="${YK.renk===i}">${tasS(p,'aria-hidden="true"')}<span>${esc(YK.ad[i])}</span></button>`).join('')}<button data-a="ykr:-1" aria-pressed="${YK.renk<0}"><span>Hiçbiri</span></button></div><button class="ana bsl" data-a="ykbas" ${YK.is?'disabled':''}>Analiz et</button>`}
function ykBasla(){const y=YK.m.trim(),f=fenGec(y);if(f)return serbestAc(f);const li=/lichess\.org\/([a-zA-Z0-9]{8})/.exec(y);if(li&&!/\d\./.test(y)&&SITE)return liAl(li[1]);if(/^https?:\/\/\S*chess\.com\S*$/.test(y)){YK.not='Chess.com bağlantısından maç açılamıyor. Analiz sayfasında kullanıcı adını yaz, maçların listelensin.';return panel()}
 let p=pgnOku(YK.m);if(YK.p&&!p.bas.White&&p.fen===F0&&p.h.join()===YK.p.h.join())p=YK.p;else if(p.h.length<2&&YK.p?.fen!==F0&&YK.p)p=YK.p;if(p.bas.White||p.bas.Black)YK.ad=[(p.bas.White||'Beyaz').slice(0,24),(p.bas.Black||'Siyah').slice(0,24)];
 if(p.hata||p.h.length<2){YK.not=p.hata?`${(p.h.length>>1)+1}. hamledeki "${p.hata}" burada oynanamıyor. Onu ya da öncesini düzeltip tekrar dene.`:'Önce hamleleri yapıştır ya da bir resim seç.';return panel()}
 if(YK.renk>=0&&!/^(Beyaz|Siyah)$/.test(YK.ad[YK.renk])&&!benim(YK.ad[YK.renk]))D.adlar=[YK.ad[YK.renk],...(D.adlar||[])].slice(0,8);const r=YK.renk,ad=YK.ad.map((a,i)=>i===r&&/^(Beyaz|Siyah)$/.test(a)?'Sen':i===1-r&&/^(Beyaz|Siyah)$/.test(a)?'Rakip':a);YK=YKB();macAc(p,r,{ad})}
async function liAl(id){YK.is={y:0};YK.not='';panel();try{const y=await(await cekAl(`https://lichess.org/game/export/${id}?clocks=true&evals=false`,{headers:{Accept:'application/x-chess-pgn'}})).text(),p=pgnOku(y);YK.is=null;if(p.h.length<2)throw 0;pgnBas(p);YK.m=pgnYaz(p.h,p.fen);YK.not=`${p.h.length+1>>1} hamle okundu.`}catch(e){YK.is=null;YK.not='Bu maç alınamadı. Bağlantıyı kontrol et.'}if(sekme==='yukle')panel()}

/* ----- konum kurma ----- */
let KU=null;const KUT=[6,5,4,3,2,1];
function kurAc(fen=F0){KU={sec:5,sira:fen.split(' ')[1]==='b'?1:0,not:''};M.yukle(fen);KU.b=Int8Array.from(M.tahta);git('kur')}
const kurFen=()=>{let o='';for(let y=7;y>=0;y--){let n=0;for(let x=0;x<8;x++){const p=KU.b[y*16+x];if(p){o+=(n||'')+'.PNBRQK..pnbrqk'[p];n=0}else n++}o+=(n||'')+(y?'/':'')}return`${o} ${KU.sira?'b':'w'} KQkq - 0 1`};
function kurCiz(){T.cevir(false);T.sahK=-1;T.goster(KU.b,null,1);let son=-1;T.mod={kare(s,sur){if(sur&&s===son)return;const p=KU.sec,ayni=KU.b[s]===p;if(!sur)KU.sil=ayni;KU.b[s]=KU.sil?0:p;son=s;KU.not='';T.goster(KU.b,null,1);if(!sur)panel()},birak(){son=-1}}}
function kurP(){return`${baslik('Konum kur')}<div class="pls">${[0,8].flatMap(r=>KUT.map(t=>t+r)).map(p=>`<button data-a="kursec:${p}" aria-pressed="${KU.sec===p}" aria-label="${p>7?'Siyah':'Beyaz'} ${TAS[p&7].ad}">${tasS(p,'aria-hidden="true"')}</button>`).join('')}</div><p class="${KU.not?'not':'sol'}" role="status">${KU.not||'Taşı seç, kareye dokun. Yine dokun, kalksın.'}</p>
 <div class="dug uc" role="group" aria-label="Sıra kimde"><button data-a="kursira:0" aria-pressed="${!KU.sira}">Sıra beyazda</button><button data-a="kursira:1" aria-pressed="${!!KU.sira}">Sıra siyahta</button></div><div class="dug uc"><button data-a="kurbos">Tahtayı boşalt</button><button data-a="kurbas">Başlangıç dizilişi</button></div><button class="ana bsl" data-a="kurtamam">Bu konumu analiz et</button>`}

/* ----- ana ekran ----- */
const satir=(a,s,ad,ac,p='')=>`<button data-a="${a}">${s}<span><strong>${ad}</strong><small>${ac}</small></span><em>${p}</em></button>`,baslik=(ad,geri='sekme:ana')=>`<div class="sira"><h2>${ad}</h2><button class="gen" data-a="${geri}">Geri</button></div>`;
const iks=k=>`<i class="iks">${SIM(k)}</i>`;
SIMGE.resim='M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.500 9.500h.01';SIMGE.yaz='M6 3.500h8l4 4V20.500H6zM9 12h6M9 16h6';SIMGE.tahta='M4 4h16v16H4zM12 4v16M4 12h16';SIMGE.kur='M12 5v14M5 12h14';
function anaP(){const kay=ay('kay'),son=D.arsiv[0];let c='';if(SITE){if(CK.is)c='<div class="azi" role="status">Maçların geliyor…</div>';else if(CK.not)c=`<p class="not" role="status">${esc(CK.not)}</p>`;else if(CK.l)c=`<div class="lis mcl">${CK.l.slice(0,CK.tum?20:6).map((g,i)=>cekSatir(g,i,'cekmac')).join('')}</div>${CK.l.length>6&&!CK.tum?`<button data-a="cektum" style="width:100%">Hepsini göster (${CK.l.length})</button>`:''}`}
 return`<h2>Maçını analiz et</h2>${SITE?`<div class="dug uc" role="group" aria-label="Site"><button data-a="kay:cc" aria-pressed="${kay==='cc'}">Chess.com</button><button data-a="kay:li" aria-pressed="${kay==='li'}">Lichess</button></div><form id="cekf" class="katil"><label class="gir">Kullanıcı adın<input id="cad" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(ay(kay)||'')}"></label><button class="ana">Maçlarımı getir</button></form>${c}<h3>Başka yoldan ekle</h3>`:''}
 <div class="lis buy">${satir('yksec',iks('resim'),'Resim ya da PGN seç','Hamle listesinin ekran görüntüsü yeter')}${satir('ykyaz',iks('yaz'),'Hamleleri yapıştır','PGN, hamle listesi ya da FEN')}${satir('bos',iks('tahta'),'Boş tahta','İki tarafı da sen oynat, motor göstersin')}${satir('kur',iks('kur'),'Konum kur','Taşları istediğin gibi diz')}</div>
 ${son?`<h3>Son analizin</h3><div class="lis mcl">${arsSatir(son)}</div>`:''}`}
Object.assign(AE,{yksec(){$('ykd').click()},ykyaz(){YK=YKB();git('yukle');$('ykm')?.focus()},ykr(i){YK.renk=+i;panel()},ykbas:ykBasla,bos(){serbestAc()},
 kay(k){ayar('kay',k);CK={l:null,not:'',is:0};panel();if(ay(k))macCek()},cektum(){CK.tum=1;panel()},cekmac(i){cekAc(CK.l[+i])},dosmac(i){cekAc(YK.l[+i])},
 kur(){const A=sekme==='analiz'?AZ:null;let f=F0;if(A){M.oku(A.fen,azHamleler(A));f=M.fen()}kurAc(f)},kursec(p){KU.sec=+p;panel()},kursira(s){KU.sira=+s;KU.not='';panel()},kurbos(){KU.b.fill(0);kurCiz();panel()},kurbas(){M.yukle(F0);KU.b=Int8Array.from(M.tahta);kurCiz();panel()},
 kurtamam(){const f=fenGec(kurFen());if(f)return serbestAc(f);KU.not='Bu konum kurallı değil. İki tarafın da bir şahı olmalı, piyon kenar sırada duramaz, sırası olmayanın şahı tehdit altında olamaz.';panel()}});
function cekAc(g){const p=pgnOku(g.pgn),c=benim(g.b)&&!benim(g.w)?1:benim(g.w)?0:-1;if(p.h.length<2){const n='Bu maçta analiz edilecek kadar hamle yok.';if(sekme==='ana')CK.not=n;else{YK.l=null;YK.not=n}return panel()}macAc(p,c,{ad:[g.w,g.b],k:g.k,u:g.u,t:g.t,elo:g.we&&g.be?[g.we,g.be]:null})}
document.addEventListener('change',e=>{if(e.target.id==='ykd'){const f=[...e.target.files];e.target.value='';dosyaAl(f)}});document.addEventListener('input',e=>{if(e.target.id==='ykm')YK.m=e.target.value});
document.addEventListener('submit',e=>{if(e.target.id!=='cekf')return;e.preventDefault();ayar(ay('kay'),$('cad').value.trim().replace(/^@/,''));$('cad').blur();macCek()});
const almaE=()=>sekme==='ana'||sekme==='yukle';
document.addEventListener('paste',e=>{if(!almaE())return;const f=[...e.clipboardData?.files||[]].filter(f=>/^image\//.test(f.type));if(f.length){e.preventDefault();return dosyaAl(f)}const y=e.clipboardData?.getData('text')||'';if(sekme==='ana'&&!e.target.closest?.('input')&&y.length>10){e.preventDefault();YK=YKB();YK.m=y;const p=pgnOku(y);if(p.h.length)pgnBas(p);git('yukle')}});
document.addEventListener('dragover',e=>{if(almaE())e.preventDefault()});document.addEventListener('drop',e=>{if(almaE()&&e.dataTransfer?.files.length){e.preventDefault();dosyaAl(e.dataTransfer.files)}});

/* ----- paylaşma ----- */
const ingSan=s=>s.replace(/^[AFKVŞ]/,c=>({A:'N',F:'B',K:'R',V:'Q','Ş':'K'})[c]).replace(/=([AFKV])/,(_,c)=>'='+({A:'N',F:'B',K:'R',V:'Q'})[c]).replace(/0/g,'O');
function pgnCik(A){const son=(()=>{M.oku(A.fen,A.h);const s=M.sonuc();if(s==='mat')return M.sira?'1-0':'0-1';const a=D.arsiv.find(x=>x.id===A.id),k=a?.k;if(k==null)return'*';const b=a.renk===1?1-k:k;return b===1?'1-0':b?'1/2-1/2':'0-1'})(),t=(k,v)=>`[${k} "${String(v).replace(/["\\]/g,'')}"]`,NAG={mu:'$3',ha:'$1',haf:'$6',hat:'$2',ka:'$2',agr:'$4'};
 const o=[t('Event',A.serbest?'Hamle analiz':'Maç'),t('White',A.ad[0]),t('Black',A.ad[1]),...(A.elo?[t('WhiteElo',A.elo[0]),t('BlackElo',A.elo[1])]:[]),t('Result',son),...(A.ac?[t('ECO',A.ac.eco)]:[]),...(A.fen===F0?[]:[t('SetUp',1),t('FEN',A.fen)])].join('\n');M.oku(A.fen,[]);let g='';const H=[];
 A.h.forEach((u,i)=>{const m=M.bul(u),s=ingSan(M.san(m));M.yap(m);H.push(u);const y=[];if(A.k[i]!==undefined&&A.r[i+1]){const p=bey(A,i+1,A.r[i+1].puan);if(Math.abs(p)<30000)y.push(`[%eval ${Math.abs(p)>=MATP?'#'+(p<0?'-':'')+Math.ceil((30000-Math.abs(p))/2):(p/100).toFixed(2)}]`)}const c=A.ck[H.join()]||[],q=c.filter(x=>x.a===x.z).map(x=>'YGRB'[x.r]+M.kare(x.a)),w=c.filter(x=>x.a!==x.z).map(x=>'YGRB'[x.r]+M.kare(x.a)+M.kare(x.z));if(q.length)y.push(`[%csl ${q}]`);if(w.length)y.push(`[%cal ${w}]`);
  g+=`${!rk(A,i)?A.t0+((i+A.s0)>>1)+'. ':i?'':A.t0+'... '}${s} ${NAG[azTur(A,i)]?NAG[azTur(A,i)]+' ':''}${y.length?`{${y.join('')}} `:''}`});return`${o}\n\n${g}${son}\n`}
// bağlantıda her hamle 2 bayt: nereden 6 bit, nereye 6 bit, terfi 3 bit
const ADR=()=>location.origin+location.pathname,kareS=k=>(k.charCodeAt(1)-49)*8+k.charCodeAt(0)-97,sKare=n=>'abcdefgh'[n&7]+((n>>3)+1);
function bagYap(A){const b=A.h.flatMap(u=>{const n=(kareS(u.slice(0,2))<<9)|(kareS(u.slice(2,4))<<3)|('.nbrq'.indexOf(u[4]||'.'));return[n>>8,n&255]});return`${ADR()}#m=${btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}~${A.renk}~${A.ad.map(encodeURIComponent).join('~')}`}
function bagOku(s){const m=/^#m=([\w-]+)~(-?\d)~([^~]*)~([^~]*)$/.exec(s);if(!m)return null;try{const b=atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),h=[];M.yukle(F0);for(let i=0;i+1<b.length&&i<1200;i+=2){const n=b.charCodeAt(i)<<8|b.charCodeAt(i+1),u=sKare(n>>9&63)+sKare(n>>3&63)+('.nbrq'[n&7]||'').replace('.',''),x=M.bul(u);if(!x)break;h.push(M.uci(x));M.yap(x)}return h.length>1?{h,renk:kis(+m[2],-1,1),ad:[m[3],m[4]].map(x=>decodeURIComponent(x).slice(0,24)||'Oyuncu')}:null}catch(e){return null}}
Object.assign(AE,{paylas(){const A=AZ;if(!A)return;const bag=SITE&&A.fen===F0&&A.h.length>1;$('pay').innerHTML=`<h2>Paylaş</h2>${bag?'<button class="ana" data-a="kop:bag">Bağlantıyı kopyala</button><p class="sol">Açan kişi aynı maçı kendi cihazında analiz eder.</p>':''}${A.h.length?"<button data-a=\"kop:pgn\">PGN'i kopyala</button>":''}<button data-a="kop:fen">Bu konumu kopyala (FEN)</button><button data-a="paykapa">Kapat</button>`;$('pay').showModal()},
 async kop(k){const A=AZ,b=document.activeElement;let y='';if(k==='bag')y=bagYap(A);else if(k==='pgn')y=pgnCik(A);else{M.oku(A.fen,azHamleler(A));y=M.fen()}const e=document.querySelector(`#pay [data-a="kop:${k}"]`);try{await navigator.clipboard.writeText(y);if(e)e.textContent='Kopyalandı'}catch(x){const t=document.createElement('textarea');t.readOnly=true;t.rows=4;t.value=y;e?.replaceWith(t);t.select()}},paykapa(){$('pay').close()}});

/* ===== Maçlarım ===== */
const SVA=['','Acemi','Çaylak','Meraklı','Mahalle şampiyonu','Kulüp oyuncusu','Turnuva oyuncusu','Usta adayı','Usta'],HTY={mat:'Mata izin vermek',kacmat:'Matı kaçırmak',asma:'Taşı boşta bırakmak',catal:'Çatala düşmek',hesap:'Birkaç hamle ötesini görmemek',firsat:'Kazanç fırsatını kaçırmak',konum:'Zayıf hamle seçmek'};
let silS='',sifS=0;
const arsRk=o=>o.tur==='pc'?SVA[o.sv]||'Bilgisayar':o.tur==='yan'?'Aynı cihazda':o.ad||'Rakip';
const arsAd=o=>{if(o.tur==='yan'||o.tur==='sb')return['Beyaz','Siyah'];if(!(o.renk>=0)){const l=String(o.ad||'').split(' - ');return[l[0]||'Beyaz',l[1]||'Siyah']}const b=o.ben||(D.nick||'').trim()||'Sen',r=arsRk(o);return o.renk?[r,b]:[b,r]};
const kSonuc=o=>o.tur==='yan'||!(o.renk>=0)?null:o.k??null;
function arsAc(o,n){const k=kSonuc(o),y=arsRk(o)+(k===null?'':k===1?', kazandın':k?', berabere':', kaybettin')+(k!==null&&o.bt?` (${o.bt})`:''),c=o.c?o.c.split(',').map(x=>x/10):null;analizAc({id:o.id,h:o.h.split(' '),fen:o.fen||F0,renk:o.tur==='yan'?-1:o.renk,ad:arsAd(o),elo:o.elo||null,y,...(c?{clk:c,sure0:o.sc?.[0],inc:o.sc?.[1]}:{})},n)}
const arsSatir=o=>{const k=kSonuc(o),ac=o.ac?o.ac.slice(4).split(':')[0]:'';return`<button data-a="ars:${o.id}">${tasS(o.renk===1?14:6,'aria-hidden="true"')}<span><strong>${esc(arsRk(o))}</strong><small>${[gunY(o.gt||o.t),esc(ac)].filter(Boolean).join(', ')}</small></span><em>${sonucR(k)}${o.d!=null?`<b>%${o.d}</b>`:o.g?'':'<small>Analiz et</small>'}</em></button>`};
function maclarP(){const l=D.arsiv;if(!l.length)return'<h2>Maçlarım</h2><p class="sol">Analiz ettiğin maçlar burada birikir.</p><button class="ana" data-a="sekme:ana">Maç ekle</button>';
 const b=l.filter(o=>o.renk>=0&&o.d!=null),ht={};for(const o of b)for(const k in o.ht||{})ht[k]=(ht[k]||0)+o.ht[k];const en=Object.entries(ht).filter(x=>x[0]!=='konum').sort((a,b)=>b[1]-a[1]).slice(0,3),s=b.slice(0,20).reverse(),ort=x=>Math.round(x.reduce((t,o)=>t+o.d,0)/x.length),kz=l.filter(o=>kSonuc(o)===1).length,ky=l.filter(o=>kSonuc(o)===0).length;
 return`<h2>Maçlarım</h2>${b.length>1?`<div class="say"><div><b>%${ort(b)}</b>doğruluk</div><div><b>${kz}</b>galibiyet</div><div><b>${ky}</b>yenilgi</div></div>${s.length>2?`<div><h3>Doğruluğun</h3><svg id="cz" viewBox="0 0 ${s.length-1} 50" preserveAspectRatio="none" role="img" aria-label="Son ${s.length} maçta doğruluk: ${s.map(o=>o.d).join(', ')}"><path d="M${s.map((o,i)=>i+' '+(50-kis(o.d-50,0,50))).join('L')}" fill="none" stroke="var(--deniz)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><p class="sol ua"><span>%${s[0].d}</span><span>son ${s.length} maç</span><span>%${s.at(-1).d}</span></p></div>`:''}${en.length?`<h3>En sık hataların</h3><div class="hts">${en.map(([k,n])=>`<div><span>${HTY[k]}</span><i style="width:${n/en[0][1]*100}%"></i><b>${n}</b></div>`).join('')}</div>`:''}<h3>Bütün maçlar</h3>`:''}<div class="lis mcl">${l.map(arsSatir).join('')}</div>`}

/* ===== Ayarlar ===== */
const acK=(k,ad,ac='')=>`<button class="ince" data-a="ac:${k}" role="switch" aria-checked="${!!ay(k)}"><i></i><span>${ad}${ac?`<small>${ac}</small>`:''}</span></button>`;
const mini=(h,l,t)=>`<span class="mini th-${h}" aria-hidden="true">${l.map((s,i)=>`<i${(i+(i>>2))%2?' class="k"':''}>${s?tasS(s,'',t):''}</i>`).join('')}</span>`;
function ayarP(){const H=window.HESAP;return`<h2>Ayarlar</h2>${H?H.panel():''}<h3>Taşlar</h3><div class="raf">${Object.entries(DZ.TAS).map(([id,t])=>`<button data-a="tas:${id}" aria-pressed="${ay('tas')===id}">${mini(ay('tahta'),[6,5,3,2,12,10,9,14],id)}<strong>${t.ad}</strong></button>`).join('')}</div><h3>Tahta</h3><div class="raf">${Object.entries(DZ.TAHTA).map(([id,t])=>`<button data-a="tht:${id}" aria-pressed="${ay('tahta')===id}">${mini(id,[0,2,0,0,0,0,9,0],ay('tas'))}<strong>${t.ad}</strong></button>`).join('')}</div>
 <h3>Analiz</h3><div class="dug uc" role="group" aria-label="Analiz hızı">${['Hızlı','Normal','Derin'].map((a,i)=>`<button data-a="hiz:${i}" aria-pressed="${ay('hiz')===i}">${a}</button>`).join('')}</div><p class="sol">Derin analiz daha isabetlidir ama birkaç kat uzun sürer.</p><div>${acK('ok','En iyi hamle oku','Hata yapılan hamlede doğrusunu yeşil okla gösterir')}${acK('teh','Ceza oku','Ağır hatada rakibin cevabını kırmızı okla gösterir')}${acK('motor','Motor satırları','En iyi üç devam yolu sürekli açık durur')}${acK('ses','Ses')}</div>
 <h3>Ok çizmek</h3><p>Bilgisayarda sağ tuşla sürükle: ok çizer. Sağ tıkla: kareyi işaretler. Shift yeşil, Ctrl kırmızı, Alt mavi yapar. Boş kareye tıklayınca hepsi silinir. Telefonda üstteki kaleme dokun, parmağınla çiz.</p>
 <div class="ksy"><h3>Kısayollar</h3><div class="kaz">${[['← →','Önceki, sonraki hamle'],['↑ ↓','Başa, sona git'],['Boşluk','Sonraki önemli an'],['F','Tahtayı çevir'],['M','Motor satırları'],['X','Çizimleri sil']].map(([a,b])=>`<div><kbd>${a}</kbd><span>${b}</span></div>`).join('')}</div></div>
 ${D.arsiv.length?`<button data-a="sifir" class="duz">${sifS?'Emin misin? Bütün maçlarımı sil':'Bütün maçlarımı sil'}</button>`:''}${H?.altPanel?H.altPanel():''}
 <p class="sol krd">Motor: <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Stockfish</a> (GPL-3). Ahşap taşların çizgileri: Merida, Armando Hernandez Marroquin (GPL-2). Açılış listesi: <a href="https://github.com/lichess-org/chess-openings" target="_blank" rel="noopener">Lichess</a> (CC0).</p>`}

/* ===== eşitleme =====
 Sitede hesabın "calisma" belgesinde, Claude içinde kişinin kendi özel alanında durur (her maç ayrı belge).
 Maçlar kimliğe göre birleşir, silinen maç geri gelmez, ayarlarda en son değişen geçerlidir. Belgedeki eski alanlara dokunulmaz. */
let ES=null;
const esOz=x=>JSON.stringify([x.arsiv.map(o=>JSON.stringify(o)).sort(),Object.entries(x.sil).sort(),x.ayt?x.ay:0]);
function esBirles(u){const once=esOz(D),sil={...D.sil};for(const[k,t]of Object.entries(u.sil||{}))sil[k]=Math.max(sil[k]||0,+t||0);const m={};for(const o of[...(u.arsiv||[]),...D.arsiv]){if(!o?.id||typeof o.h!=='string'||sil[o.id])continue;const e=m[o.id];m[o.id]=e?{...o,...e,...(e.d==null&&o.d!=null?o:{}),t:Math.max(e.t||0,o.t||0)}:o}
 D.sil=Object.fromEntries(Object.entries(sil).sort((a,b)=>b[1]-a[1]).slice(0,200));D.arsiv=Object.values(m).sort((a,b)=>b.t-a.t).slice(0,AZAMI);if((u.ayt||0)>D.ayt){D.ay={...u.ay};D.ayt=u.ayt;temaUygula()}return esOz(D)!==once}
function esSor(ara=2500){const e=ES;if(!e?.hazir)return;clearTimeout(e.z);e.z=setTimeout(()=>esGonder(e),ara)}
async function esGonder(e){if(ES!==e||!e.hazir)return;if(e.is)return esSor();const m=esOz(D);if(m===e.uzak)return;e.is=1;try{await e.yaz();e.uzak=m}catch(x){if(ES===e)esSor(20000)}e.is=0;if(ES===e&&esOz(D)!==e.uzak)esSor()}
const esGeldi=(e,u)=>{if(ES!==e)return;e.uzak=esOz({arsiv:u.arsiv||[],sil:u.sil||{},ay:u.ay||{},ayt:u.ayt||0});e.hazir=1;if(esBirles(u)){try{localStorage.setItem('hamle1',JSON.stringify(D))}catch(x){}if(['ana','maclar'].includes(sekme)&&document.activeElement?.tagName!=='INPUT')panel()}esSor()};
async function esBagla(){ES?.birak?.();clearTimeout(ES?.z);const e=ES={hazir:0,uzak:'',is:0},c=window.claude;if(!c?.use)return;try{const[d,u]=await Promise.all([c.use('db'),c.use('user')]),id=d&&u?await u.id():null;if(!id||ES!==e||await u.can('data.write')===false)return;
 if(window.HESAP){const r=d.doc(`data/users/${id}/calisma`);let eski={};// sunucu belgeyi 200 KB ile sınırlar: sığmazsa eski maçların saat kaydı gönderilmez
 const sig=()=>{const l=D.arsiv;return JSON.stringify(l).length<15e4?l:l.map((o,i)=>{if(i<20)return o;const{c,sc,...k}=o;return k})};e.yaz=()=>r.set(eski={...eski,arsiv:sig(),sil:D.sil,ay:D.ay,ayt:D.ayt,ct:Date.now()});e.birak=r.onSnapshot(s=>{if(e.is)return;eski=s.exists?s.data():{};esGeldi(e,eski)})}
 else{const k=d.collection(`data/users/${id}`),bel=new Map;e.yaz=async()=>{const ist=new Map(D.arsiv.map(o=>['m-'+o.id,o]));ist.set('ayar',{ay:D.ay,ayt:D.ayt,sil:D.sil});for(const[i,v]of ist){const m=JSON.stringify(v);if(bel.get(i)===m)continue;await k.doc(i).set(JSON.parse(m));bel.set(i,m)}for(const i of[...bel.keys()])if(!ist.has(i)){await k.doc(i).delete();bel.delete(i)}};
  e.birak=k.onSnapshot(s=>{if(e.is||s.metadata?.fromCache)return;const u={arsiv:[]};bel.clear();for(const x of s.docs){const v=x.data();if(x.id==='ayar')Object.assign(u,{ay:v.ay,ayt:v.ayt,sil:v.sil});else if(x.id.startsWith('m-'))u.arsiv.push({...v});else continue;bel.set(x.id,JSON.stringify(v))}esGeldi(e,u)},()=>{})}}catch(x){}}
// hesap.js bu kapıyı kullanır
window.HAMLE={get sekme(){return sekme},profil(){git('ayar')},yenile(){if(sekme==='ayar')panel()},async bosalt(){const e=ES;if(e?.hazir&&esOz(D)!==e.uzak)await e.yaz()},
 // giriş ya da çıkış oldu. Çıkışta kayıt hesapta kalır, bu tarayıcı temizlenir; oturum kendiliğinden kapandıysa (koru) kayıt durur
 hesap(koru){const id=window.HESAP.id;if(!koru&&D.hesap&&D.hesap!==id){D={...BOS(),ay:D.ay};AZ=null;CK={l:null,not:'',is:0};try{localStorage.removeItem(SAK)}catch(e){}}if(id){D.hesap=id;D.nick=window.HESAP.ad}ES?.birak?.();ES=null;kaydet();esBagla();git(sekme==='analiz'&&!AZ?'ana':sekme)}};

/* ===== çerçeve ===== */
let sekme='ana';
const IK={ana:['Analiz','<path d="M4 20h16M6 16l4-5 3 3 5-8"/><circle cx="18" cy="6" r="1.500"/>'],maclar:['Maçlarım','<path d="M4 6h16M4 12h16M4 18h10"/>'],ayar:['Ayarlar','<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>']};
const KOKU=()=>sekme==='analiz'?AZ?.don==='maclar'?'maclar':'ana':['yukle','kur'].includes(sekme)?'ana':sekme;
function navYaz(){const h=Object.keys(IK).map(k=>`<button data-a="sekme:${k}" aria-current="${KOKU()===k}"><svg viewBox="0 0 24 24" aria-hidden="true">${IK[k][1]}</svg>${IK[k][0]}</button>`).join(''),g=matchMedia('(min-width:860px)').matches;$('ustnav').innerHTML=g?h:'';$('altnav').innerHTML=g?'':h;$('ustnav').style.display=g?'':'none'}
// üstteki araçlar: yeri hep aynı
function aracYaz(){const A=sekme==='analiz'?AZ:null,e=$('arac');e.hidden=!A;if(!A)return;const b=(a,s,ad,bas)=>`<button data-a="${a}" aria-label="${ad}" title="${ad}"${bas===undefined?'':` aria-pressed="${!!bas}"`}>${SIM(s)}</button>`;e.innerHTML=(A.ozet?'':b('motor','motor','Motor satırları',ay('motor'))+b('kalem','kalem','Ok çiz',T.kalem))+b('cevir','cevir','Tahtayı çevir')+b('paylas','paylas','Paylaş');e.classList.toggle('oz',!!A.ozet)}
// ekranın biçimi: menu (telefonda tahta yok), mac (telefonda tahta var, alt menü yok)
function bicim(){const a=$('app'),e=$('geriB'),geri=sekme==='analiz'?AZ?.ozet||AZ?.serbest?['azkapa','Geri']:['azkapa','Özet']:sekme==='yukle'||sekme==='kur'?['sekme:ana','Geri']:null;a.dataset.g=sekme==='analiz'&&!AZ?.ozet||sekme==='kur'?'mac':'menu';a.classList.toggle('grl',!!geri);if(geri){e.dataset.a=geri[0];e.lastElementChild.textContent=geri[1]}}
function panel(){bicim();aracYaz();const p=$('panel'),y=p.scrollTop;p.innerHTML={ana:anaP,maclar:maclarP,ayar:ayarP,yukle:yukleP,kur:kurP,analiz:analizP}[sekme]();p.scrollTop=y;if(sekme==='analiz'){if(!AZ.ozet){motYaz();azKart()}azGraf();azSec()}}
function temaUygula(){takim=DZ.TAS[ay('tas')]?ay('tas'):'ahsap';const h=DZ.TAHTA[ay('tahta')]?ay('tahta'):'ceviz',a=$('app');a.className=a.className.replace(/\bth-\w+/g,'').trim()+' th-'+h;document.body.style.background=DZ.TAHTA[h].ze;T.yenile()}
function git(k){if(k!=='analiz'){otoDur();cnDur();AZ=null}T.kalem=0;$('tahta').classList.remove('kal');T.isr=null;T.ciz=[];T.cizAc=0;T.oklar();silS='';sifS=0;sekme=k;$('panel').scrollTop=0;navYaz();
 if(k==='analiz'){panel();azGoster(1)}else if(k==='kur'){barYaz();barlar();kurCiz();panel()}else{bosTahta();panel()}if(k==='ana'&&SITE&&ay(ay('kay'))&&!CK.l&&!CK.not&&!CK.is)macCek()}
// ana ekranda tahta boş durmaz: bir hamle yapınca serbest analiz açılır
const bosTahta=()=>{M.yukle(F0);T.cevir(false);T.mod={hamleler:s=>{M.yukle(F0);return yasalU(s)},oyna:u=>{ses('oyna');serbestAc(F0,[u])}};gosterM(null,1);barlar();barYaz()};
const E={...AE,...window.HESAP?.eylem,sekme(k){if(k==='ana'&&sekme==='ana')CK.tum=0;git(k)},ars(id){const o=D.arsiv.find(x=>x.id===id);if(o)arsAc(o)},
 msil(id){if(silS!==id){silS=id;return panel()}D.arsiv=D.arsiv.filter(x=>x.id!==id);D.sil[id]=Date.now();azSak.delete(id);sakYaz(id);kaydet();git('maclar')},
 sifir(){if(!sifS){sifS=1;return panel()}for(const o of D.arsiv)D.sil[o.id]=Date.now();D.arsiv=[];azSak.clear();try{localStorage.removeItem(SAK)}catch(e){}sifS=0;kaydet();panel()},
 tas(k){ayar('tas',k);temaUygula();panel()},tht(k){ayar('tahta',k);temaUygula();panel()},hiz(i){ayar('hiz',+i);panel()},ac(k){ayar(k,ay(k)?0:1);panel()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const[k,v]=b.dataset.a.split(/:(.*)/s);E[k]?.(v)});
matchMedia('(min-width:860px)').addEventListener('change',navYaz);addEventListener('pagehide',()=>{try{localStorage.setItem('hamle1',JSON.stringify(D))}catch(e){}});
function bagAc(){const b=SITE&&bagOku(location.hash);if(!b)return false;history.replaceState(null,'',location.pathname);macAc({h:b.h,fen:F0,bas:{}},b.renk,{ad:b.ad});return true}
function basla(d){let k=d?.hm===2?d.D:d?.v===1?d:null;if(!k)try{k=JSON.parse(localStorage.getItem('hamle1'))}catch(e){}if(k?.v===1){D={...BOS(),...k};if(!k.ay&&k.ses===0)D.ay={ses:0}}if(!Array.isArray(D.arsiv))D.arsiv=[];T.kur();temaUygula();
 const ac=d?.hm===2&&d.ac,o=ac&&D.arsiv.find(x=>x.id===ac.id);if(!bagAc()){if(o)arsAc(o,ac.ozet?undefined:ac.bak);else if(ac?.h)serbestAc(ac.fen,ac.h);else git('ana')}esBagla();addEventListener('hashchange',bagAc)}
window.hamleTest={get D(){return D},get AZ(){return AZ},get sekme(){return sekme},get CK(){return CK},get YK(){return YK},get KU(){return KU},get ES(){return ES},CN,M,T,E,ay,pgnOku,pgnCik,bagYap,bagOku,fenGec,acilisAd,azHamleler,azTur,canli};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({hm:2,D,ac:AZ?AZ.serbest?{h:AZ.h,fen:AZ.fen}:{id:AZ.id,bak:AZ.bak,ozet:AZ.ozet}:null}));hot?.ready?hot.ready(basla):basla(hot?.data);
}
