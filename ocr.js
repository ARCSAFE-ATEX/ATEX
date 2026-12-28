/* Lecture d'une plaque sur le téléphone : Tesseract, fichiers locaux, rien n'est envoyé */
(()=>{
let outil=null, fin;
const charge=()=>outil??=(async()=>{ if(!self.Tesseract) await new Promise((ok,ko)=>{ const s=document.createElement('script'); s.src='ocr/tesseract.min.js'; s.onload=ok; s.onerror=ko; document.head.append(s); });
  const d=new URL('ocr/',document.baseURI).href; return Tesseract.createWorker('eng',1,{workerPath:d+'worker.min.js',corePath:d+'tesseract-core-simd-lstm.wasm.js',langPath:d.slice(0,-1),workerBlobURL:false,gzip:false,cacheMethod:'none'}); })().catch(e=>{ outil=null; throw e; });
/* Niveaux de gris, contraste local : le fond est estimé sur une version très réduite puis retiré */
function prepare(im,rot,max){ const k=Math.min(3,max/Math.max(im.width,im.height)), w=Math.round(im.width*k), h=Math.round(im.height*k), T=rot%180?[h,w]:[w,h], c=document.createElement('canvas'); [c.width,c.height]=T; const g=c.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality='high'; g.translate(T[0]/2,T[1]/2); g.rotate(rot*Math.PI/180); g.drawImage(im,-w/2,-h/2,w,h); g.setTransform(1,0,0,1,0,0);
  const f=document.createElement('canvas'), q=Math.max(1,Math.round(T[0]/40)), r=Math.max(1,Math.round(T[1]/40)); f.width=q; f.height=r; const G=f.getContext('2d'); G.imageSmoothingQuality='high'; G.drawImage(c,0,0,q,r); const b=document.createElement('canvas'); [b.width,b.height]=T; const B=b.getContext('2d',{willReadFrequently:true}); B.imageSmoothingQuality='high'; B.drawImage(f,0,0,T[0],T[1]);
  const I=g.getImageData(0,0,...T), a=I.data, F=B.getImageData(0,0,...T).data; for(let i=0;i<a.length;i+=4){ const v=.3*a[i]+.59*a[i+1]+.11*a[i+2], m=.3*F[i]+.59*F[i+1]+.11*F[i+2]; a[i]=a[i+1]=a[i+2]=Math.max(0,Math.min(255,150+(v-m)*2.2)); } g.putImageData(I,0,0); return c; }
const note=t=>[/\bE?Ex\s*[a-z\[]/,/II\s*\(?[123]\)?\s*[GD]/,/II[ABC]\b/,/\bT[1-6]\b|T\s?\d{2,3}\s*°/,/ATEX/,/\bIP\s?\d\d/,/\b[GD][abc]\b/].filter(r=>r.test(t)).length;
/* Une lecture à la fois : le document et la plaque partagent le même outil */
let suite=Promise.resolve(); const tour=f=>(...a)=>{ const p=suite.then(()=>f(...a)); suite=p.catch(()=>{}); return p; };
self.mobile.lire=tour(async(blob,nettoyer)=>{ clearTimeout(fin); const w=await charge(), im=await createImageBitmap(blob), P=[]; let best=null;
  const passe=async(rot,psm,max)=>{ await w.setParameters({tessedit_pageseg_mode:String(psm),user_defined_dpi:'200'}); const {data}=await w.recognize(prepare(im,rot,max),{},{text:true}); const n=nettoyer(data.text); n.note=note(n.marquage); n.rot=rot; P.push(n); if(!best||n.note>best.note) best=n; };
  await passe(0,11,1800); if(best.note<5) await passe(0,6,1800);
  if(best.note<3) for(const r of [90,270,180]){ await passe(r,11,1500); if(best.note>=4) break; }
  if(best.note<5&&best.note>0) await passe(best.rot,11,2600);
  fin=setTimeout(()=>{ outil=null; w.terminate(); },60000);
  return {marquage:best.note?best.marquage:'',lignes:best.lignes,passes:P.map(p=>[p.rot,p.note])}; });
/* Page d'un document : texte complet, page remise droite si besoin */
self.mobile.lireDoc=tour(async blob=>{ clearTimeout(fin); const w=await charge(), im=await createImageBitmap(blob); let best='', n=-1;
  /* Une page à l'envers donne aussi des lettres : on compte les mots attendus dans un document de conformité */
  const mots=/conformit|directive|certificat|attestation|fabricant|manufactur|marquage|marking|normes?\b|standard|protection|equipment|[ée]quipement|produ[ci]t|explosi|ATEX|60079|\bpour\b|\bdans\b|\bles?\b|\bthe\b|\band\b|\bder\b/gi;
  for(const r of [0,90,270,180]){ await w.setParameters({tessedit_pageseg_mode:'3',user_defined_dpi:'200'}); const {data}=await w.recognize(prepare(im,r,2500),{},{text:true}), k=(data.text.match(mots)||[]).length; if(k>n){ n=k; best=data.text; } if(n>=5) break; }
  fin=setTimeout(()=>{ outil=null; w.terminate(); },60000); return best; });
})();
