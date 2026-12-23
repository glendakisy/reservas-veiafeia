/* App de reservas Véia Feia: mesmo código pro link dos clientes (index.html)
   e pro link da equipe (equipe.html). Precisa de config.js e planta.js antes. */
{
const $=s=>document.querySelector(s);
const EQUIPE=document.body.classList.contains('equipe');
const DOW=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const AREA={interna:'Área interna',vidro:'Casa de vidro',externa:'Área externa'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;return h>>>0};
const keyOf=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const show=d=>d.getDay()===5||d.getDay()===6;
const closed=d=>d.getDay()===1;
const today=new Date();today.setHours(0,0,0,0);
const days=[...Array(14)].map((_,i)=>{const d=new Date(today);d.setDate(d.getDate()+i);return d});
const areasOf=d=>show(d)?['interna','vidro','externa']:['interna','vidro'];
const tablesOf=d=>T.filter(t=>areasOf(d).includes(t.a));
const fmtDay=d=>`${DOW[d.getDay()]} ${d.getDate()}/${String(d.getMonth()+1).padStart(2,'0')}`;
/* reservas pelo site: até as 17h do próprio dia (hora de Recife) */
const LIMITE=17*60;
const minRecife=()=>{try{const p=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Recife',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());return +p.find(x=>x.type==='hour').value*60+ +p.find(x=>x.type==='minute').value}catch(e){const n=new Date();return n.getHours()*60+n.getMinutes()}};
const passou17=()=>minRecife()>=LIMITE;
const late=d=>!EQUIPE&&keyOf(d)===keyOf(today)&&passou17();

/* ---------- dados ---------- */
const sb=(typeof SUPABASE_URL==='string'&&SUPABASE_URL&&window.supabase)?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY):null;
const DEMO=!sb;
let cache={},logado=false,lastErr='';
const ERROS={MESA_OCUPADA:'Opa, alguém acabou de reservar essa mesa. Escolha outra.',FECHADO:'Segunda a casa não abre.',TARDE:'As reservas pelo site pra hoje fecharam às 17h. Fale com a gente no WhatsApp.',EXTERNA_FECHADA:'A área externa só abre na sexta e no sábado.',MESAS_PESSOAS:'A quantidade de mesas não bate com o número de pessoas.',DIA_INVALIDO:'Esse dia não está aberto pra reserva.',MESA_INVALIDA:'Mesa inválida.',nome_ok:'O nome é obrigatório.'};
const errMsg=e=>{const m=String(e?.message||e||'');for(const k in ERROS)if(m.includes(k))return ERROS[k];return'Não deu pra reservar agora. Tente de novo ou chame no WhatsApp.'};

/* modo demonstração (sem Supabase configurado) */
const NOMES=['Ana Paula','Carlos','Fernanda','João Pedro','Mariana','Rafael','Juliana','Bruno'];
function demoList(d){const k=keyOf(d),out=[];tablesOf(d).forEach(t=>{if(hash(k+t.id)%100<(show(d)?38:15)){const h=hash(t.id+k);out.push({id:'ex'+t.id+k,codigo:'EX-'+(h%900+100),mesas:[t.id],pessoas:2+h%3,nome:NOMES[h%NOMES.length]+' (exemplo)',fone:'(81) 99555-0'+String(h%1000).padStart(3,'0'),obs:'',chegou:false})}});
 let mine=[];try{mine=JSON.parse(localStorage.getItem('vf-demo')||'[]')}catch(e){}return[...out,...mine.filter(r=>r.dia===k)]}

async function refresh(){
 const k0=keyOf(days[0]),k1=keyOf(days[days.length-1]);
 try{
  if(DEMO){days.forEach(d=>cache[keyOf(d)]=demoList(d))}
  else if(EQUIPE&&logado){
   const {data,error}=await sb.from('reservas').select('id,codigo,dia,mesas,pessoas,nome,fone,obs,chegou').gte('dia',k0).lte('dia',k1).eq('cancelada',false).order('criada_em');
   if(error){
    /* sem permissão de ler a tabela: mostra ao menos as mesas ocupadas */
    const r2=await sb.rpc('mesas_ocupadas',{d_ini:k0,d_fim:k1});if(r2.error)throw error;
    cache={};r2.data.forEach(r=>(cache[r.dia]??=[]).push({id:'',codigo:'',mesas:[String(r.mesa)],pessoas:'',nome:'(nome indisponível)',fone:'',obs:'',chegou:false}));
    all();$('#upd').textContent='Mesas ocupadas aparecendo, mas os NOMES estão bloqueados no Supabase. Falta rodar o ajuste (liberar-equipe.sql).';return;
   }
   cache={};data.forEach(r=>(cache[r.dia]??=[]).push({...r,mesas:r.mesas.map(String)}));
  }else{
   const {data,error}=await sb.rpc('mesas_ocupadas',{d_ini:k0,d_fim:k1});
   if(error)throw error;cache={};data.forEach(r=>(cache[r.dia]??=[]).push({mesas:[String(r.mesa)]}));
  }
  lastErr='';const n=new Date();$('#upd').textContent=DEMO?'Modo demonstração: reservas de exemplo.':`Atualizado às ${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;
 }catch(e){lastErr='Sem conexão agora. Tentando de novo...';$('#upd').textContent=lastErr}
 all();
}
const list=d=>cache[keyOf(d)]||[];

/* ---------- estado e desenho ---------- */
let st={day:Math.max(0,days.findIndex(d=>!closed(d))),pes:4,area:'interna',sel:[]};
const zonaOf=id=>{const t=T.find(x=>x.id===id);return t?(t.zona||AREA[t.a]):''};
const capOf=id=>(T.find(t=>t.id===id)||{}).cap||4;
const capSel=(a=st.sel)=>a.reduce((s,id)=>s+capOf(id),0);
/* regra da casa: sobrou 1 pessoa, vai 1 cadeira extra numa mesa de 4; sobrou 2 ou mais, abre outra mesa */
const extraOf=a=>a.some(id=>capOf(id)===4)?1:0;
const capEf=(a=st.sel)=>capSel(a)+extraOf(a);
const cadeiraOf=(mesas,pes)=>pes>capSel(mesas.map(String))?1:0;
const okSel=()=>st.sel.length>0&&capEf()>=st.pes;
const trim=()=>{for(;;){if(st.sel.length<2)break;const i=st.sel.findIndex(id=>capEf(st.sel.filter(x=>x!==id))>=st.pes);if(i<0)break;st.sel.splice(i,1)}};
const takenOf=d=>{const m={};list(d).forEach(r=>r.mesas.forEach(id=>m[id]=r));return m};
const freeOf=d=>{const tk=takenOf(d);return tablesOf(d).filter(t=>!tk[t.id]).length};
const statusOf=d=>{const f=freeOf(d);return f===0?'lot':f<=3?'quase':''};
const seats=t=>[!t.noT&&[t.x,t.y-24,22,7],!t.noB&&[t.x,t.y+24,22,7],!t.noL&&[t.x-24,t.y,7,22],!t.noR&&[t.x+24,t.y,7,22]].filter(Boolean);

function bulbs(){$('#bulbs').innerHTML=[...Array(16)].map((_,i)=>{const x=40+i*72;const y=8+Math.abs(Math.sin(x/300*Math.PI))*28;return`<circle class="bulb" cx="${x}" cy="${y+6}" r="5" fill="#f2c14e"/>`}).join('')}
function renderDays(){
 $('#days').innerHTML=days.map((d,i)=>{
  if(closed(d))return`<button type="button" class="day" id="d${i}" disabled aria-label="${fmtDay(d)}, fechado"><small>${i===0?'Hoje':DOW[d.getDay()]}</small><b>${d.getDate()}</b><span class="tag lot">Fechado</span></button>`;
  const s=statusOf(d);
  return`<button type="button" class="day${s==='lot'?' full':''}" id="d${i}" aria-pressed="${i===st.day}" aria-label="${fmtDay(d)}${show(d)?', tem show':''}${s==='lot'?', lotado':s==='quase'?', quase lotando':''}"><small>${i===0?'Hoje':DOW[d.getDay()]}</small><b>${d.getDate()}</b>${s==='lot'?'<span class="tag lot">LOTADO</span>':s==='quase'?'<span class="tag quase">Quase lotando</span>':''}${show(d)?'<span class="tag show">Show</span>':''}</button>`}).join('');
 $('#mes').textContent=`${MES[days[st.day].getMonth()]} · aberto ${HOR[days[st.day].getDay()]}`;
}
function renderMap(){
 const d=days[st.day],tk=takenOf(d),fechou=late(d);
 if(!areasOf(d).includes(st.area))st.area='interna';
 st.sel=st.sel.filter(id=>!tk[id]);
 $('#map').innerHTML=DECOR[st.area]+T.filter(t=>t.a===st.area).map(t=>{
  const r=tk[t.id],e=!EQUIPE&&st.sel.includes(t.id),cls=r?(r.chegou?'res cheg':'res'):e?'esc':'';
  const who=r&&r.nome?r.nome.split(' ')[0].slice(0,8):'';
  const ch=seats(t).map(([x,y,w,h])=>t.bis?`<circle class="ch" cx="${x}" cy="${y}" r="6"/>`:`<rect class="ch" x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="3"/>`).join('');
  const neon=r?`${t.round?`<circle class="glow" cx="${t.x}" cy="${t.y}" r="22"/>`:`<rect class="glow" x="${t.x-21}" y="${t.y-21}" width="42" height="42" rx="7"/>`}<g class="orb" style="transform-origin:${t.x}px ${t.y}px"><circle cx="${t.x}" cy="${t.y}" r="31" fill="none" stroke="rgba(247,255,60,.35)" stroke-width="1.2" stroke-dasharray="2 4"/><circle cx="${t.x}" cy="${t.y-31}" r="7" fill="rgba(247,255,60,.3)"/><circle cx="${t.x}" cy="${t.y-31}" r="3.8" fill="#f7ff3c"/></g>`:'';
  const lab=r?'reservada':e?'escolhendo':'livre';
  return`<g class="t ${cls}" data-id="${t.id}" ${!EQUIPE&&(r||fechou)?'aria-disabled="true"':'tabindex="0" role="button"'} aria-pressed="${e}" aria-label="Mesa ${t.id}, ${t.cap||4} lugares, ${lab}${who?', '+esc(r.nome):''}">${neon}${ch}${t.round?`<circle class="top" cx="${t.x}" cy="${t.y}" r="18"/>`:`<rect class="top" x="${t.x-17}" y="${t.y-17}" width="34" height="34" rx="5"/>`}<text x="${t.x}" y="${t.y-(r||e||t.bis?5:0)}">${t.id}</text>${r?`<text class="s" x="${t.x}" y="${t.y+9}">${who?esc(who):'RESERV.'}</text>`:e?`<text class="s" x="${t.x}" y="${t.y+9}">SUA</text>`:t.bis?`<text class="s" x="${t.x}" y="${t.y+11}">${t.cap===2?'2 lug.':'bistrô'}</text>`:''}</g>`;
 }).join('');
 document.querySelectorAll('.tab').forEach(b=>{const a=b.dataset.a,on=areasOf(d).includes(a);b.disabled=!on;b.setAttribute('aria-selected',a===st.area);const f=T.filter(t=>t.a===a&&!tk[t.id]).length;$('#c-'+a).textContent=on?`${f} ${f===1?'livre':'livres'}`:'só sex e sáb'});
 const s=statusOf(d),f=freeOf(d);
 $('#livres').textContent=`${f} de ${tablesOf(d).length} mesas livres`;
 $('#banner').innerHTML=fechou?`<div class="banner lot"><b>Reservas pra hoje encerradas.</b> Pelo site, as reservas do dia vão até as 17h. Escolha outro dia ou chame a gente no WhatsApp.</div>`:s==='lot'?`<div class="banner lot"><b>LOTADO em ${esc(fmtDay(d))}.</b> Todas as mesas já foram reservadas. Escolha outro dia ou chame no WhatsApp pra lista de espera.</div>`:s==='quase'?`<div class="banner quase"><b>Corre, tá quase lotando!</b> ${f===1?'Só resta 1 mesa livre':'Só restam '+f+' mesas livres'} em ${esc(fmtDay(d))}.</div>`:!show(d)?`<div class="banner info">A área externa abre pra reserva só na sexta e no sábado.</div>`:'';
 const sel=st.sel.length,cap=capSel(),ok=okSel(),falta=st.pes-capEf(),cad=ok&&cap<st.pes;
 $('#picktxt').textContent=sel?`Mesa${sel>1?'s':''} ${st.sel.join(' e ')} · ${cap} lugares${cad?' + 1 cadeira extra':''}`:'Toque numa mesa verde';
 $('#pickinfo').textContent=!ok?(sel?`Pra ${st.pes} pessoas, escolha mais uma mesa.`:`Escolha mesas que somem ${st.pes} ${st.pes===1?'lugar':'lugares'} ou mais.`):`${fmtDay(d)} · ${st.pes} ${st.pes===1?'pessoa':'pessoas'}${cad?' · a gente coloca 1 cadeira extra na mesa':''} · chegada até 19h30`;
 $('#go').disabled=!ok;
 $('#mesasnote').textContent='As mesas têm 4 lugares. Se sobrar 1 pessoa, a gente coloca 1 cadeira extra; se sobrarem 2 ou mais, escolha outra mesa. Os bistrôs da casa de vidro têm 2.';
 $('#resumo').textContent=ok?`${fmtDay(d)} · ${st.pes} ${st.pes===1?'pessoa':'pessoas'} · mesa${sel>1?'s':''} ${st.sel.join(' e ')}${cad?' + 1 cadeira extra':''}`:'Escolha dia, pessoas e mesa acima.';
 if(EQUIPE&&logado)renderPainel();
}
function renderPes(){$('#pes').textContent=st.pes;$('#pestxt').textContent=st.pes===1?'pessoa':'pessoas';trim()}
function renderPainel(){
 const d=days[st.day],l=[...list(d)].sort((a,b)=>(+a.mesas[0])-(+b.mesas[0]));
 $('#ptitle').textContent=`Reservas de ${fmtDay(d)}`;
 const pes=l.reduce((s,r)=>s+(+r.pessoas||0),0),cheg=l.filter(r=>r.chegou).length;
 $('#stats').innerHTML=[[l.length,'reservas'],[pes,'pessoas'],[freeOf(d),'mesas livres'],[cheg,'já chegaram']].map(([v,t])=>`<div class="stat"><b>${v}</b>${t}</div>`).join('');
 $('#lista').innerHTML=l.length?l.map(r=>{const t=T.find(x=>x.id===r.mesas[0]);return`<div class="row${r.chegou?' ok':''}"><div class="m">${esc(r.mesas.join('+'))}<small>${esc(t?(t.zona||AREA[t.a]):'')}</small></div><div><b>${esc(r.nome)}</b><div class="note" style="margin:0">${esc(r.pessoas)} pessoas${cadeiraOf(r.mesas,+r.pessoas)?' (+1 cadeira extra)':''} · ${esc(r.fone)} · ${esc(r.codigo)}${r.obs?' · '+esc(r.obs):''}</div></div><div class="acts" style="margin:0"><button class="btn sm ghost" data-ed="${esc(r.mesas[0])}">Editar</button><button class="btn sm" data-ok="${esc(r.id)}">${r.chegou?'Desfazer':'Chegou'}</button><button class="btn sm ghost" data-x="${esc(r.id)}">Cancelar</button></div></div>`}).join(''):'<p class="note">Nenhuma reserva nesse dia ainda.</p>';
}
function all(){renderDays();renderPes();renderMap()}

/* ---------- ações ---------- */
$('#days').addEventListener('click',e=>{const b=e.target.closest('.day');if(!b||b.disabled)return;st.day=+b.id.slice(1);st.sel=[];all()});
$('#menos').onclick=()=>{st.pes=Math.max(1,st.pes-1);renderPes();renderMap()};
$('#mais').onclick=()=>{st.pes=Math.min(20,st.pes+1);renderPes();renderMap()};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{st.area=b.dataset.a;renderMap()});
const pick=g=>{if(EQUIPE){if(g)abrir(g.dataset.id);return}if(!g||g.classList.contains('res')||late(days[st.day]))return;const id=g.dataset.id;
 if(st.sel.includes(id))st.sel=st.sel.filter(x=>x!==id);else{if(okSel()&&capEf([id])>=st.pes)st.sel=[];st.sel.push(id);trim()}
 renderMap();const n=document.querySelector(`.t[data-id="${id}"]`);n&&n.focus()};
$('#map').addEventListener('click',e=>pick(e.target.closest('.t')));
$('#map').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e.target.closest('.t'))}});
$('#go').onclick=()=>{$('#dados').scrollIntoView({behavior:'smooth'});setTimeout(()=>$('#nome').focus({preventScroll:true}),400)};
if(!EQUIPE)try{const p=JSON.parse(localStorage.getItem('vf-cliente')||'{}');if(p.nome)$('#nome').value=p.nome;if(p.fone)$('#fone').value=p.fone}catch(e){}

let enviando=false;
$('#form').addEventListener('submit',async e=>{
 e.preventDefault();if(enviando)return;
 const d=days[st.day],nome=$('#nome').value.trim(),fone=$('#fone').value.trim(),obs=$('#obs').value.trim(),tk=takenOf(d);
 const err=late(d)?ERROS.TARDE:!okSel()?`Escolha mesas que somem pelo menos ${st.pes} lugares.`:st.sel.some(id=>tk[id])?ERROS.MESA_OCUPADA:nome.replace(/[^A-Za-zÀ-ÿ]/g,'').length<2?'O nome é obrigatório: escreva seu nome pra gente saber de quem é a mesa.':fone.replace(/\D/g,'').length<10?'Coloque um WhatsApp com DDD.':!$('#ok').checked?'Marque o combinado do horário de chegada, por favor.':'';
 $('#err').textContent=err;if(err){renderMap();return}
 enviando=true;const btn=$('#form button[type=submit]');btn.disabled=true;btn.textContent='Reservando...';
 const mesas=[...st.sel];let code;
 try{
  if(DEMO){code='VF-'+(hash(nome+mesas.join()+Date.now())%9000+1000);let m=[];try{m=JSON.parse(localStorage.getItem('vf-demo')||'[]')}catch(x){}m.push({id:code,codigo:code,dia:keyOf(d),mesas,pessoas:st.pes,nome,fone,obs,chegou:false});try{localStorage.setItem('vf-demo',JSON.stringify(m))}catch(x){}}
  else{const {data,error}=await sb.rpc('reservar',{p_dia:keyOf(d),p_mesas:mesas.map(Number),p_pessoas:st.pes,p_nome:nome,p_fone:fone,p_obs:obs||null});if(error)throw error;code=data}
 }catch(x){$('#err').textContent=errMsg(x);enviando=false;btn.disabled=false;btn.textContent='Reservar mesa';await refresh();return}
 enviando=false;btn.disabled=false;btn.textContent='Reservar mesa';
 if(!EQUIPE)try{localStorage.setItem('vf-cliente',JSON.stringify({nome,fone}))}catch(x){}
 const areas=[...new Set(mesas.map(id=>zonaOf(id)))].join(' e ');
 const msg=`Olá, Véia Feia! Quero confirmar minha reserva:\n${fmtDay(d)}\n${st.pes} pessoas, mesa ${mesas.join(' e ')} (${areas})${cadeiraOf(mesas,st.pes)?' + 1 cadeira extra':''}\nNome: ${nome}\nCódigo: ${code}${obs?'\nRecado: '+obs:''}\nCombinado: chego até as 19h30 (tolerância até 19h45).`;
 $('#wa').href=`https://wa.me/${WHATSAPP_CASA}?text=${encodeURIComponent(msg)}`;
 $('#tcode').textContent=code;
 $('#tdl').innerHTML=[['Dia',fmtDay(d)],['Chegada','até 19h30'],['Pessoas',st.pes],['Mesa',`${mesas.join(' e ')}, ${areas}${cadeiraOf(mesas,st.pes)?' + 1 cadeira extra':''}`],['Nome',nome]].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
 $('#ticketbox').hidden=false;
 st.area=T.find(t=>t.id===mesas[0]).a;st.sel=[];$('#ok').checked=false;$('#obs').value='';
 if(EQUIPE){$('#nome').value='';$('#fone').value=''}
 await refresh();
 $('#ticketbox').scrollIntoView({behavior:'smooth',block:'center'});
});
$('#nova').onclick=()=>{$('#ticketbox').hidden=true;window.scrollTo({top:0,behavior:'smooth'})};

/* ---------- equipe ---------- */
let atual=null,novaMesa=null;
function abrir(id){
 if(!EQUIPE)return;const d=days[st.day],r=takenOf(d)[id];atual=r||null;novaMesa=r?null:id;
 $('#dtitle').textContent=r?`Mesa ${r.mesas.join(' e ')} · ${r.nome}`:`Mesa ${id} livre · nova reserva`;
 $('#dmesas').value=r?r.mesas.join(', '):id;$('#dpes').value=r?r.pessoas:capOf(id);
 $('#dnome').value=r?r.nome:'';$('#dfone').value=r?r.fone:'';$('#dobs').value=r?(r.obs||''):'';
 $('#dcheg').checked=!!(r&&r.chegou);$('#dchegbox').hidden=!r;$('#dcancel').hidden=!r;$('#dcancel').textContent='Cancelar reserva';$('#derr').textContent='';
 $('#dlg').showModal();
}
function resumo(){
 const d=days[st.day],l=[...list(d)];
 const ordem=['interna','vidro','externa'],tOf=r=>T.find(x=>x.id===r.mesas[0])||{};
 l.sort((a,b)=>ordem.indexOf(tOf(a).a)-ordem.indexOf(tOf(b).a)||(+a.mesas[0])-(+b.mesas[0]));
 const pes=l.reduce((s,r)=>s+(+r.pessoas||0),0),mesas=l.reduce((s,r)=>s+r.mesas.length,0);
 const linhas=l.map(r=>({mesa:r.mesas.join('+'),local:zonaOf(r.mesas[0]),nome:r.nome,pes:r.pessoas,cad:cadeiraOf(r.mesas,+r.pessoas),obs:r.obs||'',cheg:r.chegou}));
 const txt=[`RESUMO VÉIA FEIA · ${fmtDay(d)}`,`${l.length} reservas · ${pes} pessoas · ${mesas} mesas ocupadas · ${freeOf(d)} livres`,'',...linhas.map(x=>`Mesa ${x.mesa} · ${x.local} · ${x.nome} · ${x.pes}p${x.cad?' (+1 cadeira)':''}${x.cheg?' · chegou':''}${x.obs?' · '+x.obs:''}`)].join('\n');
 $('#rbody').innerHTML=`<h2 style="margin:0 0 4px">Resumo · ${esc(fmtDay(d))}</h2><p class="rtot"><b>${l.length}</b> reservas · <b>${pes}</b> pessoas · <b>${mesas}</b> mesas ocupadas · <b>${freeOf(d)}</b> livres</p>`+(l.length?`<table class="rt"><thead><tr><th>Mesa</th><th>Local</th><th>Nome</th><th>Pessoas</th></tr></thead><tbody>${linhas.map(x=>`<tr><td><b>${esc(x.mesa)}</b></td><td>${esc(x.local)}</td><td>${esc(x.nome)}${x.cheg?' ✓':''}${x.obs?`<small>${esc(x.obs)}</small>`:''}</td><td>${esc(x.pes)}${x.cad?'<small>+1 cadeira</small>':''}</td></tr>`).join('')}</tbody></table>`:'<p>Nenhuma reserva nesse dia.</p>');
 $('#rzap').href='https://wa.me/?text='+encodeURIComponent(txt);$('#rmsg').textContent='';
 $('#rcopy').onclick=async()=>{try{await navigator.clipboard.writeText(txt);$('#rmsg').textContent='Copiado!'}catch(x){$('#rmsg').textContent='Não deu pra copiar. Selecione o texto e copie.'}};
 $('#rdlg').showModal();
}
if(EQUIPE){
 $('#gerar').onclick=resumo;
 $('#rclose').onclick=()=>$('#rdlg').close();
 $('#rprint').onclick=()=>window.print();
 $('#dclose').onclick=()=>$('#dlg').close();
 $('#dcancel').onclick=async()=>{const b=$('#dcancel');if(b.textContent!=='Toque de novo pra confirmar'){b.textContent='Toque de novo pra confirmar';return}
  if(DEMO){cache[keyOf(days[st.day])]=list(days[st.day]).filter(z=>z!==atual)}
  else{const {error}=await sb.from('reservas').update({cancelada:true}).eq('id',atual.id);if(error){$('#derr').textContent='Não deu pra cancelar. Tente de novo.';return}}
  $('#dlg').close();if(DEMO)all();else refresh()};
 $('#dsave').onclick=async()=>{
  const d=days[st.day],tk=takenOf(d),ok=areasOf(d);
  const mesas=[...new Set($('#dmesas').value.split(/[^0-9]+/).filter(Boolean).map(x=>String(+x)))];
  const pes=parseInt($('#dpes').value,10),nome=$('#dnome').value.trim(),fone=$('#dfone').value.trim(),obs=$('#dobs').value.trim();
  const bad=mesas.find(m=>{const t=T.find(x=>x.id===m);return!t||!ok.includes(t.a)});
  const ocup=mesas.find(m=>tk[m]&&tk[m]!==atual);
  const err=!mesas.length?'Diga o número da mesa.':bad?`A mesa ${bad} não existe ou não abre nesse dia.`:ocup?`A mesa ${ocup} já está reservada pra outra pessoa.`:!(pes>=1)?'Diga quantas pessoas.':!nome?'Coloque o nome.':fone.replace(/\D/g,'').length<8?'Coloque o WhatsApp com DDD.':'';
  $('#derr').textContent=err;if(err)return;
  const btn=$('#dsave');btn.disabled=true;
  try{
   if(atual){
    const p={mesas:mesas.map(Number),pessoas:pes,nome,fone,obs:obs||null,chegou:$('#dcheg').checked};
    if(DEMO)Object.assign(atual,p,{mesas});else{const {error}=await sb.from('reservas').update(p).eq('id',atual.id);if(error)throw error}
   }else{
    if(DEMO){(cache[keyOf(d)]??=[]).push({id:'n'+Date.now(),codigo:'VF-'+(1000+hash(nome)%9000),mesas,pessoas:pes,nome,fone,obs,chegou:false})}
    else{const {error}=await sb.rpc('reservar',{p_dia:keyOf(d),p_mesas:mesas.map(Number),p_pessoas:pes,p_nome:nome,p_fone:fone,p_obs:obs||null});if(error)throw error}
   }
   $('#dlg').close();
  }catch(x){$('#derr').textContent=errMsg(x)}
  btn.disabled=false;if(DEMO)all();else refresh();
 };
}
function telaEquipe(){
 if(!EQUIPE)return;
 $('#loginbox').hidden=logado;
 ['#main','#painel','#staffbar'].forEach(s=>$(s).hidden=!logado);
}
if(EQUIPE){
 $('#lform').addEventListener('submit',async e=>{e.preventDefault();$('#lerr').textContent='';
  if(DEMO){logado=true;telaEquipe();refresh();return}
  const {error}=await sb.auth.signInWithPassword({email:$('#luser').value.trim(),password:$('#lpass').value});
  if(error){$('#lerr').textContent='E-mail ou senha errados.';return}
  const {data:ok}=await sb.rpc('eh_equipe');
  if(!ok){await sb.auth.signOut();$('#lerr').textContent='Esse e-mail não está na lista da equipe.';return}
  logado=true;$('#lpass').value='';telaEquipe();refresh()});
 $('#sair').onclick=async()=>{if(sb)await sb.auth.signOut();logado=false;cache={};telaEquipe()};
 $('#lista').addEventListener('click',async e=>{const ed=e.target.closest('[data-ed]');if(ed){abrir(ed.dataset.ed);return}const a=e.target.closest('[data-ok]'),x=e.target.closest('[data-x]');if(!a&&!x)return;
  const id=(a||x).dataset[a?'ok':'x'],r=list(days[st.day]).find(r=>String(r.id)===id);if(!r)return;
  if(DEMO){if(a)r.chegou=!r.chegou;else cache[keyOf(days[st.day])]=list(days[st.day]).filter(z=>z!==r);all();return}
  const {error}=await sb.from('reservas').update(a?{chegou:!r.chegou}:{cancelada:true}).eq('id',r.id);
  if(error)$('#upd').textContent='Não deu pra salvar. Tente de novo.';await refresh()});
}

let eraTarde=null;
function avisoTopo(){const box=document.getElementById('aviso17');if(!box||EQUIPE)return;const t=passou17();box.hidden=!t;if(t!==eraTarde){if(eraTarde!==null)all();eraTarde=t}}
bulbs();all();
(async()=>{
 if(EQUIPE&&sb){const {data}=await sb.auth.getSession();if(data.session){const {data:ok}=await sb.rpc('eh_equipe');logado=!!ok}}
 telaEquipe();refresh();avisoTopo();setInterval(avisoTopo,30000);
 setInterval(()=>{if(!document.hidden&&(!EQUIPE||logado))refresh()},20000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!EQUIPE||logado))refresh()});
})();
}
