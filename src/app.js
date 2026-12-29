import { avviaBackup } from './backup.js';

export function startApp(env){
const MESI=['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
const P={L:'Luca',M:'Michela'};const other=p=>p==='L'?'M':'L';
const KIND={meta1:'1ª metà',meta2:'2ª metà',bella:'Bella',palio:'Mese in palio',trofeo:'Trofeo'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Math.random().toString(36).slice(2,9);
const ml=m=>{const[y,mm]=m.split('-');return MESI[+mm-1]+' '+y.slice(2)};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const thisMonth=()=>today().slice(0,7);
const dIt=d=>{const[y,m,g]=d.split('-');return +g+' '+MESI[+m-1]+' '+y};
const CUP='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1h8v2h3v2a4 4 0 0 1-3.6 4A4 4 0 0 1 9 11v2h3v2H4v-2h3v-2a4 4 0 0 1-2.4-2A4 4 0 0 1 1 5V3h3zm-1 4c0 .9.5 1.7 1.2 2V5zm10 0h-1.2v2c.7-.3 1.2-1.1 1.2-2"/></svg>';
let S=env.state;
let editH=null,showTxt=false,showImg=false,imgURL=null,penOpen=false,showMImg=false,mImgURL=null;
const bare=()=>{const c=Object.assign({},S);delete c.undo;delete c.redo;return JSON.stringify(c)};
function snap(label){const u=(S.undo||[]).slice(-9);u.push({label,s:bare()});S.undo=u;S.redo=[]}
function undo(){const u=S.undo||[],r=S.redo||[];const last=u.pop();if(!last)return;r.push({label:last.label,s:bare()});const prev=JSON.parse(last.s);prev.undo=u;prev.redo=r.slice(-10);prev.rev=S.rev;S=prev;editH=null;open=null;flash='Annullato: '+last.label+'.';save()}
function redo(){const u=S.undo||[],r=S.redo||[];const nx=r.pop();if(!nx)return;u.push({label:nx.label,s:bare()});const next=JSON.parse(nx.s);next.undo=u.slice(-10);next.redo=r;next.rev=S.rev;S=next;editH=null;open=null;flash='Ripristinato: '+nx.label+'.';save()}
let tab='partita',cur=null,open=null,readOnly=!!env.readOnly,A=null,timer=null,flash='';
const app=document.createElement('div');document.body.prepend(app);
function save(){S.rev=(S.rev||0)+1;render();env.save(S)}
const tot=m=>m.hands.reduce((a,h)=>({L:a.L+(+h.L||0),M:a.M+(+h.M||0)}),{L:0,M:0});
const wins=m=>m.hands.reduce((a,h)=>{if(!h.pen){const l=+h.L||0,n=+h.M||0;if(!l&&n>0)a.L++;else if(!n&&l>0)a.M++}return a},{L:0,M:0});
function loser(m){const t=tot(m);const oL=t.L>=m.target,oM=t.M>=m.target;if(!oL&&!oM)return null;if(oL&&oM)return t.L>=t.M?'L':'M';return oL?'L':'M'}
const item=id=>S.pal.find(p=>p.id===id);
const itemName=p=>p?(p.t==='mese'?ml(p.at):p.name):'?';
const months=o=>S.pal.filter(p=>p.t==='mese'&&p.owner===o).sort((a,b)=>a.at<b.at?-1:1);
function title(m){if(m.kind==='palio')return 'Mese in palio: '+itemName(item(m.stakes.L))+' contro '+itemName(item(m.stakes.M));if(m.kind==='trofeo')return m.name;return KIND[m.kind]+' di '+ml(m.month)}
const active=()=>S.matches.filter(m=>!m.done);
function render0(){
 const cL=S.pal.filter(p=>p.owner==='L'),cM=S.pal.filter(p=>p.owner==='M');
 const cnt=a=>a.filter(p=>p.t==='mese').length+' mesi, '+a.filter(p=>p.t==='trofeo').length+' trofei';
 const tabs=[['partita','Partita'],['nuova','Nuova sfida'],['palmares','Palmares'],['storico','Storico']];
 app.innerHTML='<header><h1>Scala 40, Luca contro Michela</h1><p class="sub">Luca '+cnt(cL)+' · Michela '+cnt(cM)+'</p><nav role="tablist">'+tabs.map(([k,v])=>'<button role="tab" data-tab="'+k+'" aria-selected="'+(tab===k)+'">'+v+'</button>').join('')+'</nav></header><main>'+(readOnly?'<p class="note">Sola lettura: puoi guardare ma non modificare.</p>':'')+(flash?'<p class="note">'+esc(flash)+'</p>':'')+(((S.undo||[]).length||(S.redo||[]).length)&&!readOnly?'<div class="undo"><span>'+((S.undo||[]).length?'Ultima azione: <b>'+esc(S.undo[S.undo.length-1].label)+'</b>':'Niente da annullare')+'<small class="muted" style="display:block">Tieni premuto 3 secondi</small></span><span class="row">'+((S.undo||[]).length?'<button class="btn sm" id="undo">Annulla</button>':'')+((S.redo||[]).length?'<button class="btn sm ghost" id="redo">Ripristina</button>':'')+'</span></div>':'')+({partita:vPartita,nuova:vNuova,palmares:vPal,storico:vStorico}[tab])()+'</main>';
 flash='';
}
function vPartita0(){
 const act=active();if(!act.length)return '<div class="card"><h2>Nessuna partita in corso</h2><p class="muted">Inizia una metà del mese, una bella, un mese in palio o un trofeo.</p><button class="btn" data-tab="nuova">Nuova sfida</button></div>';
 if(!act.find(m=>m.id===cur))cur=act[0].id;const m=act.find(x=>x.id===cur);const t=tot(m),lo=loser(m),wn=wins(m);
 const nh=m.hands.filter(x=>!x.pen).length;const dealer=nh%2===0?m.first:other(m.first);
 let h=act.length>1?'<div class="chips">'+act.map(x=>'<button class="chip" data-cur="'+x.id+'" aria-pressed="'+(x.id===cur)+'">'+esc(title(x))+'</button>').join('')+'</div>':'';
 h+='<div class="card"><h2>'+esc(title(m))+'</h2><p class="muted" style="margin-top:-6px">Si arriva a '+m.target+' · iniziata il '+dIt(m.start)+'</p><div class="score">'+['L','M'].map(p=>'<div class="pl" style="--c:var(--'+p+')"><div class="n">'+P[p]+'</div><div class="t">'+t[p]+'</div><div class="bar"><i style="width:'+Math.min(100,t[p]/m.target*100)+'%"></i></div><div class="muted">'+(t[p]>=m.target?'Fuori':'Mancano '+(m.target-t[p]))+'</div><div class="won">Mani vinte <b>'+wn[p]+'</b></div></div>').join('')+'</div>';
 if(!lo&&!m.first)h+='<p class="deal">Alzate la carta: chi dà le carte nella prima mano?</p><div class="grid2" style="margin-top:10px"><button class="btn" data-first="L" style="background:var(--L)">Luca</button><button class="btn" data-first="M" style="background:var(--M)">Michela</button></div>';else if(!lo)h+='<p class="deal">Mano '+(nh+1)+', dà le carte <b>'+P[dealer]+'</b></p><form id="hand"><div class="entry"><div><label for="hL">Punti Luca</label><input id="hL" inputmode="numeric" pattern="[0-9]*" placeholder="0"></div><div><label for="hM">Punti Michela</label><input id="hM" inputmode="numeric" pattern="[0-9]*" placeholder="0"></div></div><button class="btn wide">Segna la mano</button></form>'+(penOpen?'<form id="pen" class="penbox"><h3>Penalità</h3><div class="grid2"><div><label for="pw">A chi</label><select id="pw"><option value="L">Luca</option><option value="M">Michela</option></select></div><div><label for="pp">Punti</label><input id="pp" inputmode="numeric" pattern="[0-9]*" placeholder="es. 50"></div></div><div style="margin-top:10px"><label for="pr">Motivo</label><select id="pr"><option>Carte date male</option><option>Apertura senza i punti</option><option>Altro</option></select></div><div class="row" style="margin-top:10px"><button class="btn warn">Dai la penalità</button><button class="btn ghost" type="button" id="penclose">Chiudi</button></div><p class="muted" style="margin-bottom:0">Non conta come mano: il turno di chi dà le carte non cambia.</p></form>':'<button class="btn ghost wide" type="button" id="penopen">Dai una penalità</button>');
 h+='</div>';
 if(lo){const w=other(lo);h+='<div class="card win"><h2>Vince '+P[w]+'</h2><p>'+P[lo]+' arriva a '+t[lo]+' e supera '+m.target+'.</p>';
  if(m.kind==='palio'){const zero=t[w]===0,extra=months(lo).filter(p=>p.id!==m.stakes[lo]);
   h+='<p>'+P[w]+' conquista <b>'+esc(itemName(item(m.stakes[lo])))+'</b>.</p><label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="zero" style="width:22px;min-height:22px" '+(zero?'checked':'')+'> '+P[lo]+' perde a zero: cede un altro mese</label>'+(extra.length?'<div style="margin-top:8px"><label for="extra">Mese in più da cedere</label><select id="extra">'+extra.map(p=>'<option value="'+p.id+'">'+ml(p.at)+'</option>').join('')+'</select></div>':'<p class="muted">'+P[lo]+' non ha altri mesi da cedere.</p>')}
  else if(m.kind==='trofeo')h+='<p>Il trofeo va nel palmares di '+P[w]+'.</p>';
  h+='<button class="btn wide" id="confirm">Conferma risultato</button><p class="muted">Prima di confermare puoi ancora togliere una mano sbagliata.</p></div>'}
 if(m.hands.length){let L=0,M=0,k=0;h+='<div class="card"><h2>Mani</h2><p class="muted" style="margin-top:-6px">Tocca una mano per correggerla.</p><table><thead><tr><th>#</th><th>Dà</th><th>Luca</th><th>Michela</th><th></th></tr></thead><tbody>'+m.hands.map((x,i)=>{L+=+x.L||0;M+=+x.M||0;if(x.pen)return '<tr class="pen"><td colspan="2">Penalità'+(x.why?'<br><small>'+esc(x.why)+'</small>':'')+'</td><td>'+(x.pen==='L'?x.L:'')+' <span class="muted">'+L+'</span></td><td>'+(x.pen==='M'?x.M:'')+' <span class="muted">'+M+'</span></td><td><button class="x" data-delhand="'+i+'" aria-label="Togli penalità">×</button></td></tr>';const kk=k++;const d=kk%2===0?m.first:other(m.first);if(editH===i)return '<tr class="ed"><td>'+(kk+1)+'</td><td>'+P[d][0]+'</td><td><input id="eL" inputmode="numeric" value="'+(x.L||'')+'" aria-label="Punti Luca"></td><td><input id="eM" inputmode="numeric" value="'+(x.M||'')+'" aria-label="Punti Michela"></td><td><button class="btn sm" data-savehand="'+i+'">Salva</button></td></tr>';return '<tr class="hr" data-edithand="'+i+'"><td>'+(kk+1)+'</td><td>'+P[d][0]+'</td><td>'+(x.L||'')+' <span class="muted">'+L+'</span></td><td>'+(x.M||'')+' <span class="muted">'+M+'</span></td><td><button class="x" data-delhand="'+i+'" aria-label="Togli mano '+(i+1)+'">×</button></td></tr>'}).reverse().join('')+'</tbody></table></div>'}
 h+='<button class="btn wide" id="sharematch" style="margin:0 0 14px">Condividi la partita</button>'+(showMImg&&mImgURL?'<img src="'+mImgURL+'" alt="Situazione della partita" style="display:block;width:100%;border-radius:12px;margin-bottom:14px;border:1px solid var(--line)">':'');
 h+='<div class="row"><button class="btn ghost sm" id="drop">Elimina questa sfida</button></div>';
 return h}
function vNuova0(){
 const k=vNuova.k||'meta1';
 let f='<div class="card"><h2>Nuova sfida</h2><form id="new"><label>Che sfida è?</label><div class="kinds">'+Object.entries(KIND).map(([a,b])=>'<button type="button" class="kb" data-kind="'+a+'" aria-pressed="'+(a===k)+'"><b>'+b+'</b><small>'+({meta1:'a 201',meta2:'a 201',bella:'a 201',palio:'a 251, un mese a testa',trofeo:'a 201 o 251'})[a]+'</small></button>').join('')+'</div><input type="hidden" id="kind" value="'+k+'">';
 if(['meta1','meta2','bella'].includes(k))f+='<div style="margin-top:10px"><label for="month">Mese</label><input type="month" id="month" value="'+thisMonth()+'"></div><p class="muted">Si arriva a 201.</p>';
 if(k==='palio'){const o=p=>months(p).map(x=>'<option value="'+x.id+'">'+ml(x.at)+'</option>').join('');f+='<div class="grid2" style="margin-top:10px"><div><label for="sL">Luca mette</label><select id="sL">'+o('L')+'</select></div><div><label for="sM">Michela mette</label><select id="sM">'+o('M')+'</select></div></div><p class="muted">Si arriva a 251.</p>'}
 if(k==='trofeo')f+='<div style="margin-top:10px"><label for="tname">Nome del trofeo</label><input id="tname" placeholder="Trofeo vacanze 2027"></div><div style="margin-top:10px"><label for="ttarget">Si arriva a</label><select id="ttarget"><option>201</option><option>251</option></select></div>';
 f+='<p class="muted">Chi dà le carte nella prima mano lo scegliete al tavolo, dopo aver alzato la carta.</p><button class="btn wide">Inizia</button></form></div>';
 return f}
function vPal0(){
 const col=p=>{const a=S.pal.filter(x=>x.owner===p).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:(a.t==='mese')-(b.t==='mese'));
  return '<div class="col" style="--c:var(--'+p+')"><h3>'+P[p]+'</h3><div class="muted">'+a.filter(x=>x.t==='mese').length+' mesi · '+a.filter(x=>x.t==='trofeo').length+' trofei</div>'+a.map(x=>'<button class="it'+(x.t==='trofeo'?' tr':'')+'" data-open="'+x.id+'">'+(x.t==='trofeo'?CUP:'')+'<span>'+esc(itemName(x))+'</span>'+(x.log.length?'<small>conquistato</small>':'')+'</button>'+(open===x.id?'<div class="act">'+(x.log.length?'<p class="muted" style="margin:0 0 6px">'+x.log.map(l=>esc(l.why)+' il '+dIt(l.d)).join('<br>')+'</p>':'')+'<div class="row"><button class="btn sm" data-move="'+x.id+'">Passa a '+P[other(p)]+'</button><button class="btn sm warn" data-del="'+x.id+'">Elimina</button></div></div>':'')).join('')+'</div>'};
 return '<div class="card"><h2>Condividi con Michela</h2><p class="muted" style="margin-top:-6px">Una tabella con il punto della situazione, da mandare su WhatsApp.</p><button class="btn wide" id="shareimg">Condividi la tabella</button>'+(showImg&&imgURL?'<img src="'+imgURL+'" alt="Tabella del palmares" style="display:block;width:100%;border-radius:12px;margin-top:12px;border:1px solid var(--line)">':'')+(showTxt?'<textarea id="paltxt" readonly rows="9" style="width:100%;margin-top:10px;font:15px Archivo;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink)">'+esc(palText())+'</textarea><p class="muted">Tieni premuto sul testo, seleziona tutto e copia.</p>':'')+'</div><div class="card"><div class="pal">'+col('L')+col('M')+'</div></div><div class="card"><h2>Aggiungi a mano</h2><form id="addp"><div class="grid2"><div><label for="at">Tipo</label><select id="at"><option value="mese">Mese</option><option value="trofeo">Trofeo</option></select></div><div><label for="ao">A chi</label><select id="ao"><option value="L">Luca</option><option value="M">Michela</option></select></div></div><div class="grid2" style="margin-top:10px"><div><label for="am">Mese</label><input type="month" id="am" value="'+thisMonth()+'"></div><div><label for="an">Nome trofeo</label><input id="an" placeholder="solo per i trofei"></div></div><button class="btn wide">Aggiungi</button></form></div>'}
let D=env.D;
function wrapT(c,s,maxW){const ws=s.split(' ');const out=[];let l='';for(const w of ws){const t=l?l+' '+w:w;if(c.measureText(t).width>maxW&&l){out.push(l);l=w}else l=t}if(l)out.push(l);return out}
function lay(c,go){const W=1080,pad=56,F='Archivo, system-ui, sans-serif',gap=32,colW=(W-pad*2-gap)/2;
 const GREEN='#0f5a3c',INK='#14231b',MUTE='#5a6b61',LINE='#d3ddd6',COL={L:'#1d5fb4',M:'#c0265a'},GOLD='#a8820f';
 const txt=(s,x,y,f,col,al)=>{c.font=f+' '+F;if(go){c.fillStyle=col;c.textAlign=al||'left';c.fillText(s,x,y)}};
 const box=(x,y,w,h,col,r,stroke)=>{if(!go)return;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r||0);else c.rect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=4;c.stroke()}if(col){c.fillStyle=col;c.fill()}};
 const data=p=>{const a=S.pal.filter(x=>x.owner===p).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);return{ms:a.filter(x=>x.t==='mese'),tr:a.filter(x=>x.t==='trofeo')}};
 const d={L:data('L'),M:data('M')};
 const years=ms=>{const g={};ms.forEach(x=>{const y=x.at.slice(0,4);(g[y]=g[y]||[]).push(MESI[+x.at.slice(5)-1])});return Object.entries(g).map(([y,a])=>y+': '+a.join(', '))};
 if(go){c.fillStyle='#eef3ef';c.fillRect(0,0,W,c.canvas.height);c.fillStyle=GREEN;c.fillRect(0,0,W,190)}
 txt('Scala 40 · Palmares',pad,92,'800 60px','#fff');txt('Luca contro Michela, aggiornato al '+dIt(today()),pad,145,'400 30px','rgba(255,255,255,.85)');
 let y=222;
 ['L','M'].forEach((p,i)=>{const x=pad+i*(colW+gap),v=d[p];box(x,y,colW,244,'#fff',20);box(x+2,y+2,colW-4,240,null,18,COL[p]);
  txt(P[p],x+30,y+58,'700 38px',COL[p]);txt(String(v.ms.length),x+30,y+170,'800 116px',INK);const nw=c.measureText(String(v.ms.length)).width;txt(v.ms.length===1?'mese':'mesi',x+44+nw,y+170,'600 34px',MUTE);txt(v.tr.length+(v.tr.length===1?' trofeo':' trofei'),x+30,y+222,'700 28px',GOLD)});
 y+=244+56;const diff=d.L.ms.length-d.M.ms.length;
 txt(diff===0?'Mesi in parità':'In testa '+P[diff>0?'L':'M']+' di '+Math.abs(diff)+(Math.abs(diff)===1?' mese':' mesi'),W/2,y,'700 34px',INK,'center');
 y+=34;if(go){c.fillStyle=LINE;c.fillRect(pad,y,W-pad*2,2)}y+=56;
 const col=(p,x)=>{let yy=y;txt(P[p],x,yy,'800 34px',COL[p]);yy+=50;txt('Mesi',x,yy,'700 26px',MUTE);yy+=40;
  const ys=years(d[p].ms);if(!ys.length){txt('nessuno',x,yy,'400 28px',MUTE);yy+=40}
  for(const s of ys){c.font='400 28px '+F;for(const l of wrapT(c,s,colW)){txt(l,x,yy,'400 28px',INK);yy+=40}}
  yy+=18;txt('Trofei',x,yy,'700 26px',GOLD);yy+=40;if(!d[p].tr.length){txt('nessuno',x,yy,'400 28px',MUTE);yy+=40}
  for(const t of d[p].tr){c.font='400 28px '+F;wrapT(c,t.name,colW-30).forEach((l,j)=>{if(!j&&go){c.fillStyle=GOLD;c.beginPath();c.arc(x+8,yy-9,7,0,7);c.fill()}txt(l,x+30,yy,'400 28px',INK);yy+=40})}
  return yy};
 y=Math.max(col('L',pad),col('M',pad+colW+gap));
 const msA=S.pal.filter(x=>x.t==='mese'),hM={};S.matches.filter(m=>['meta1','meta2','bella'].includes(m.kind)&&m.month&&!msA.some(x=>x.at===m.month)).forEach(m=>{(hM[m.month]=hM[m.month]||{})[m.kind]=m});
 const MNI=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'],OR='#d9731a';
 for(const mo of Object.keys(hM).sort().reverse()){const h=hM[mo];y+=10;if(go){c.fillStyle=OR;c.fillRect(pad,y,W-pad*2,3)}y+=56;
  const nm=MNI[+mo.slice(5)-1];txt(nm.charAt(0).toUpperCase()+nm.slice(1)+' '+mo.slice(0,4)+' · mese in corso',pad,y,'800 34px',OR);y+=52;
  const split=h.meta1&&h.meta2&&h.meta1.done&&h.meta2.done&&h.meta1.winner!==h.meta2.winner;
  const rows=[['meta1','1ª metà'],['meta2','2ª metà']].concat((h.bella||split)?[['bella','Bella']]:[]);
  for(const [k,lab] of rows){const m=h[k];txt(lab,pad,y,'600 30px',INK);
   if(!m)txt('da giocare',W-pad,y,'400 28px',MUTE,'right');
   else if(m.done){const s2=tot(m);txt('vinta da '+P[m.winner]+'  ('+s2.L+' a '+s2.M+')',W-pad,y,'700 30px',COL[m.winner],'right')}
   else{const s2=tot(m);txt('in corso · Luca '+s2.L+', Michela '+s2.M,W-pad,y,'600 26px',OR,'right')}
   y+=48}}
 const act=active();if(act.length){y+=10;if(go){c.fillStyle=LINE;c.fillRect(pad,y,W-pad*2,2)}y+=56;txt('In corso',pad,y,'800 34px',INK);y+=50;
  for(const m of act){const s=tot(m);c.font='600 28px '+F;for(const l of wrapT(c,title(m),W-pad*2)){txt(l,pad,y,'600 28px',INK);y+=40}
   txt('Luca '+s.L,pad,y,'700 30px',COL.L);c.font='700 30px '+F;const w1=c.measureText('Luca '+s.L).width;txt('·',pad+w1+14,y,'700 30px',MUTE);txt('Michela '+s.M,pad+w1+40,y,'700 30px',COL.M);c.font='700 30px '+F;const w2=c.measureText('Michela '+s.M).width;txt('si arriva a '+m.target,pad+w1+40+w2+24,y,'400 28px',MUTE);y+=56}}
 return y+30}
function layM(c,go,m){const W=1080,pad=56,F='Archivo, system-ui, sans-serif',gap=32,colW=(W-pad*2-gap)/2;
 const GREEN='#0f5a3c',INK='#14231b',MUTE='#5a6b61',LINE='#d3ddd6',COL={L:'#1d5fb4',M:'#c0265a'},RED='#b3261e';
 const txt=(s,x,y,f,col,al)=>{c.font=f+' '+F;if(go){c.fillStyle=col;c.textAlign=al||'left';c.fillText(s,x,y)}};
 const box=(x,y,w,h,col,r,stroke)=>{if(!go)return;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r||0);else c.rect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=4;c.stroke()}if(col){c.fillStyle=col;c.fill()}};
 const wn=wins(m),t=tot(m),lo=loser(m),nh=m.hands.filter(x=>!x.pen).length,dealer=nh%2===0?m.first:other(m.first);
 if(go){c.fillStyle='#eef3ef';c.fillRect(0,0,W,c.canvas.height);c.fillStyle=GREEN;c.fillRect(0,0,W,200)}
 txt(lo?'Scala 40 · Partita finita':'Scala 40 · Partita in sospeso',pad,88,'800 54px','#fff');
 c.font='400 30px '+F;txt(wrapT(c,title(m)+' · si arriva a '+m.target,W-pad*2)[0],pad,145,'400 30px','rgba(255,255,255,.88)');
 txt((lo?'Aggiornata al ':'Sospesa il ')+dIt(today()),pad,182,'400 24px','rgba(255,255,255,.7)');
 let y=232;
 ['L','M'].forEach((p,i)=>{const x=pad+i*(colW+gap);box(x,y,colW,250,'#fff',20);box(x+2,y+2,colW-4,246,null,18,COL[p]);
  txt(P[p],x+30,y+58,'700 38px',COL[p]);txt(String(t[p]),x+30,y+170,'800 116px',INK);
  box(x+30,y+192,colW-60,14,LINE,7);box(x+30,y+192,Math.max(14,(colW-60)*Math.min(1,t[p]/m.target)),14,COL[p],7);
  txt(t[p]>=m.target?'Fuori':'Mancano '+(m.target-t[p]),x+30,y+236,'600 26px',MUTE);txt('Mani vinte '+wn[p],x+colW-30,y+236,'700 26px',COL[p],'right')});
 y+=250+60;
 txt(lo?'Vince '+P[other(lo)]:(m.first?'Si riprende dalla mano '+(nh+1)+', dà le carte '+P[dealer]:'Ancora da iniziare'),W/2,y,'700 34px',INK,'center');
 y+=36;if(go){c.fillStyle=LINE;c.fillRect(pad,y,W-pad*2,2)}y+=54;
 const cx=[pad,pad+110,pad+560,W-pad];
 txt('Mano',cx[0],y,'700 24px',MUTE);txt('Dà',cx[1],y,'700 24px',MUTE);txt('Luca',cx[2],y,'700 24px',MUTE,'right');txt('Michela',cx[3],y,'700 24px',MUTE,'right');y+=16;
 let L=0,M=0,k=0;
 for(const x of m.hands){L+=+x.L||0;M+=+x.M||0;y+=46;if(go){c.fillStyle=LINE;c.fillRect(pad,y-34,W-pad*2,1)}
  if(x.pen){txt('Penalità'+(x.why?' · '+x.why:''),cx[0],y,'600 26px',RED)}
  else{const d=k%2===0?m.first:other(m.first);k++;txt(String(k),cx[0],y,'400 28px',INK);txt(P[d],cx[1],y,'400 28px',MUTE)}
  const cell=(v,run,xr,col)=>{txt(String(run),xr,y,'400 24px',MUTE,'right');c.font='400 24px '+F;const rw=c.measureText(String(run)).width;if(v)txt(String(v),xr-rw-18,y,'700 28px',col,'right')};
  cell(x.L,L,cx[2],x.pen?RED:INK);cell(x.M,M,cx[3],x.pen?RED:INK)}
 if(!m.hands.length){y+=46;txt('Nessuna mano ancora',cx[0],y,'400 28px',MUTE)}
 return y+50}
async function makeMatchImg(m){try{await document.fonts.load('800 54px Archivo');await document.fonts.load('400 28px Archivo')}catch(e){}
 const cv=document.createElement('canvas');cv.width=1080;cv.height=10;const c=cv.getContext('2d');cv.height=Math.ceil(layM(c,false,m));layM(c,true,m);
 return new Promise((ok,ko)=>cv.toBlob(b=>b?ok(b):ko(new Error('blob')),'image/png'))}
async function makeImg(){try{await document.fonts.load('800 60px Archivo');await document.fonts.load('400 28px Archivo')}catch(e){}
 const cv=document.createElement('canvas');cv.width=1080;cv.height=10;const c=cv.getContext('2d');cv.height=Math.ceil(lay(c,false));lay(c,true);
 return new Promise((ok,ko)=>cv.toBlob(b=>b?ok(b):ko(new Error('blob')),'image/png'))}
function palText(){const fmt=p=>{const a=S.pal.filter(x=>x.owner===p).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);const ms=a.filter(x=>x.t==='mese'),tr=a.filter(x=>x.t==='trofeo');return P[p]+': '+ms.length+' mesi, '+tr.length+' trofei\nMesi: '+(ms.map(x=>ml(x.at)).join(', ')||'nessuno')+(tr.length?'\nTrofei: '+tr.map(x=>x.name).join(', '):'')};
 let t='Palmares Scala 40, aggiornato al '+dIt(today())+'\n\n'+fmt('L')+'\n\n'+fmt('M');const act=active();if(act.length)t+='\n\nIn corso:\n'+act.map(m=>{const s=tot(m);return title(m)+': Luca '+s.L+', Michela '+s.M+' (si arriva a '+m.target+')'}).join('\n');return t}
function vStorico0(){const d=S.matches.filter(m=>m.done).reverse();if(!d.length)return '<div class="card"><h2>Storico</h2><p class="muted">Le sfide concluse compariranno qui.</p></div>';
 return '<div class="card"><h2>Storico</h2><table class="stack"><thead><tr><th>Sfida</th><th>Data</th><th>Luca</th><th>Michela</th><th>Vince</th></tr></thead><tbody>'+d.map(m=>{const t=tot(m);return '<tr><td>'+esc(title(m))+'</td><td>'+dIt(m.end)+'</td><td>'+t.L+'</td><td>'+t.M+'</td><td><b style="color:var(--'+m.winner+')">'+P[m.winner]+'</b></td></tr>'}).join('')+'</tbody></table></div>'}
const IC={partita:'<svg viewBox="0 0 24 24"><rect x="4" y="3" width="12" height="17" rx="2"/><path d="M8 7h4M19 6v13"/></svg>',nuova:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',palmares:'<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M12 14v4M8 20h8M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/></svg>',storico:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>'};
const SU={L:'&#9824;&#xFE0E;',M:'&#9829;&#xFE0E;'};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const MEDAL='<span class="medal"><svg viewBox="0 0 16 16"><path d="M4 1h8v4a4 4 0 0 1-3 3.9V11h3v2H4v-2h3V8.9A4 4 0 0 1 4 5z"/></svg></span>';
const PENS=[['Carta avversario girata',5],['Scarto che attacca',10],['Carte date sbagliate',15],['Altro',0]];
function heroTitle(m){if(m.kind==='palio')return esc(cap(itemName(item(m.stakes.L))))+' <em>contro</em> '+esc(cap(itemName(item(m.stakes.M))));if(m.kind==='trofeo')return esc(m.name);return esc(KIND[m.kind])+' <em>di</em> '+esc(ml(m.month))}
const heroSimple=(eb,t)=>'<p class="eyebrow">'+eb+'</p><h1 class="ttl">'+t+'</h1>';
function render(){
 const cL=S.pal.filter(p=>p.owner==='L'&&p.t==='mese').length,cM=S.pal.filter(p=>p.owner==='M'&&p.t==='mese').length;
 const tabs=[['partita','Partita'],['nuova','Nuova'],['palmares','Palmares'],['storico','Storico']];
 const top=(readOnly?'<p class="note">Sola lettura: puoi guardare ma non modificare.</p>':'')+(flash?'<p class="note">'+esc(flash)+'</p>':'');
 const ub=(((S.undo||[]).length||(S.redo||[]).length)&&!readOnly)?'<div class="undo"><span class="ul">'+((S.undo||[]).length?'<b>'+esc(S.undo[S.undo.length-1].label)+'</b> · tieni premuto 3 s':'Niente da annullare')+'</span>'+((S.undo||[]).length?'<button class="btn sm" id="undo">Annulla</button>':'')+((S.redo||[]).length?'<button class="btn sm ghost" id="redo">Ripristina</button>':'')+'</div>':'';
 const [hero,body]=({partita:vPartita,nuova:vNuova,palmares:vPal,storico:vStorico}[tab])();
 app.innerHTML='<div class="felt"><div class="brand"><b>Scala 40 <button class="rf" id="refresh" aria-label="Aggiorna" title="Aggiorna">&#8635;</button></b><span>Luca <em>'+cL+'</em> – <em>'+cM+'</em> Michela</span></div>'+ub+hero+'</div><main class="sheet">'+top+body+'</main><nav class="tabbar" role="tablist">'+tabs.map(([k,v])=>'<button role="tab" data-tab="'+k+'" aria-selected="'+(tab===k)+'">'+IC[k]+'<span>'+v+'</span></button>').join('')+'</nav>';
 flash='';
}
function vPartita(){
 const act=active();if(!act.length)return [heroSimple('Nessuna partita in corso','Mischiate <em>le carte</em>'),'<div class="card"><h2>Pronti per la prossima?</h2><p class="muted">Inizia una metà del mese, una bella, un mese in palio o un trofeo.</p><button class="btn wide" data-tab="nuova">Nuova sfida</button></div>'];
 if(!act.find(m=>m.id===cur))cur=act[0].id;const m=act.find(x=>x.id===cur);const t=tot(m),lo=loser(m),wn=wins(m);
 const nh=m.hands.filter(x=>!x.pen).length;const dealer=nh%2===0?m.first:other(m.first);
 let hero=(act.length>1?'<div class="hchips">'+act.map(x=>'<button data-cur="'+x.id+'" aria-pressed="'+(x.id===cur)+'">'+esc(title(x))+'</button>').join('')+'</div>':'')+'<p class="eyebrow">'+esc(KIND[m.kind])+' · si arriva a '+m.target+' · dal '+dIt(m.start)+'</p><h1 class="ttl">'+heroTitle(m)+'</h1>';
 hero+='<div class="cards">'+['L','M'].map(p=>'<div class="pc pc-'+p+'"><span class="cn tl">'+P[p][0]+'<i>'+SU[p]+'</i></span><span class="cn br">'+P[p][0]+'<i>'+SU[p]+'</i></span><b class="pt">'+t[p]+'</b><span class="who">'+P[p]+'</span><span class="pbar"><i style="width:'+Math.min(100,t[p]/m.target*100)+'%"></i></span><span class="left">'+(t[p]>=m.target?'Fuori':'mancano '+(m.target-t[p]))+'<br><b>'+wn[p]+'</b> mani vinte</span></div>').join('')+'</div>';
 hero+=lo?'<div class="pill"><span class="dk">&#9733;</span>Vince <b>'+P[other(lo)]+'</b></div>':!m.first?'<div class="pill"><span class="dk">?</span>Alzate la carta</div>':'<div class="pill"><span class="dk">'+(nh+1)+'</span>Mano '+(nh+1)+' · dà le carte <b>'+P[dealer]+'</b></div>';
 let h='';
 if(!lo&&!m.first)h+='<div class="card"><p class="lbl">Alzate la carta: chi dà le carte nella prima mano?</p><div class="grid2"><button class="btn" data-first="L" style="background:#1d5fb4">Luca</button><button class="btn" data-first="M" style="background:#c0265a">Michela</button></div></div>';
 else if(!lo)h+='<form id="hand"><p class="lbl">Segna la mano</p><div class="ins"><label class="inb" style="--c:var(--L)"><small>Luca</small><input id="hL" inputmode="numeric" pattern="[0-9]*" placeholder="0" autocomplete="off"></label><label class="inb" style="--c:var(--M)"><small>Michela</small><input id="hM" inputmode="numeric" pattern="[0-9]*" placeholder="0" autocomplete="off"></label></div><div class="qchips">'+(penOpen?'':'<button type="button" class="qc pn" id="penopen">Penalità</button>')+'</div><button class="btn wide">Segna la mano</button></form>'+(penOpen?'<form id="pen" class="penbox"><h3>Penalità</h3><label for="pr">Motivo</label><select id="pr">'+PENS.map((p,i)=>'<option value="'+i+'">'+esc(p[0])+(p[1]?' · '+p[1]+' punti':'')+'</option>').join('')+'</select><div class="grid2" style="margin-top:10px"><div><label for="pw">A chi</label><select id="pw"><option value="L"'+(dealer==='L'?' selected':'')+'>Luca</option><option value="M"'+(dealer==='M'?' selected':'')+'>Michela</option></select></div><div><label for="pp">Punti</label><input id="pp" inputmode="numeric" pattern="[0-9]*" value="'+PENS[0][1]+'"></div></div><div class="row" style="margin-top:10px"><button class="btn warn">Dai la penalità</button><button class="btn ghost" type="button" id="penclose">Chiudi</button></div><p class="muted" style="margin-bottom:0">Non conta come mano: il turno di chi dà le carte non cambia. Con "Altro" scrivi tu i punti.</p></form>':'');
 if(lo){const w=other(lo);h+='<div class="card win"><h2>Vince '+P[w]+'</h2><p>'+P[lo]+' arriva a '+t[lo]+' e supera '+m.target+'.</p>';
  if(m.kind==='palio'){const zero=t[w]===0,extra=months(lo).filter(p=>p.id!==m.stakes[lo]);
   h+='<p>'+P[w]+' conquista <b>'+esc(itemName(item(m.stakes[lo])))+'</b>.</p><label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="zero" style="width:22px;min-height:22px" '+(zero?'checked':'')+'> '+P[lo]+' perde a zero: cede un altro mese</label>'+(extra.length?'<div style="margin-top:8px"><label for="extra">Mese in più da cedere</label><select id="extra">'+extra.map(p=>'<option value="'+p.id+'">'+ml(p.at)+'</option>').join('')+'</select></div>':'<p class="muted">'+P[lo]+' non ha altri mesi da cedere.</p>')}
  else if(m.kind==='trofeo')h+='<p>Il trofeo va nel palmares di '+P[w]+'.</p>';
  h+='<button class="btn wide" id="confirm">Conferma risultato</button><p class="muted">Prima di confermare puoi ancora togliere una mano sbagliata.</p></div>'}
 const cz=(a,b)=>a?String(a):(b>0?'<span class="cl">chiude</span>':'');
 if(m.hands.length){let L=0,M=0,k=0;h+='<div class="card" style="margin-top:14px"><h2>Mani</h2><p class="muted" style="margin-top:-6px">Tocca una mano per correggerla.</p><table class="hands"><thead><tr><th>#</th><th>Dà</th><th>Luca</th><th>Michela</th><th></th></tr></thead><tbody>'+m.hands.map((x,i)=>{L+=+x.L||0;M+=+x.M||0;if(x.pen)return '<tr class="pen"><td colspan="2">Penalità'+(x.why?'<br><small>'+esc(x.why)+'</small>':'')+'</td><td>'+(x.pen==='L'?x.L:'')+' <span class="muted">'+L+'</span></td><td>'+(x.pen==='M'?x.M:'')+' <span class="muted">'+M+'</span></td><td><button class="x" data-delhand="'+i+'" aria-label="Togli penalità">×</button></td></tr>';const kk=k++;const d=kk%2===0?m.first:other(m.first);if(editH===i)return '<tr class="ed"><td>'+(kk+1)+'</td><td>'+P[d][0]+'</td><td><input id="eL" inputmode="numeric" value="'+(x.L||'')+'" aria-label="Punti Luca"></td><td><input id="eM" inputmode="numeric" value="'+(x.M||'')+'" aria-label="Punti Michela"></td><td><button class="btn sm" data-savehand="'+i+'">Salva</button></td></tr>';return '<tr class="hr" data-edithand="'+i+'"><td>'+(kk+1)+'</td><td>'+P[d]+'</td><td>'+cz(x.L,x.M)+' <span class="muted">'+L+'</span></td><td>'+cz(x.M,x.L)+' <span class="muted">'+M+'</span></td><td><button class="x" data-delhand="'+i+'" aria-label="Togli mano '+(kk+1)+'">×</button></td></tr>'}).reverse().join('')+'</tbody></table></div>'}
 h+='<button class="btn gold wide" id="sharematch" style="margin:2px 0 14px">Condividi la partita</button>'+(showMImg&&mImgURL?'<img src="'+mImgURL+'" alt="Situazione della partita" style="display:block;width:100%;border-radius:14px;margin-bottom:14px;border:1px solid var(--line)">':'');
 h+='<div class="row"><button class="btn ghost sm" id="drop">Elimina questa sfida</button></div>';
 return [hero,h]}
function vNuova(){
 const k=vNuova.k||'meta1';
 let f='<div class="card"><form id="new"><label>Che sfida è?</label><div class="kinds">'+Object.entries(KIND).map(([a,b])=>'<button type="button" class="kb" data-kind="'+a+'" aria-pressed="'+(a===k)+'"><b>'+b+'</b><small>'+({meta1:'a 201',meta2:'a 201',bella:'a 201',palio:'a 251, un mese a testa',trofeo:'a 201 o 251'})[a]+'</small></button>').join('')+'</div><input type="hidden" id="kind" value="'+k+'">';
 if(['meta1','meta2','bella'].includes(k))f+='<div style="margin-top:10px"><label for="month">Mese</label><input type="month" id="month" value="'+thisMonth()+'"></div><p class="muted">Si arriva a 201.</p>';
 if(k==='palio'){const o=p=>months(p).map(x=>'<option value="'+x.id+'">'+ml(x.at)+'</option>').join('');f+='<div class="grid2" style="margin-top:10px"><div><label for="sL">Luca mette</label><select id="sL">'+o('L')+'</select></div><div><label for="sM">Michela mette</label><select id="sM">'+o('M')+'</select></div></div><p class="muted">Si arriva a 251.</p>'}
 if(k==='trofeo')f+='<div style="margin-top:10px"><label for="tname">Nome del trofeo</label><input id="tname" placeholder="Trofeo vacanze 2027"></div><div style="margin-top:10px"><label for="ttarget">Si arriva a</label><select id="ttarget"><option>201</option><option>251</option></select></div>';
 f+='<p class="muted">Chi dà le carte nella prima mano lo scegliete al tavolo, dopo aver alzato la carta.</p><button class="btn wide">Inizia</button></form></div>';
 return [heroSimple('Nuova sfida','Che cosa <em>vi giocate?</em>'),f]}
function vPal(){
 const ms=S.pal.filter(x=>x.t==='mese'),trs=S.pal.filter(x=>x.t==='trofeo').sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);
 const n=p=>ms.filter(x=>x.owner===p).length,nt=p=>trs.filter(x=>x.owner===p).length;
 const hero='<p class="eyebrow">Palmares</p><h1 class="ttl">Luca <em>contro</em> Michela</h1><div class="score"><div class="s"><b>'+n('L')+'</b><span>Luca</span></div><div class="dash">–</div><div class="s"><b>'+n('M')+'</b><span>Michela</span></div></div><p class="lead">mesi vinti · trofei: Luca '+nt('L')+', Michela '+nt('M')+'</p>';
 const panel=x=>'<div class="act"><b>'+esc(itemName(x))+'</b> · di '+P[x.owner]+(x.log.length?'<p class="muted" style="margin:4px 0 0">'+x.log.map(l=>esc(l.why)+' il '+dIt(l.d)).join('<br>')+'</p>':'')+'<div class="row" style="margin-top:8px"><button class="btn sm" data-move="'+x.id+'">Passa a '+P[other(x.owner)]+'</button><button class="btn sm warn" data-del="'+x.id+'">Elimina</button></div></div>';
 const ys=ms.map(x=>+x.at.slice(0,4));const y0=ys.length?Math.min(...ys):+thisMonth().slice(0,4),y1=Math.max(+thisMonth().slice(0,4),...ys);
 const INI=['G','F','M','A','M','G','L','A','S','O','N','D'];let years='';
 const MN=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
 const halfM={};S.matches.filter(m=>['meta1','meta2','bella'].includes(m.kind)&&m.month&&!ms.some(x=>x.at===m.month)).forEach(m=>{(halfM[m.month]=halfM[m.month]||{})[m.kind]=m});
 const hcol=m=>m&&m.done?'var(--'+m.winner+')':'var(--line)';
 const prog=Object.keys(halfM).sort().reverse().map(mo=>{const h=halfM[mo];const row=(k,lab)=>{const m=h[k];return '<div class="hrow"><span>'+lab+'</span>'+(!m?'<span class="hs">da giocare</span>':m.done?'<span class="own '+m.winner+'">'+P[m.winner]+'</span>':'<span class="hs live">in corso · '+tot(m).L+' – '+tot(m).M+'</span>')+'</div>'};const split=h.meta1&&h.meta2&&h.meta1.done&&h.meta2.done&&h.meta1.winner!==h.meta2.winner;return '<div class="card prog"><h2>'+cap(MN[+mo.slice(5)-1])+' '+mo.slice(0,4)+' <small>mese in corso</small></h2>'+row('meta1','1ª metà')+row('meta2','2ª metà')+((h.bella||split)?row('bella','Bella'):'')+'</div>'}).join('');
 for(let y=y1;y>=y0;y--){const inY=ms.filter(x=>x.at.slice(0,4)==String(y));
  years+='<div class="card year"><h2>'+y+' <small>Luca '+inY.filter(x=>x.owner==='L').length+' · Michela '+inY.filter(x=>x.owner==='M').length+'</small></h2><div class="months">'+INI.map((c,i)=>{const x=inY.find(z=>+z.at.slice(5)===i+1);return x?'<button class="mo" data-open="'+x.id+'" aria-pressed="'+(open===x.id)+'" aria-label="'+esc(ml(x.at))+', '+P[x.owner]+'"><i class="'+x.owner+(x.log.length?' cq':'')+'"></i>'+c+'</button>':(halfM[y+'-'+String(i+1).padStart(2,'0')]?'<span class="mo"><i class="half" style="--a:'+hcol(halfM[y+'-'+String(i+1).padStart(2,'0')].meta1)+';--b:'+hcol(halfM[y+'-'+String(i+1).padStart(2,'0')].meta2)+'"></i>'+c+'</span>':'<span class="mo"><i></i>'+c+'</span>')}).join('')+'</div>'+(inY.some(x=>x.id===open)?panel(item(open)):'')+'</div>'}
 const trCard='<div class="card"><h2>Trofei</h2>'+(trs.length?trs.slice().reverse().map(x=>'<button class="tr" data-open="'+x.id+'">'+MEDAL+'<span>'+esc(x.name)+'</span><span class="own '+x.owner+'">'+P[x.owner]+'</span></button>'+(open===x.id?panel(x):'')).join(''):'<p class="muted">Nessun trofeo ancora.</p>')+'</div>';
 const body='<button class="btn gold wide" id="shareimg" style="margin:0 0 12px">Condividi la tabella</button>'+(showImg&&imgURL?'<img src="'+imgURL+'" alt="Tabella del palmares" style="display:block;width:100%;border-radius:14px;margin-bottom:12px;border:1px solid var(--line)">':'')+(showTxt?'<textarea id="paltxt" readonly rows="9" style="width:100%;margin-bottom:10px;font:15px Archivo;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink)">'+esc(palText())+'</textarea>':'')+prog+years.replace('</h2>','</h2><div class="legend"><span><i style="background:var(--L)"></i>Luca</span><span><i style="background:var(--M)"></i>Michela</span><span><i style="box-shadow:0 0 0 2px var(--gold);background:var(--line)"></i>conquistato in palio</span><span><i style="box-shadow:0 0 0 2px #f08a24;background:var(--line)"></i>mese in corso</span></div><div style="height:10px"></div>')+trCard+'<div class="card"><h2>Aggiungi a mano</h2><form id="addp"><div class="grid2"><div><label for="at">Tipo</label><select id="at"><option value="mese">Mese</option><option value="trofeo">Trofeo</option></select></div><div><label for="ao">A chi</label><select id="ao"><option value="L">Luca</option><option value="M">Michela</option></select></div></div><div class="grid2" style="margin-top:10px"><div><label for="am">Mese</label><input type="month" id="am" value="'+thisMonth()+'"></div><div><label for="an">Nome trofeo</label><input id="an" placeholder="solo per i trofei"></div></div><button class="btn wide">Aggiungi</button></form></div>';
 return [hero,body]}
function vStorico(){const d=S.matches.filter(m=>m.done).reverse();const hero=heroSimple('Storico','Sfide concluse: <em>'+d.length+'</em>');if(!d.length)return [hero,'<div class="card"><p class="muted">Le sfide concluse compariranno qui.</p></div>'];
 return [hero,'<div class="card"><table class="stack"><thead><tr><th>Sfida</th><th>Data</th><th>Luca</th><th>Michela</th><th>Vince</th></tr></thead><tbody>'+d.map(m=>{const t=tot(m);return '<tr><td>'+esc(title(m))+'</td><td>'+dIt(m.end)+'</td><td>'+t.L+'</td><td>'+t.M+'</td><td><b style="color:var(--'+m.winner+')">'+P[m.winner]+'</b></td></tr>'}).join('')+'</tbody></table></div>']}
function autoEnd(m){const lo=loser(m);if(!lo)return false;if(m.kind==='palio'&&tot(m)[other(lo)]===0)return false;confirmMatch(m);return true}
function confirmMatch(m){
 const lo=loser(m),w=other(lo),d=today();m.done=true;m.winner=w;m.end=d;
 if(m.kind==='palio'){const give=id=>{const it=item(id);if(it&&it.owner===lo){it.owner=w;it.log.push({d,why:'Conquistato da '+P[w]})}};give(m.stakes[lo]);
  const z=document.getElementById('zero'),x=document.getElementById('extra');if(z&&z.checked&&x){give(x.value);m.extra=x.value}
  flash=P[w]+' conquista '+itemName(item(m.stakes[lo]))+(m.extra?' e '+itemName(item(m.extra)):'')+'.'}
 else if(m.kind==='trofeo'){S.pal.push({id:uid(),t:'trofeo',name:m.name,at:d.slice(0,7),owner:w,log:[]});flash=m.name+' a '+P[w]+'.'}
 else{const done=S.matches.filter(x=>x.done&&x.month===m.month);const a=done.find(x=>x.kind==='meta1'),b=done.find(x=>x.kind==='meta2');let champ=null;
  if(m.kind==='bella')champ=w;else if(a&&b){if(a.winner===b.winner)champ=w;else if(!S.matches.some(x=>x.kind==='bella'&&x.month===m.month)){const nb={id:uid(),kind:'bella',month:m.month,target:201,first:null,hands:[],start:d,done:false};S.matches.push(nb);cur=nb.id;flash='Una metà a testa: ho aperto la bella di '+ml(m.month)+'.'}}
  else flash=P[w]+' vince la '+KIND[m.kind]+' di '+ml(m.month)+'.';
  if(champ){if(S.pal.some(p=>p.t==='mese'&&p.at===m.month))flash=ml(m.month)+' era già nel palmares: correggilo a mano se serve.';else{S.pal.push({id:'m'+m.month.replace('-','').slice(2)+uid().slice(0,3),t:'mese',at:m.month,owner:champ,log:[]});flash=P[champ]+' si prende '+ml(m.month)+'!'}}}
 save()}
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){const tr=e.target.closest('tr[data-edithand]');if(tr&&!readOnly){editH=+tr.dataset.edithand;render();document.getElementById('eL')?.focus()}return}const ds=b.dataset;
 if(ds.tab){tab=ds.tab;showTxt=false;showImg=false;render();return}
 if(b.id==='sharematch'){const m=S.matches.find(x=>x.id===cur);if(!m)return;b.disabled=true;b.textContent='Preparo l\'immagine…';makeMatchImg(m).then(blob=>{if(mImgURL)URL.revokeObjectURL(mImgURL);mImgURL=URL.createObjectURL(blob);showMImg=true;
  if(D){render();D.save({filename:'partita-scala40.png',data:blob}).then(()=>{flash='Partita pronta da mandare a Michela.';render()},e=>{if(!(e&&e.code==='declined')){flash='Se non si apre la condivisione, tieni premuto sull\'immagine in fondo per salvarla o inviarla.';render()}})}
  else{flash='Tieni premuto sull\'immagine in fondo per salvarla o inviarla.';render()}}).catch(()=>{flash='Non sono riuscito a creare l\'immagine: riprova tra un momento.';render()});return}
 if(b.id==='shareimg'){b.disabled=true;b.textContent='Preparo la tabella…';makeImg().then(blob=>{if(imgURL)URL.revokeObjectURL(imgURL);imgURL=URL.createObjectURL(blob);showImg=true;showTxt=false;
  if(D){render();D.save({filename:'palmares-scala40.png',data:blob}).then(()=>{flash='Tabella pronta da mandare a Michela.';render()},e=>{const k=e&&e.code;if(k!=='declined'){flash='Se non si apre la condivisione, tieni premuto sull\'immagine qui sotto per salvarla o inviarla.';render()}})}
  else{flash='Tieni premuto sull\'immagine qui sotto per salvarla o inviarla.';render()}}).catch(()=>{flash='Non sono riuscito a creare l\'immagine: riprova tra un momento.';render()});return}
 if(b.id==='sharepal'){const t=palText();const ok=()=>{flash='Palmares copiato: ora incollalo nel messaggio per Michela.';render()},ko=()=>{showTxt=true;render()};try{navigator.clipboard.writeText(t).then(ok,ko)}catch(e){ko()}return}
 if(ds.kind){vNuova.k=ds.kind;render();return}
 if(b.id==='refresh'){location.reload();return}
 if(ds.q){const a=document.getElementById('hL'),b2=document.getElementById('hM');if(ds.q==='cL'){a.value='0';b2.focus();lastIn='hM'}else if(ds.q==='cM'){b2.value='0';a.focus();lastIn='hL'}else{const el=document.getElementById(lastIn);el.value=(parseInt(el.value)||0)+(+ds.q)}return}
 if(ds.cur){cur=ds.cur;editH=null;showMImg=false;render();return}
 if(readOnly)return;
 const m=S.matches.find(x=>x.id===cur);
 if(b.id==='undo'||b.id==='redo')return;
 if(ds.first&&m){snap('primo a dare le carte');m.first=ds.first;flash='Dà le carte '+P[ds.first]+'.';save();return}
 if(b.id==='penopen'){penOpen=true;render();document.getElementById('pp')?.focus();return}
 if(b.id==='penclose'){penOpen=false;render();return}
 if(ds.delhand!=null&&m){snap(m.hands[+ds.delhand].pen?'penalità tolta':'mano tolta');m.hands.splice(+ds.delhand,1);editH=null;save();return}
 if(ds.savehand!=null&&m){const i=+ds.savehand,L=parseInt(document.getElementById('eL').value)||0,M=parseInt(document.getElementById('eM').value)||0;snap('mano '+(i+1)+' corretta');m.hands[i]={L,M};editH=null;if(!autoEnd(m))save();return}
 if(b.id==='confirm'&&m){snap('conferma di '+title(m));confirmMatch(m);return}
 if(b.id==='drop'&&m){if(b.dataset.sure){snap('sfida eliminata');S.matches=S.matches.filter(x=>x!==m);save()}else{b.dataset.sure=1;b.textContent='Tocca di nuovo per eliminare';b.classList.add('warn')}return}
 if(ds.open){open=open===ds.open?null:ds.open;render();return}
 if(ds.move){const it=item(ds.move);snap(itemName(it)+' spostato');it.owner=other(it.owner);it.log.push({d:today(),why:'Spostato a mano a '+P[it.owner]});open=null;save();return}
 if(ds.del){if(b.dataset.sure){snap(itemName(item(ds.del))+' eliminato');S.pal=S.pal.filter(x=>x.id!==ds.del);open=null;save()}else{b.dataset.sure=1;b.textContent='Sicuro?'}return}
});
let hold=null,lastIn='hL',hidAt=0;
app.addEventListener('focusin',e=>{if(e.target.id==='hL'||e.target.id==='hM')lastIn=e.target.id});
app.addEventListener('pointerdown',e=>{const b=e.target.closest('#undo,#redo');if(!b||readOnly)return;e.preventDefault();b.classList.add('holding');const id=b.id;clearTimeout(hold);hold=setTimeout(()=>{hold=null;id==='undo'?undo():redo()},3000)});
const stopHold=e=>{if(e.type==='pointerleave'&&!(e.target.classList&&e.target.classList.contains('holding')))return;if(hold){clearTimeout(hold);hold=null}document.querySelectorAll('.holding').forEach(x=>x.classList.remove('holding'))};
['pointerup','pointerleave','pointercancel'].forEach(t=>app.addEventListener(t,stopHold,true));
app.addEventListener('contextmenu',e=>{if(e.target.closest('#undo,#redo'))e.preventDefault()});
app.addEventListener('change',e=>{if(e.target.id==='pr'){const p=PENS[+e.target.value];const pp=document.getElementById('pp');if(p&&pp){pp.value=p[1]||'';if(!p[1])pp.focus()}return}if(e.target.id==='kind'){vNuova.k=e.target.value;render()}});
app.addEventListener('submit',e=>{e.preventDefault();if(readOnly)return;const v=id=>document.getElementById(id)?.value;const f=e.target.id;
 if(f==='pen'){const m=S.matches.find(x=>x.id===cur);const w=v('pw'),pts=parseInt(v('pp'))||0;if(!m||!pts)return;snap('penalità a '+P[w]);m.hands.push({L:w==='L'?pts:0,M:w==='M'?pts:0,pen:w,why:(PENS[+v('pr')]||['Penalità'])[0]});penOpen=false;flash=pts+' punti di penalità a '+P[w]+'.';if(!autoEnd(m))save();return}
 if(f==='hand'){const m=S.matches.find(x=>x.id===cur);const L=parseInt(v('hL'))||0,M=parseInt(v('hM'))||0;if(!L&&!M)return;snap('mano '+(m.hands.length+1)+' segnata');m.hands.push({L,M});editH=null;if(!autoEnd(m))save();document.getElementById('hL')?.focus();return}
 if(f==='new'){const k=v('kind'),m={id:uid(),kind:k,first:null,hands:[],start:today(),done:false,target:201};
  if(k==='palio'){if(!v('sL')||!v('sM')){flash='Servono un mese di Luca e uno di Michela.';render();return}m.target=251;m.stakes={L:v('sL'),M:v('sM')}}
  else if(k==='trofeo'){m.name=(v('tname')||'').trim()||'Trofeo senza nome';m.target=+v('ttarget')}
  else m.month=v('month')||thisMonth();
  snap('nuova sfida');S.matches.push(m);cur=m.id;tab='partita';save();return}
 if(f==='addp'){const t=v('at'),o=v('ao');snap('voce aggiunta al palmares');if(t==='mese'){const at=v('am');if(!at)return;S.pal.push({id:'x'+uid(),t,at,owner:o,log:[]})}else{const n=(v('an')||'').trim();if(!n)return;S.pal.push({id:'x'+uid(),t,name:n,at:v('am')||thisMonth(),owner:o,log:[]})}save()}
});
avviaBackup({getState:()=>S,readOnly,restore:dati=>{if(readOnly)return;snap('backup ripristinato');const undo=S.undo,redo=S.redo,rev=S.rev;S={...dati,rev,undo,redo};editH=null;open=null;penOpen=false;tab='partita';cur=active()[0]?.id||null;flash='Backup ripristinato. Se hai sbagliato, usa Annulla.';save()}});
render();
if(readOnly)document.body.classList.add('ro');
env.onRemote(ns=>{if((ns.rev||0)<(S.rev||0))return;const keep=['hL','hM','pp'].map(id=>{const e=document.getElementById(id);return e?[id,e.value,document.activeElement===e]:null}).filter(Boolean);ns.undo=S.undo;ns.redo=S.redo;S=ns;render();for(const [id,v,f] of keep){const e=document.getElementById(id);if(e){e.value=v;if(f)e.focus()}}});
}
