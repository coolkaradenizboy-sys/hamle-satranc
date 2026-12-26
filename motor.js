// Satranç kuralları ve bilgisayar oyuncu. Sayfada `Motor()` ile, ayrıca Worker olarak çalışır.
// Taşlar: beyaz 1-6 (piyon at fil kale vezir şah), siyah 9-14. Kareler 0x88: yatay*16+dikey, a1=0.
// Hamle: nereden | nereye<<7 | terfi<<14 | bayrak<<17 (1 alma, 2 geçerken, 4 çift adım, 8 rok)
function Motor(){
'use strict';
const HARF='.PNBRQK..pnbrqk',MAT=30000;
const AT=[-33,-31,-18,-14,14,18,31,33],CAPRAZ=[-17,-15,15,17],DUZ=[-16,-1,1,16],HEP=[-17,-16,-15,-1,1,15,16,17];
const DMG=[0,88,325,338,480,975,0],DEG=[0,105,300,322,525,950,0],DEGER=[0,100,320,330,500,950,20000],EVRE=[0,0,1,1,2,4,0];
const b=new Int8Array(128),sah=[4,116],mgT=[],egT=[];
let sira=0,rok=0,ep=-1,yarim=0,tam=1,mg=0,eg=0,evre=0,h1=0,h2=0,sp=0;
const Y=2048,sM=new Int32Array(Y),sA=new Int8Array(Y),sR=new Int8Array(Y),sE=new Int16Array(Y),sY=new Int16Array(Y),sMg=new Int32Array(Y),sEg=new Int32Array(Y),sEv=new Int16Array(Y),s1=new Int32Array(Y),s2=new Int32Array(Y);
const ROKM=new Uint8Array(128).fill(15);ROKM[0]=13;ROKM[7]=14;ROKM[4]=12;ROKM[112]=7;ROKM[119]=11;ROKM[116]=3;
// konum tabloları
for(let t=0;t<7;t++){mgT[t]=new Int16Array(128);egT[t]=new Int16Array(128);for(let r=0;r<8;r++)for(let f=0;f<8;f++){const s=r*16+f,cf=3.5-Math.abs(f-3.5),cr=3.5-Math.abs(r-3.5),c=cf+cr;let m=0,e=0;
 if(t===1){m=[0,0,2,6,14,30,60,0][r]+(f===3||f===4?[0,-14,8,24,20,14,8,0][r]:f===2?[0,-2,2,12,8,4,0,0][r]:f>4&&r===2?-3:0);e=[0,0,4,13,30,60,100,0][r]}
 if(t===2){m=c*7-26-(r===0?6:0);e=c*5-18}
 if(t===3){m=c*4-11-(r===0?8:0)+(r===1&&(f===1||f===6)?9:0);e=c*3-9}
 if(t===4){m=(r===6?18:0)+(r===0&&(f===3||f===4)?8:r===0&&f===5?5:0)-(r>0&&r<5&&(f===0||f===7)?5:0);e=r===6?12:r>3?5:0}
 if(t===5){m=c-3-(r===0&&f!==3?4:0)+(r===6?4:0);e=c*5-15}
 if(t===6){m=r===0?[18,28,12,-8,-4,-6,32,20][f]:r===1?[2,2,-14,-24,-24,-14,4,4][f]:-34-r*8;e=c*9-29}
 mgT[t][s]=m+DMG[t];egT[t][s]=e+DEG[t]}}
let tz=1070372;const zar=()=>{tz^=tz<<13;tz^=tz>>>17;tz^=tz<<5;return tz|0};
const Z1=new Int32Array(15*128),Z2=new Int32Array(15*128),ZR1=new Int32Array(16),ZR2=new Int32Array(16),ZE1=new Int32Array(8),ZE2=new Int32Array(8);for(let i=0;i<Z1.length;i++){Z1[i]=zar();Z2[i]=zar()}for(let i=0;i<16;i++){ZR1[i]=zar();ZR2[i]=zar()}for(let i=0;i<8;i++){ZE1[i]=zar();ZE2[i]=zar()}const ZS1=zar(),ZS2=zar();
const koy=(p,s)=>{b[s]=p;const t=p&7,c=p>>3,x=c?s^112:s;if(c){mg-=mgT[t][x];eg-=egT[t][x]}else{mg+=mgT[t][x];eg+=egT[t][x]}evre+=EVRE[t];const i=p*128+s;h1^=Z1[i];h2^=Z2[i];if(t===6)sah[c]=s};
const kal=s=>{const p=b[s];b[s]=0;const t=p&7,c=p>>3,x=c?s^112:s;if(c){mg+=mgT[t][x];eg+=egT[t][x]}else{mg-=mgT[t][x];eg-=egT[t][x]}evre-=EVRE[t];const i=p*128+s;h1^=Z1[i];h2^=Z2[i]};
const kare=s=>'abcdefgh'[s&7]+((s>>4)+1),kareNo=k=>(k.charCodeAt(1)-49)*16+k.charCodeAt(0)-97;
function yukle(f){b.fill(0);mg=eg=evre=h1=h2=sp=0;const[p,s,r,e,y,t]=(f||'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1').split(' ');p.split('/').forEach((q,i)=>{let x=0;for(const c of q){if(c>'0'&&c<'9')x+=+c;else koy(HARF.indexOf(c),(7-i)*16+x++)}});sira=s==='b'?1:0;rok=0;for(const c of r||'-')rok|={K:1,Q:2,k:4,q:8}[c]||0;ep=e&&e!=='-'?kareNo(e):-1;yarim=+y||0;tam=+t||1;h1^=ZR1[rok];h2^=ZR2[rok];if(sira){h1^=ZS1;h2^=ZS2}if(ep>=0){h1^=ZE1[ep&7];h2^=ZE2[ep&7]}}
function fen(){let o='';for(let r=7;r>=0;r--){let n=0;for(let f=0;f<8;f++){const p=b[r*16+f];if(p){if(n)o+=n;n=0;o+=HARF[p]}else n++}if(n)o+=n;if(r)o+='/'}return`${o} ${sira?'b':'w'} ${(rok&1?'K':'')+(rok&2?'Q':'')+(rok&4?'k':'')+(rok&8?'q':'')||'-'} ${ep>=0?kare(ep):'-'} ${yarim} ${tam}`}
function saldiri(s,c){ // c rengi s karesine vuruyor mu
 const k=c<<3;let q=c?s+15:s-15;if(!(q&136)&&b[q]===k+1)return true;q=c?s+17:s-17;if(!(q&136)&&b[q]===k+1)return true;
 for(let i=0;i<8;i++){q=s+AT[i];if(!(q&136)&&b[q]===k+2)return true;q=s+HEP[i];if(!(q&136)&&b[q]===k+6)return true}
 for(let i=0;i<4;i++){let d=CAPRAZ[i];q=s+d;while(!(q&136)){const p=b[q];if(p){if(p===k+3||p===k+5)return true;break}q+=d}d=DUZ[i];q=s+d;while(!(q&136)){const p=b[q];if(p){if(p===k+4||p===k+5)return true;break}q+=d}}return false}
const tehdit=()=>saldiri(sah[sira],sira^1);
function uret(L,al){let n=0;const c=sira,k=c<<3,ileri=c?-16:16,ilk=c?6:1,son=c?0:7;
 for(let s=0;s<120;s++){if(s&136){s+=7;continue}const p=b[s];if(!p||p>>3!==c)continue;const t=p&7;
  if(t===1){let q=s+ileri;if(!b[q]){if(q>>4===son){for(let x=5;x>1;x--)if(!al||x===5)L[n++]=s|q<<7|x<<14}else if(!al){L[n++]=s|q<<7;if(s>>4===ilk&&!b[q+ileri])L[n++]=s|(q+ileri)<<7|4<<17}}
   for(let i=-1;i<2;i+=2){q=s+ileri+i;if(q&136)continue;const h=b[q];if(h&&h>>3!==c){if(q>>4===son)for(let x=5;x>1;x--){if(!al||x===5)L[n++]=s|q<<7|x<<14|1<<17}else L[n++]=s|q<<7|1<<17}else if(q===ep)L[n++]=s|q<<7|3<<17}}
  else if(t===2||t===6){const D=t===2?AT:HEP;for(let i=0;i<8;i++){const q=s+D[i];if(q&136)continue;const h=b[q];if(!h){if(!al)L[n++]=s|q<<7}else if(h>>3!==c)L[n++]=s|q<<7|1<<17}
   if(t===6&&!al){const e=c?116:4;if(s===e&&!saldiri(e,c^1)){if(rok&(c?4:1)&&!b[e+1]&&!b[e+2]&&b[e+3]===k+4&&!saldiri(e+1,c^1))L[n++]=s|(e+2)<<7|8<<17;if(rok&(c?8:2)&&!b[e-1]&&!b[e-2]&&!b[e-3]&&b[e-4]===k+4&&!saldiri(e-1,c^1))L[n++]=s|(e-2)<<7|8<<17}}}
  else{const D=t===3?CAPRAZ:t===4?DUZ:HEP;for(let i=0;i<D.length;i++){const d=D[i];let q=s+d;while(!(q&136)){const h=b[q];if(h){if(h>>3!==c)L[n++]=s|q<<7|1<<17;break}if(!al)L[n++]=s|q<<7;q+=d}}}}
 return n}
function yap(m){const a=m&127,z=m>>7&127,t=m>>14&7,f=m>>17,c=sira,p=b[a];sM[sp]=m;sR[sp]=rok;sE[sp]=ep;sY[sp]=yarim;sMg[sp]=mg;sEg[sp]=eg;sEv[sp]=evre;s1[sp]=h1;s2[sp]=h2;
 let al=0;if(f&1){const q=f&2?z+(c?16:-16):z;al=b[q];kal(q)}sA[sp++]=al;if(ep>=0){h1^=ZE1[ep&7];h2^=ZE2[ep&7]}ep=-1;kal(a);koy(t?(c<<3)+t:p,z);
 if(f&8){const e=z>a;const r=e?a+3:a-4;const k=b[r];kal(r);koy(k,e?a+1:a-1)}if(f&4){ep=(a+z)>>1;h1^=ZE1[ep&7];h2^=ZE2[ep&7]}
 const y=rok&ROKM[a]&ROKM[z];if(y!==rok){h1^=ZR1[rok]^ZR1[y];h2^=ZR2[rok]^ZR2[y];rok=y}yarim=(f&1)||(p&7)===1?0:yarim+1;if(c)tam++;sira^=1;h1^=ZS1;h2^=ZS2}
function geri(){const m=sM[--sp],a=m&127,z=m>>7&127,t=m>>14&7,f=m>>17;sira^=1;const c=sira;if(c)tam--;let p=b[z];b[z]=0;if(t)p=(c<<3)+1;b[a]=p;if((p&7)===6)sah[c]=a;if(f&1)b[f&2?z+(c?16:-16):z]=sA[sp];if(f&8){const e=z>a;b[e?a+3:a-4]=(c<<3)+4;b[e?a+1:a-1]=0}
 rok=sR[sp];ep=sE[sp];yarim=sY[sp];mg=sMg[sp];eg=sEg[sp];evre=sEv[sp];h1=s1[sp];h2=s2[sp]}
const bos=()=>{sM[sp]=0;sE[sp]=ep;sY[sp]=yarim;s1[sp]=h1;s2[sp]=h2;sp++;if(ep>=0){h1^=ZE1[ep&7];h2^=ZE2[ep&7]}ep=-1;sira^=1;h1^=ZS1;h2^=ZS2;yarim++},bosGeri=()=>{sp--;sira^=1;ep=sE[sp];yarim=sY[sp];h1=s1[sp];h2=s2[sp]};
const gecici=new Int32Array(256);
function yasal(){const n=uret(gecici,false),o=[],K=Array.from(gecici.subarray(0,n));for(const m of K){yap(m);if(!saldiri(sah[sira^1],sira))o.push(m);geri()}return o}
const uci=m=>kare(m&127)+kare(m>>7&127)+(m>>14&7?'.pnbrq'[m>>14&7]:''),bul=u=>yasal().find(m=>uci(m)===u||(u.length===4&&uci(m)===u+'q'))||0;
const TRH='..AFKVŞ';
function san(m){const a=m&127,z=m>>7&127,t=b[a]&7,f=m>>17;let o;if(f&8)o=z>a?'0-0':'0-0-0';else{o=t===1?(f&1?'abcdefgh'[a&7]:''):TRH[t];if(t>1&&t<6){const d=yasal().filter(x=>x!==m&&(x>>7&127)===z&&b[x&127]===b[a]);if(d.length){if(d.every(x=>(x&7)!==(a&7)))o+='abcdefgh'[a&7];else if(d.every(x=>(x>>4&7)!==a>>4))o+=(a>>4)+1;else o+=kare(a)}}o+=(f&1?'x':'')+kare(z)+(m>>14&7?'='+TRH[m>>14&7]:'')}yap(m);if(tehdit())o+=yasal().length?'+':'#';geri();return o}
function tekrar(n=1){let k=0;for(let i=sp-2;i>=0&&i>=sp-yarim;i-=2)if(s1[i]===h1&&s2[i]===h2&&++k>=n)return true;return false}
function yetersiz(){let n=0;for(let s=0;s<120;s++){if(s&136){s+=7;continue}const t=b[s]&7;if(t===1||t>3&&t<6)return false;if(t===2||t===3)n++}return n<2}
function sonuc(){if(!yasal().length)return tehdit()?'mat':'pat';if(yetersiz())return'yetersiz';if(yarim>=100)return'elli';if(tekrar(2))return'tekrar';return''}
// bir karedeki alışverişin net kazancı
function enUcuz(s,c){const k=c<<3;for(const d of c?[15,17]:[-15,-17]){const q=s+d;if(!(q&136)&&b[q]===k+1)return q}for(const d of AT){const q=s+d;if(!(q&136)&&b[q]===k+2)return q}let ka=-1,ve=-1;for(const d of CAPRAZ){let q=s+d;while(!(q&136)){const p=b[q];if(p){if(p===k+3)return q;if(p===k+5)ve=q;break}q+=d}}for(const d of DUZ){let q=s+d;while(!(q&136)){const p=b[q];if(p){if(p===k+4)ka=q;else if(p===k+5)ve=q;break}q+=d}}if(ka>=0)return ka;if(ve>=0)return ve;for(const d of HEP){const q=s+d;if(!(q&136)&&b[q]===k+6)return q}return-1}
function degis(m){const a=m&127,z=m>>7&127,f=m>>17,K=[],q=f&2?z+(sira?16:-16):-1;let c=sira,taş=b[a];const eskiZ=b[z];const g=[f&2?100:DEGER[eskiZ&7]];K.push([a,taş],[z,eskiZ]);if(q>=0){K.push([q,b[q]]);b[q]=0}b[a]=0;b[z]=taş;if(m>>14&7){g[0]+=DEGER[m>>14&7]-100;taş=b[z]=(c<<3)+(m>>14&7)}let d=0;for(;;){c^=1;const s=enUcuz(z,c);if(s<0)break;if((b[s]&7)===6&&enUcuz(z,c^1)>=0)break;d++;g[d]=DEGER[taş&7]-g[d-1];taş=b[s];K.push([s,taş]);b[s]=0;b[z]=taş}for(let i=K.length-1;i>=0;i--)b[K[i][0]]=0;for(let i=K.length-1;i>=0;i--)b[K[i][0]]=K[i][1];while(d){g[d-1]=-Math.max(-g[d-1],g[d]);d--}return g[0]}
// değerlendirme (sıradaki taraf açısından)
const pf=[new Int8Array(10),new Int8Array(10)],enOn=[new Int8Array(10),new Int8Array(10)],enArka=[new Int8Array(10),new Int8Array(10)];
function deger(){let m=mg,e=eg;const v=[0,0],baski=[0,0];let fw=0,fb=0;for(let c=0;c<2;c++){pf[c].fill(0);enOn[c].fill(c?9:-1);enArka[c].fill(c?-1:9)}
 for(let s=16;s<104;s++){if(s&136){s+=7;continue}const p=b[s];if((p&7)!==1)continue;const c=p>>3,f=(s&7)+1,r=s>>4;pf[c][f]++;if(c){if(r<enOn[1][f])enOn[1][f]=r;if(r>enArka[1][f])enArka[1][f]=r}else{if(r>enOn[0][f])enOn[0][f]=r;if(r<enArka[0][f])enArka[0][f]=r}}
 for(let s=0;s<120;s++){if(s&136){s+=7;continue}const p=b[s];if(!p)continue;const t=p&7,c=p>>3,w=c?-1:1,f=(s&7)+1,r=s>>4;
  if(t===1){if(pf[c][f]>1){m-=w*6;e-=w*11}if(!pf[c][f-1]&&!pf[c][f+1]){m-=w*11;e-=w*13}let g=true;for(let i=f-1;i<=f+1;i++)if(pf[c^1][i]&&(c?enArka[0][i]<r:enArka[1][i]>r))g=false;if(g){const y=c?7-r:r;m+=w*[0,2,5,12,26,48,80,0][y];let x=[0,8,14,28,52,90,140,0][y];const on=s+(c?-16:16);if(b[on])x*=.6;const kd=Math.max(Math.abs((sah[c^1]>>4)-(on>>4)),Math.abs((sah[c^1]&7)-(s&7))),ko=Math.max(Math.abs((sah[c]>>4)-(on>>4)),Math.abs((sah[c]&7)-(s&7)));x+=(kd-ko)*4*(y>3?2:1);e+=w*x|0}continue}
  if(t===6)continue;let n=0,yk=0;const kk=sah[c^1];
  if(t===2){for(let i=0;i<8;i++){const q=s+AT[i];if(q&136)continue;const h=b[q];if(!h||h>>3!==c)n++;if(Math.abs((q>>4)-(kk>>4))<2&&Math.abs((q&7)-(kk&7))<2)yk++}m+=w*(n-4)*4;e+=w*(n-4)*4}
  else{const D=t===3?CAPRAZ:t===4?DUZ:HEP;for(let i=0;i<D.length;i++){let q=s+D[i];while(!(q&136)){const h=b[q];if(!h||h>>3!==c)n++;if(Math.abs((q>>4)-(kk>>4))<2&&Math.abs((q&7)-(kk&7))<2)yk++;if(h)break;q+=D[i]}}
   if(t===3){m+=w*(n-6)*5;e+=w*(n-6)*5;c?fb++:fw++}else if(t===4){m+=w*(n-7)*2;e+=w*(n-7)*4;if(!pf[c][f])m+=w*(pf[c^1][f]?11:24)}else{m+=w*(n-13);e+=w*(n-13)*2}}
  if(yk){v[c]++;baski[c]+=yk*[0,0,7,6,9,13][t]}}
 if(fw>1){m+=24;e+=38}if(fb>1){m-=24;e-=38}
 for(let c=0;c<2;c++){const w=c?-1:1;if(v[c]>1)m+=w*Math.min(320,baski[c]*(v[c]>3?2.2:v[c]>2?1.6:.9));const k=sah[c],f=(k&7)+1,r=k>>4;if(c?r>5:r<2)for(let i=Math.max(1,f-1);i<=Math.min(8,f+1);i++){if(!pf[c][i])m-=w*(pf[c^1][i]?17:24);else if(Math.abs((c?enArka[1][i]:enArka[0][i])-r)>2)m-=w*9}}
 const F=Math.min(24,evre);let x=(m*F+e*(24-F))/24;
 if(evre<=6&&Math.abs(x)>150){const z=x>0?1:0,k=sah[z],y=sah[z^1],cd=Math.max(Math.abs((k&7)-3.5),Math.abs((k>>4)-3.5)),d=Math.abs((k&7)-(y&7))+Math.abs((k>>4)-(y>>4));x+=(x>0?1:-1)*(cd*13+(14-d)*4)}
 return(sira?-x:x)+8|0}
// arama
const TN=1<<18,TM=TN-1,tK=new Int32Array(TN),tH=new Int32Array(TN),tP=new Int16Array(TN),tD=new Int8Array(TN),tB=new Int8Array(TN);
const MAXP=64,L=Array.from({length:MAXP+2},()=>new Int32Array(256)),SK=Array.from({length:MAXP+2},()=>new Int32Array(256)),K1=new Int32Array(MAXP+2),K2=new Int32Array(MAXP+2),gec=new Int32Array(16*128),pv=Array.from({length:MAXP+2},()=>new Int32Array(MAXP+2)),pn=new Int32Array(MAXP+2);
let dug=0,bitis=0,dur=false,kokYasak=null;
const simdi=()=>typeof performance!=='undefined'?performance.now():Date.now();
function puanla(l,S,n,tt,ply){for(let i=0;i<n;i++){const m=l[i];if(m===tt)S[i]=1e9;else if(m>>17&1||m>>14&7){const k=DEGER[b[m>>7&127]&7]||100,v=k*16-DEGER[b[m&127]&7]/16+(m>>14&7?DEGER[m>>14&7]*16:0);S[i]=(k<DEGER[b[m&127]&7]&&!(m>>14&7)&&degis(m)<0?-2e6:1e7)+v}else S[i]=m===K1[ply]?9e6:m===K2[ply]?8e6:gec[b[m&127]*128+(m>>7&127)]}}
const sec=(l,S,n,i)=>{let e=i;for(let j=i+1;j<n;j++)if(S[j]>S[e])e=j;if(e!==i){let t=l[e];l[e]=l[i];l[i]=t;t=S[e];S[e]=S[i];S[i]=t}return l[i]};
function sakin(A,B,ply){dug++;if((dug&1023)===0&&simdi()>bitis)dur=true;if(dur)return 0;pn[ply]=0;const ch=tehdit();let e=-MAT+ply;if(ply>=MAXP)return deger();if(!ch){e=deger();if(e>=B)return e;if(e>A)A=e}const l=L[ply],S=SK[ply],n=uret(l,!ch);puanla(l,S,n,0,ply);let y=0;for(let i=0;i<n;i++){const m=sec(l,S,n,i);if(!ch){if(S[i]<0)break;if(e+(DEGER[b[m>>7&127]&7]||100)+(m>>14&7?850:0)+180<A)continue}yap(m);if(saldiri(sah[sira^1],sira)){geri();continue}y++;const p=-sakin(-B,-A,ply+1);geri();if(dur)return 0;if(p>e){e=p;if(p>A){A=p;pvYaz(ply,m);if(p>=B)break}}}return ch&&!y?-MAT+ply:e}
const pvYaz=(p,m)=>{pv[p][0]=m;const n=pn[p+1];for(let i=0;i<n;i++)pv[p][i+1]=pv[p+1][i];pn[p]=n+1};
function neg(A,B,d,ply,bosOl){pn[ply]=0;if(ply&&(yarim>=100||tekrar(1)||evre<2&&yetersiz()))return 0;const ch=tehdit();if(ch)d++;if(d<=0)return sakin(A,B,ply);if(ply>=MAXP)return deger();dug++;if((dug&1023)===0&&simdi()>bitis)dur=true;if(dur)return 0;
 const kk=B-A>1;if(ply){A=Math.max(A,-MAT+ply);B=Math.min(B,MAT-ply-1);if(A>=B)return A}
 const i0=h1&TM;let tt=0;if(tK[i0]===h2&&tB[i0]){tt=tH[i0];if(ply&&tD[i0]>=d&&!kk){let p=tP[i0];if(p>29000)p-=ply;else if(p<-29000)p+=ply;const f=tB[i0];if(f===1||f===2&&p>=B||f===3&&p<=A)return p}}
 let st=0;if(!ch&&!kk){st=deger();if(d<4&&st-95*d>=B&&Math.abs(B)<29000)return st;if(bosOl&&d>2&&st>=B&&(sira?bagimsiz(1):bagimsiz(0))){bos();const p=-neg(-B,-B+1,d-3-(d>6?1:0),ply+1,false);bosGeri();if(dur)return 0;if(p>=B)return p>29000?B:p}}
 const l=L[ply],S=SK[ply],n=uret(l,false);puanla(l,S,n,tt,ply);let e=-MAT-1,em=0,y=0,A0=A;
 for(let i=0;i<n;i++){const m=sec(l,S,n,i);if(!ply&&kokYasak&&kokYasak.has(m))continue;const ses=!(m>>17&1)&&!(m>>14&7);if(!kk&&!ch&&ses&&d<3&&y>3&&st+110*d<A&&e>-29000)continue;yap(m);if(saldiri(sah[sira^1],sira)){geri();continue}y++;let p;
  if(y===1)p=-neg(-B,-A,d-1,ply+1,true);else{let R=0;if(d>2&&y>3&&ses&&!ch&&!tehdit())R=1+(y>9?1:0)+(d>6&&y>18?1:0);p=-neg(-A-1,-A,d-1-R,ply+1,true);if(p>A&&R)p=-neg(-A-1,-A,d-1,ply+1,true);if(p>A&&p<B)p=-neg(-B,-A,d-1,ply+1,true)}
  geri();if(dur)return 0;if(p>e){e=p;em=m;if(p>A){A=p;pvYaz(ply,m);if(p>=B){if(ses){if(K1[ply]!==m){K2[ply]=K1[ply];K1[ply]=m}const q=b[m&127]*128+(m>>7&127);gec[q]+=d*d;if(gec[q]>5e6)for(let j=0;j<gec.length;j++)gec[j]>>=1}break}}}}
 if(!y)return ply||!kokYasak?(ch?-MAT+ply:0):-MAT-1;if(ply||!kokYasak){let p=e;if(p>29000)p+=ply;else if(p<-29000)p-=ply;if(tK[i0]!==h2||d>=tD[i0]||B-A0>1){tK[i0]=h2;tH[i0]=em;tP[i0]=p;tD[i0]=d;tB[i0]=e>=B?2:e>A0?1:3}}return e}
function bagimsiz(c){for(let s=0;s<120;s++){if(s&136){s+=7;continue}const p=b[s];if(p&&p>>3===c&&(p&7)>1&&(p&7)<6)return true}return false}
function ara({ms=500,derinlik=40,cok=1}={}){dug=0;dur=false;bitis=simdi()+ms;K1.fill(0);K2.fill(0);for(let i=0;i<gec.length;i++)gec[i]>>=3;const Ys=yasal();cok=Math.min(cok,Ys.length);let o=[],dd=0;for(let d=1;d<=derinlik;d++){const y=[];kokYasak=null;const Z=new Set;for(let k=0;k<cok;k++){kokYasak=k?Z:null;let A=-MAT-1,B=MAT+1;const on=o[k]?.puan;if(d>4&&on!==undefined&&Math.abs(on)<2000&&!k){A=on-35;B=on+35}let p=neg(A,B,d,0,false);if(!dur&&(p<=A||p>=B)&&(A>-MAT-1||B<MAT+1))p=neg(-MAT-1,MAT+1,d,0,false);if(dur)break;const v=Array.from(pv[0].subarray(0,pn[0]));if(!v.length)break;y.push({puan:p,m:v[0],pv:v});Z.add(v[0])}if(y.length===cok){o=y.sort((x,z)=>z.puan-x.puan);dd=d}else break;if(Math.abs(o[0].puan)>29000&&MAT-Math.abs(o[0].puan)<=d&&cok===1)break;if(Ys.length===1&&d>5&&cok===1)break;if(simdi()>bitis-ms*.45&&cok===1&&d>3)break}kokYasak=null;
 if(!o.length&&Ys.length)o=[{puan:0,m:Ys[0],pv:[Ys[0]]}];return{derinlik:dd,dugum:dug,satir:o.map(x=>({puan:x.puan,uci:uci(x.m),pv:x.pv.map(uci)}))}}
// her kök hamleyi sabit derinlikte puanla (zayıf seviyeler için)
function hepsi(d,ms=1500){dug=0;dur=false;bitis=simdi()+ms;const o=[];for(const m of yasal()){yap(m);const p=-neg(-MAT-1,MAT+1,d-1,1,true);geri();if(dur)break;o.push({uci:uci(m),puan:p})}return o.sort((x,y)=>y.puan-x.puan)}
const SEV=[null,{d:1,t:150,sac:.3},{d:1,t:95,sac:.17},{d:2,t:65,sac:.09},{d:2,t:42,sac:.04},{d:3,t:28,sac:.015},{d:4,t:16,sac:0},{ms:350,t:9},{ms:1600,t:0}];
// az: süreli maçta en çok kaç ms düşünsün
function oyna(sv,az=9e9){const S=SEV[sv]||SEV[4];if(S.ms){const r=ara({ms:Math.min(S.ms,az),cok:S.t?3:1}).satir;const y=r.filter(x=>x.puan>r[0].puan-S.t);return y[Math.random()*y.length|0].uci}
 const r=hepsi(S.d,Math.min(1500,az));if(!r.length)return'';if(r[0].puan>29990&&Math.random()>S.sac)return r[0].uci;if(Math.random()<S.sac){const y=r.filter(x=>x.puan>r[0].puan-450);return y[Math.random()*y.length|0].uci}
 let T=0;const w=r.map(x=>{const q=Math.exp((x.puan-r[0].puan)/S.t);T+=q;return q});let z=Math.random()*T;for(let i=0;i<r.length;i++){z-=w[i];if(z<=0)return r[i].uci}return r[0].uci}
const oku=(f,H)=>{yukle(f);for(const u of H||[]){const m=bul(u);if(!m)break;yap(m)}};
// bu konuma gelene kadar alınan taşlar
const alinan=()=>Array.from(sA.subarray(0,sp)).filter(Boolean);
const perft=d=>{if(!d)return 1;const K=yasal();if(d===1)return K.length;let n=0;for(const m of K){yap(m);n+=perft(d-1);geri()}return n};
yukle();
return{yukle,oku,fen,yasal,yap,geri,uci,bul,san,tehdit,saldiri,degis,ara,hepsi,oyna,sonuc,deger,perft,kare,kareNo,bos,bosGeri,enUcuz,yetersiz,alinan,tahta:b,sah,DEGER,get sira(){return sira},get sayi(){return sp},get tam(){return tam},temizle(){tK.fill(0);tB.fill(0);gec.fill(0)}}}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){const M=Motor();self.onmessage=e=>{const q=e.data;let r;try{M.oku(q.fen,q.hamle);r=q.is==='oyna'?M.oyna(q.seviye,q.az):q.is==='hepsi'?M.hepsi(q.derinlik||3,q.ms):M.ara(q)}catch(x){r={hata:String(x)}}self.postMessage({no:q.no,r})}}
if(typeof module!=='undefined')module.exports=Motor;
