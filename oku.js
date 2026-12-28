/* Hamle listesinin resmini okur. Hepsi cihazda çalışır, resim hiçbir yere gönderilmez.
 1) parcala: resmi satırlara ve parçalara böler  2) küçük bir sinir ağı her parçadaki harf ve taş simgelerini tahmin eder
 3) coz: parçaları sırayla okurken yalnız o konumda kurallı olan hamleleri dener, en tutarlı maçı seçer */
const Oku=(()=>{
const H=24,AB='abcdefgh123456789x+#=O-NBRQKAFVŞ♞♝♜♛♚.:s!?()',ID={0:21};[...AB].forEach((c,i)=>ID[c]=i+1);ID['0']=ID.O;
let ag=null;
// ağırlıklar: 8 bitlik tamsayılar, her katmanın kanalı için ayrı ölçek
async function yukle(url){if(ag)return;const b=await(await fetch(url)).arrayBuffer(),n=new Uint32Array(b,0,1)[0],bas=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let p=4+n;ag=bas.map(k=>{const[o,i,h,w]=k.s,say=i*h*w,W=new Float32Array(o*say),q=new Int8Array(b,p,o*say);p+=o*say;for(let c=0;c<o;c++)for(let j=0;j<say;j++)W[c*say+j]=q[c*say+j]*k.o[c];return{...k,W}})}
function evr({s:[O,I,kh,kw],W,b,ph,relu},x,h,w){const nh=h+2*ph-kh+1,y=new Float32Array(O*nh*w);for(let o=0;o<O;o++){const t=y.subarray(o*nh*w,(o+1)*nh*w);t.fill(b[o]);for(let i=0;i<I;i++)for(let a=0;a<kh;a++)for(let c=0;c<kw;c++){const v=W[((o*I+i)*kh+a)*kw+c];if(!v)continue;const dx=c-1,x0=Math.max(0,-dx),x1=Math.min(w,w-dx);for(let r=0;r<nh;r++){const sr=r+a-ph;if(sr<0||sr>=h)continue;const S=(i*h+sr)*w+dx,T=r*w;for(let q=x0;q<x1;q++)t[T+q]+=v*x[S+q]}}if(relu)for(let q=0;q<t.length;q++)if(t[q]<0)t[q]=0}return[y,O,nh,w]}
function hav([x,O,h,w],yat){const H2=h>>1,W2=yat?w>>1:w,y=new Float32Array(O*H2*W2);for(let o=0;o<O;o++)for(let r=0;r<H2;r++)for(let q=0;q<W2;q++){const p=(o*h+r*2)*w,a=yat?q*2:q;let m=Math.max(x[p+a],x[p+w+a]);if(yat)m=Math.max(m,x[p+a+1],x[p+w+a+1]);y[(o*H2+r)*W2+q]=m}return[y,O,H2,W2]}
// resim parçası -> her sütun için log olasılıklar
function tahmin(x,w){let t=[x,1,H,w];const k=(i,t)=>evr(ag[i],t[0],t[2],t[3]);t=hav(k(0,t),true);t=hav(k(1,t));t=hav(k(2,t));t=k(3,t);t=k(4,t);t=k(5,t);const[y,C,,T]=t,L=new Float32Array(T*C);for(let q=0;q<T;q++){let m=-1e9,s=0;for(let c=0;c<C;c++)m=Math.max(m,y[c*T+q]);for(let c=0;c<C;c++)s+=Math.exp(y[c*T+q]-m);s=Math.log(s)+m;for(let c=0;c<C;c++)L[q*C+c]=y[c*T+q]-s}return{L,T,C}}
function acgoz({L,T,C}){let s='',o=0,p=0;for(let q=0;q<T;q++){let e=0;for(let c=1;c<C;c++)if(L[q*C+c]>L[q*C+e])e=c;p+=L[q*C+e];if(e&&e!==o)s+=AB[e-1];o=e}return[s,p]}
const lt=(a,b)=>a===-Infinity?b:b===-Infinity?a:a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b));
// CTC: s yazısının bu parçada yazma olasılığı
function ctc({L,T,C},s){const e=[0];for(const c of s)e.push(ID[c],0);const n=e.length;let a=new Float64Array(n).fill(-Infinity);a[0]=L[0];if(n>1)a[1]=L[e[1]];for(let q=1;q<T;q++){const b=new Float64Array(n).fill(-Infinity),p=q*C;for(let i=Math.max(0,n-2*(T-q));i<Math.min(n,2*q+2);i++){let v=a[i];if(i)v=lt(v,a[i-1]);if(i>1&&e[i]&&e[i]!==e[i-2])v=lt(v,a[i-2]);b[i]=v+L[p+e[i]]}a=b}return n>1?lt(a[n-1],a[n-2]):a[0]}

/* ---------- resmi bölme ---------- */
const ort=l=>{const s=[...l].sort((a,b)=>a-b);return s[s.length>>1]};
function parcala(g,w,h,ic=0,ox=0,oy=0){
 // zemin: 16 piksellik karoların ortancası, sonra çevredeki karoların ortancası
 const B=ic?Math.max(w,h):16,bw=Math.ceil(w/B),bh=Math.ceil(h/B),kb=new Float32Array(bw*bh),z=new Float32Array(bw*bh);
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const q=new Uint16Array(256);let n=0;for(let r=y*B;r<Math.min(h,y*B+B);r++)for(let c=x*B;c<Math.min(w,x*B+B);c++){q[g[r*w+c]]++;n++}let t=0,i=0;while((t+=q[i])*2<n)i++;kb[y*bw+x]=i}
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const l=[];for(let r=Math.max(0,y-1);r<Math.min(bh,y+2);r++)for(let c=Math.max(0,x-2);c<Math.min(bw,x+3);c++)l.push(kb[r*bw+c]);z[y*bw+x]=ort(l)}
 // yakın çevredeki en yüksek zıtlık
 const D=new Float32Array(w*h),em=new Float32Array(bw*bh);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y/B|0)*bw+(x/B|0),d=g[y*w+x]-z[k];D[y*w+x]=d;if(Math.abs(d)>em[k])em[k]=Math.abs(d)}
 const es=new Float32Array(bw*bh);for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){let m=0;for(let r=Math.max(0,y-1);r<Math.min(bh,y+2);r++)for(let c=Math.max(0,x-2);c<Math.min(bw,x+3);c++)m=Math.max(m,em[r*bw+c]);es[y*bw+x]=Math.max(28,m*.4)}
 // bitişik lekeler
 const et=new Uint8Array(w*h),yg=new Int32Array(w*h),kut=[],alt=[];for(let i=0;i<w*h;i++){if(et[i]||Math.abs(D[i])<es[(i/w/B|0)*bw+(i%w/B|0)])continue;let n=0,s=0,x0=w,x1=0,y0=h,y1=0,a=0,isa=0;yg[n++]=i;et[i]=1;while(s<n){const p=yg[s++],x=p%w,y=p/w|0;a++;isa+=D[p];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const X=x+c,Y=y+b,q=Y*w+X;if(X<0||Y<0||X>=w||Y>=h||et[q])continue;if(Math.abs(D[q])>=es[(Y/B|0)*bw+(X/B|0)]){et[q]=1;yg[n++]=q}}}
  const W=x1-x0+1,Q=y1-y0+1;if(!ic&&W>13&&Q>13&&W<w*.6&&Q<140&&a>W*Q*.5)alt.push([x0,y0,W,Q]);if(a<3||Q>90||W>140||Q<2&&W<3)continue;kut.push({x0,x1,y0,y1,s:Math.sign(isa)})}
 // üst üste duran lekeler tek harftir (=, i, taş simgesinin parçaları)
 kut.sort((a,b)=>a.x0-b.x0);for(let i=0;i<kut.length;i++){const a=kut[i];if(!a)continue;for(let j=i+1;j<kut.length;j++){const b=kut[j];if(!b)continue;if(b.x0>a.x1)break;const or=Math.min(a.x1,b.x1)-b.x0+1,ka=Math.min(a.x1-a.x0,b.x1-b.x0)+1,ys=Math.max(a.y1-a.y0,b.y1-b.y0)+1,ar=Math.max(a.y0,b.y0)-Math.min(a.y1,b.y1);if(or>=ka*.6&&ar<ys*.45&&a.s===b.s&&Math.max(a.y1,b.y1)-Math.min(a.y0,b.y0)<ys*1.8+3){a.x1=Math.max(a.x1,b.x1);a.y0=Math.min(a.y0,b.y0);a.y1=Math.max(a.y1,b.y1);kut[j]=null}}}
 const sat=[];for(const b of kut){if(!b)continue;let en=null,eu=1e9;const hb=b.y1-b.y0+1;for(const l of sat){const s=l.at(-1),hs=s.y1-s.y0+1,c=Math.max(...l.slice(-3).map(q=>q.y1-q.y0+1)),t0=Math.min(...l.slice(-3).map(q=>q.y0)),t1=Math.max(...l.slice(-3).map(q=>q.y1)),ar=b.x0-s.x1-1,or=Math.min(t1,b.y1)-Math.max(t0,b.y0)+1;if(ar<-3||ar>1.3*Math.max(c,hb)||or<.5*Math.min(t1-t0+1,hb)||ar>=eu)continue;if(b.s!==s.s)continue;en=l;eu=ar}if(en)en.push(b);else sat.push([b])}
 const par=[];for(const l of sat){const m=Math.max(6,ort(l.map(b=>b.y1-b.y0+1)));let t=null;const lt=[];for(const b of l){if(t&&b.x0-t.x1-1<=Math.max(1.5,m*.32)){t.n++;t.x1=b.x1>t.x1?b.x1:t.x1;t.y0=Math.min(t.y0,b.y0);t.y1=Math.max(t.y1,b.y1)}else{t={x0:b.x0,x1:b.x1,y0:b.y0,y1:b.y1,s:b.s,n:1};lt.push(t)}}par.push(lt)}
 const kes=(x0,y0,x1,y1,s)=>{x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(w-1,x1+1);y1=Math.min(h-1,y1+1);const W=x1-x0+1,Q=y1-y0+1,l=[];const A=new Float32Array(W*Q);for(let y=0;y<Q;y++)for(let x=0;x<W;x++){const v=Math.max(0,D[(y+y0)*w+x+x0]*s);A[y*W+x]=v;l.push(v)}l.sort((a,b)=>a-b);const t=Math.max(1,l[l.length*.97|0]);const nw=Math.max(8,Math.min(150,Math.round(W*H/Q)));return[kucult(A,W,Q,nw,H,t),nw]};
 for(const l of par)for(const t of l){t.kes=kes;t.X=t.x0+ox;t.Y=t.y0+oy;t.Y1=t.y1+oy}
 // renkli kutu içindeki yazı (seçili hamle)
 for(const[x,y,W,Q]of alt){const a=new Uint8Array(W*Q);for(let r=0;r<Q;r++)a.set(g.subarray((y+r)*w+x,(y+r)*w+x+W),r*W);const p=parcala(a,W,Q,1,ox+x,oy+y);for(const l of p)for(const t of l)t.ic=1;if(p.some(l=>l.reduce((t,b)=>t+b.n,0)>1&&l.at(-1).x1-l[0].x0>W*.4))par.push(...p)}
 return par.filter(l=>l.length)}
// alan ortalaması ya da doğrusal büyütme
function kucult(A,w,h,W,Q,t){const o=new Float32Array(W*Q),ek=(n,N)=>{const r=[],k=n/N;for(let i=0;i<N;i++){const l=[];if(k>1){const a=i*k,b=a+k;for(let j=a|0;j<Math.min(n,Math.ceil(b));j++)l.push([j,(Math.min(b,j+1)-Math.max(a,j))/k])}else{const c=(i+.5)*k-.5,j=Math.floor(c),f=c-j;l.push([Math.max(0,j),1-f],[Math.min(n-1,j+1),f])}r.push(l)}return r},X=ek(w,W),Y=ek(h,Q);for(let y=0;y<Q;y++)for(let x=0;x<W;x++){let v=0;for(const[b,p]of Y[y])for(const[a,q]of X[x])v+=A[b*w+a]*p*q;o[y*W+x]=Math.min(1,v/t)}return o}
// okuma sırası: aynı hizadaki parçalar soldan sağa, sonra bir alt satır
function sirala(par){const s=[];for(const l of par.sort((a,b)=>Math.min(...a.map(t=>t.Y))-Math.min(...b.map(t=>t.Y)))){const y0=Math.min(...l.map(t=>t.Y)),y1=Math.max(...l.map(t=>t.Y1)),r=s.find(r=>Math.min(r.y1,y1)-Math.max(r.y0,y0)>.55*Math.min(y1-y0,r.y1-r.y0));if(r)r.l.push(l);else s.push({y0,y1,l:[l]})}return s.sort((a,b)=>a.y0-b.y0).flatMap(r=>r.l.sort((a,b)=>a[0].X-b[0].X)).flatMap((l,n)=>l.map((t,i)=>Object.assign(t,{son:l.length-i,l})))}

/* ---------- hamleye çevirme ---------- */
const EN={A:'N',F:'B',K:'R',V:'Q',Ş:'K'},SM={A:'♞',F:'♝',K:'♜',V:'♛',Ş:'♚'};
const yazim=san=>{const s=san.replace(/0/g,'O').replace(/[+#]/g,''),x=/[AFKVŞ]/.test(s)?[[0,s.replace(/[AFKVŞ]/g,c=>SM[c])],[1,s.replace(/[AFKVŞ]/g,c=>EN[c])],[2,s]]:[[0,s]];if(/=/.test(s))for(const[d,q]of[...x])x.push([d,q.replace('=','')]);const e=san.match(/[+#]$/)?.[0];return x.flatMap(([d,q])=>e?[[d,q+e],[d,q]]:[[d,q]])};
const HAM=/^[\d.]*(O-O(-O)?|[NBRQKAFVŞ♞♝♜♛♚]?[a-h]?[1-8]?x?[a-h][1-8](=?[NBRQKAFV♞♝♜♛♚])?)[+#]?[!?]*$/;
const TETA=9,NO=/^(\d{1,3})\.$/;
function coz(par,Motor,ilerle){const M=Motor(),sp=new Map,al=(i,n)=>{const k=i*4+n;if(sp.has(k))return sp.get(k);const l=par.slice(i,i+n),x0=l[0].x0,x1=l.at(-1).x1,y0=Math.min(...l.map(t=>t.y0)),y1=Math.max(...l.map(t=>t.y1)),h=y1-y0+1,o=(x1-x0+1)/h;let r=null;if(h>5&&o>.35&&o<11){const[x,w]=l[0].kes(x0,y0,x1,y1,l[0].s),t=tahmin(x,w),[s,p]=acgoz(t);r={t,s,p,b:new Map}}sp.set(k,r);return r};
 const puan=(a,s)=>{let v=a.b.get(s);if(v===undefined){v=ctc(a.t,s)-a.p;const n=/^\d+\.*/.exec(a.s)?.[0];if(n)v=Math.max(v,ctc(a.t,n+s)-a.p);const e=/[!?]+$/.exec(a.s)?.[0];if(e)v=Math.max(v,ctc(a.t,s+e)-a.p);a.b.set(s,v)}return v};
 const N=par.length,D=Array.from({length:N+1},()=>new Map),koy=(i,d)=>{const k=d.h.join(''),e=D[i].get(k);if(!e||e.p<d.p)D[i].set(k,d)};koy(0,{p:0,h:[],d:0,at:0,yer:[]});let son=null;const kural=new Map;
 for(let i=0;i<N;i++){const L=[...D[i].values()].sort((a,b)=>b.p-a.p).slice(0,18);D[i]=null;if(ilerle&&i%12===0)ilerle(i/N);const t1=al(i,1),ben=t1?.s||'',atla=par[i].ic?0:HAM.test(ben)?6:/^[NBRQK♞♝♜♛♚]$/.test(ben)?3:0;
  const no=NO.exec(ben.replace(/O/g,'0'))?.[1]; // satır başındaki hamle numarası beklenen sırayı söyler
  for(const d of L){koy(i+1,{...d,p:d.p-atla-(no&&d.h.length!==2*no-2?5:0),at:d.at+(atla===6?1:0)});const k=d.h.join();let yl=kural.get(k);
   if(!yl){M.oku(undefined,d.h);yl=M.sonuc()&&M.sonuc()!=='tekrar'?[]:M.yasal().map(m=>[M.uci(m),yazim(M.san(m))]);kural.set(k,yl)}
   for(let n=1;n<=Math.min(3,par[i].son);n++){const a=n===1?t1:al(i,n);if(!a||!/[a-hO]/.test(a.s)||a.s.length>14)continue;for(const[u,l]of yl)for(const[g,s]of l){const v=puan(a,s)-(d.d&&g&&g!==d.d?4:0);if(v>-13&&a.s.length>1)koy(i+n,{p:d.p+v*1.6+TETA,h:[...d.h,u],d:d.d||g,at:d.at,yer:[...d.yer,i]})}}}}
 return[...D[N].values()].sort((a,b)=>b.p-a.p)[0]}
// resimler: [{g:gri pikseller,w,h}]. Sıra karışıksa en tutarlı sırayı bulur
const dizi=n=>n<2?[[0]]:n>3?[[...Array(n).keys()]]:n===2?[[0,1],[1,0]]:[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
// resimde tahta da varsa: alt alta duran hamle numaralarını (1. 2. 3.) bulur, yalnız onların sağını okur
function liste(p){const n=[];for(const t of p){const W=t.x1-t.x0+1,Q=t.y1-t.y0+1;if(t.ic||Q<6||W>Q*4.5)continue;const[x,w]=t.kes(t.x0,t.y0,t.x1,t.y1,t.s),m=NO.exec(acgoz(tahmin(x,w))[0].replace(/O/g,'0'));if(m)n.push([t,+m[1]])}let en=[];for(const[a]of n){const h=a.Y1-a.Y+1,l=n.filter(([t])=>Math.abs(t.X-a.X)<h*1.2||Math.abs(t.X+t.x1-t.x0-a.X-a.x1+a.x0)<h*1.2).sort((x,y)=>x[0].Y-y[0].Y);let k=[];for(const q of l)if(!k.length||q[1]>k.at(-1)[1])k.push(q);if(k.length>en.length)en=k}if(en.length<4)return p;const x0=Math.min(...en.map(q=>q[0].X))-4,h=en[0][0].Y1-en[0][0].Y+1,ad=Math.max(h*2,(en.at(-1)[0].Y-en[0][0].Y)/(en.at(-1)[1]-en[0][1])*1.6),y0=en[0][0].Y-ad,y1=en.at(-1)[0].Y1+ad;const s=new Map;for(const t of p)if(t.X>=x0&&t.Y>=y0&&t.Y1<=y1)s.set(t.l,[...s.get(t.l)||[],{...t}]);return sirala([...s.values()])}
function oku(res,Motor,ilerle){const T=res.map(r=>sirala(parcala(r.g,r.w,r.h)));let en=null;const S=dizi(res.length);for(const P of[T.map(liste),T]){if(en&&(en.at===0||P.every((p,i)=>en.P[i].length===p.length)))break;S.forEach((s,n)=>{if(en&&en.at===0&&en.h.length>8)return;const r=coz(s.flatMap(i=>P[i]),Motor,y=>ilerle?.((n+y)/S.length));r.P=P;if(!en||r.p>en.p)en=r})}if(en.h.length<4||en.p<en.h.length*TETA*.45)en.h=[];return{h:en.h,atlanan:en.at,p:en.p}}
return{yukle,oku,parcala,sirala,tahmin,acgoz,ctc,H}})();
if(typeof module!=='undefined')module.exports=Oku;
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){importScripts('motor.js?0dc8110a');self.onmessage=async e=>{try{const{res,url}=e.data;await Oku.yukle(url);self.postMessage({s:Oku.oku(res,Motor,y=>self.postMessage({y}))})}catch(x){self.postMessage({hata:String(x?.message||x)})}}}
