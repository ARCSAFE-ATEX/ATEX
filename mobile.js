/* Version téléphone : tout reste dans la mémoire de l'appareil, rien ne part sur internet */
(()=>{
const urls={}, blobs={}, CLE='atex-etudes-v1', $=(h)=>{ const d=document.createElement('div'); d.innerHTML=h; return d.firstElementChild; };
/* Photos : base IndexedDB, relue entièrement à l'ouverture */
const base=new Promise((ok,ko)=>{ const r=indexedDB.open('atex-photos',1); r.onupgradeneeded=()=>r.result.createObjectStore('ph'); r.onsuccess=()=>ok(r.result); r.onerror=()=>ko(r.error); });
base.catch(()=>{});
const tx=async(m,f)=>{ const b=await base; return new Promise((ok,ko)=>{ const t=b.transaction('ph',m), r=f(t.objectStore('ph')); t.oncomplete=()=>ok(r?.result); t.onerror=t.onabort=()=>ko(t.error); }); };
const poser=(id,buf)=>{ blobs[id]=new Blob([buf],{type:'image/jpeg'}); urls[id]=URL.createObjectURL(blobs[id]); };
self.mobile={url:id=>urls[id]||'',blob:id=>blobs[id]||null,pret:null};
const lues=(async()=>{ const k=await tx('readonly',s=>s.getAllKeys()), v=await tx('readonly',s=>s.getAll()); const txt=localStorage.getItem(CLE)||'';
  k.forEach((id,i)=>{ if(txt.includes(id)) poser(id,v[i]); else tx('readwrite',s=>s.delete(id)).catch(()=>{}); }); })().catch(()=>{});
/* Fichiers : iOS exige un appui au moment du partage */
function feuille(filename,blob){ document.querySelector('.fe')?.remove(); const f=new File([blob],filename,{type:blob.type||'application/octet-stream'});
  const d=$(`<div class="fe" role="dialog" aria-label="Fichier prêt"><p><b>Fichier prêt</b><br><span></span></p><div class="row"><button class="k">Partager ou enregistrer</button><button class="x">Fermer</button></div></div>`); d.querySelector('span').textContent=filename;
  const lien=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(f); a.download=filename; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),60000); };
  const [p,x]=d.querySelectorAll('button'); x.onclick=()=>d.remove();
  p.onclick=async()=>{ let peut=false; try{ peut=navigator.canShare?.({files:[f]}); }catch(e){} if(!peut){ lien(); return d.remove(); } try{ await navigator.share({files:[f]}); d.remove(); }catch(e){ if(e?.name!=='AbortError'){ lien(); d.remove(); } } };
  document.body.append(d); p.focus({preventScroll:true}); }
const TY={docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',json:'application/json'};
const S={downloads:{save:async({filename,data})=>{ feuille(filename,new Blob([data],{type:TY[filename.split('.').pop()]||''})); return {status:'pret'}; }},
  assets:{upload:async b=>{ const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8), buf=await b.arrayBuffer(); await tx('readwrite',s=>{ s.put(buf,id); }); poser(id,buf); navigator.storage?.persist?.().catch(()=>{}); return {id}; }}};
window.claude={use:async n=>S[n]||null};
addEventListener('DOMContentLoaded',()=>{
  lues.then(()=>self.mobile.pret?.());
  /* Conseil d'installation, tant que la page est ouverte dans le navigateur */
  const inst=navigator.standalone||matchMedia('(display-mode: standalone)').matches, main=document.getElementById('vue');
  const vu=()=>{ try{ return localStorage.getItem('atex-conseil'); }catch(e){} }, tactile=matchMedia('(pointer:coarse)').matches;
  if(!inst&&!vu()){ const c=$(`<div class="w"><div class="inst"><b>${tactile?'Installer sur le téléphone':"Installer sur l'ordinateur"}</b> : ${tactile?"bouton Partager de Safari, puis « Sur l'écran d'accueil »":"icône d'installation à droite de la barre d'adresse, dans Chrome ou Edge"}. ${tactile?"Travaillez ensuite depuis l'icône : les études saisies ici, dans le navigateur, n'y sont pas recopiées. ":''}<button class="x">Ne plus afficher</button></div></div>`); c.querySelector('button').onclick=()=>{ try{ localStorage.setItem('atex-conseil','1'); }catch(e){} c.remove(); }; main.before(c); }
  const pied=$(`<footer class="w pied"><p>Version ${VERSION}. Les études et les photos restent sur cet appareil. Exportez les études importantes depuis l'onglet Rapport.</p><button class="x">Chercher une mise à jour</button> <span role="status"></span></footer>`); main.after(pied);
  if(!('serviceWorker' in navigator)) return;
  const dit=t=>pied.querySelector('span').textContent=t; let reg, touche=false, demande=false; const deja=!!navigator.serviceWorker.controller;
  for(const e of ['pointerdown','keydown']) addEventListener(e,()=>touche=true,{once:true,capture:true});
  const appliquer=()=>{ demande=true; reg.waiting?.postMessage('appliquer'); };
  const prete=()=>{ if(!reg.waiting||!deja) return; if(!touche) return appliquer(); if(document.querySelector('.maj')) return; const b=$('<div class="maj" role="status"><span>Nouvelle version prête. Vos études sont conservées.</span><button>Mettre à jour</button></div>'); b.lastChild.onclick=appliquer; document.body.prepend(b); dit(''); };
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(demande) location.reload(); });
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{ reg=r; prete();
    r.addEventListener('updatefound',()=>{ const n=r.installing; n?.addEventListener('statechange',()=>{ if(n.state==='installed') prete(); if(n.state==='redundant'&&!r.active) dit('Copie hors ligne incomplète : rouvrez la page avec internet.'); }); });
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) r.update().catch(()=>{}); });
    pied.querySelector('button').onclick=async()=>{ dit('Recherche…'); try{ await r.update(); if(r.waiting) prete(); else dit(r.installing?'Téléchargement de la nouvelle version…':'Vous avez la dernière version.'); }catch(e){ dit('Pas de connexion. Réessayez avec internet.'); } };
  }).catch(()=>dit('La copie hors ligne n\'a pas pu être installée.'));
});
})();
