const db=new Dexie('vedu_fitness');
db.version(1).stores({workoutSessions:'id,date',exerciseLogs:'id,sessionId,exerciseName',recoveryLogs:'date',weeklyReports:'id,weekStart',settings:'id'});
navigator.storage?.persist?.();
addEventListener('unhandledrejection',e=>alert('Not saved: '+(e.reason?.message||e.reason)));
const F={w:[['kg','kg'],['reps','Reps'],['rir','RIR']],t:[['sec','Seconds'],['rir','RIR']],m:[['kg','kg'],['m','Metres']],c:[['min','Minutes'],['km','km']]};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
let DATE=today();
const q=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d};
const dateBox=()=>{const d=el('<div class="card">Log date<input type="date" value="'+DATE+'"></div>').firstChild;d.querySelector('input').onchange=e=>{DATE=e.target.value||today();draw()};return d};
const kindOf=e=>e[5]=='w'?'c':/× \d+–\d+ s\b/.test(e[2])?'t':/× \d+ m\b/.test(e[2])?'m':'w';

async function logger(box,s,name,kind,extra={}){
 const all=await db.exerciseLogs.where('exerciseName').equals(name).sortBy('id');
 const rows=all.filter(r=>r.sessionId==s.id);
 const old=all.filter(r=>r.date<s.date&&r.done), ld=old.map(r=>r.date).sort().pop();
 const show=r=>F[r.kind].filter(f=>r[f[0]]!=null).map(f=>f[1]+' '+r[f[0]]).join(', ');
 box.innerHTML=(ld?'<div class="mu">Last time ('+ld+'): '+q(old.filter(r=>r.date==ld).map(show).join(' | '))+'</div>':'')+
 rows.map((r,i)=>'<div class="set" data-id="'+r.id+'"><b>'+(i+1)+'</b>'+F[r.kind].map(f=>'<label>'+f[1]+'<input type="number" inputmode="decimal" min="0" step="any" data-f="'+f[0]+'" value="'+q(r[f[0]])+'"></label>').join('')+'<label>Done<input type="checkbox" '+(r.done?'checked':'')+'></label><button aria-label="Delete set">✕</button></div>').join('')+'<button class="add">Add set</button>';
 box.querySelectorAll('.set').forEach(n=>{const id=n.dataset.id;
  n.querySelectorAll('[data-f]').forEach(i=>i.onchange=()=>{const v=i.value===''?null:+i.value;if(v<0){i.value='';return}db.exerciseLogs.update(id,{[i.dataset.f]:v})});
  n.querySelector('[type=checkbox]').onchange=e=>db.exerciseLogs.update(id,{done:e.target.checked});
  n.querySelector('button').onclick=async()=>{if(confirm('Delete this set?')){await db.exerciseLogs.delete(id);cur=='Extra'?draw():logger(box,s,name,kind,extra)}}});
 box.querySelector('.add').onclick=async()=>{await addSet(s,name,kind,extra);logger(box,s,name,kind,extra)};
}
async function addSet(s,name,kind,extra){
 if(!await db.workoutSessions.get(s.id))await db.workoutSessions.put({...s,completionStatus:'in_progress',createdAt:new Date().toISOString()});
 await db.exerciseLogs.add({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),sessionId:s.id,date:s.date,exerciseName:name,exerciseType:s.sessionType,kind,done:false,...extra});
}

const planDraw=draw;
tabs.push('Extra','Recovery','Backup');
draw=function(){
 const v=document.getElementById('view');
 if(cur=='Extra'){nav();return extraPage(v)}
 if(cur=='Recovery'){nav();return recoveryPage(v)}
 if(cur=='Backup'){nav();return backupPage(v)}
 planDraw();if(!D[cur])return;
 const s={id:DATE+'|'+cur+'|'+(WK?'B':'A'),date:DATE,day:cur,weekType:WK?'B':'A',sessionType:'planned'};
 let i=0;v.querySelectorAll('[data-k^="g:"]').forEach(inp=>{const e=D[cur][2+WK][i++];if(!inp.value)inp.hidden=true;const b=el('');inp.parentNode.appendChild(b);logger(b,s,e[0],kindOf(e))});
 v.insertBefore(dateBox(),v.children[2]);
 const done=el('<button class="add">Finish workout</button>').firstChild;v.appendChild(done);
 done.onclick=async()=>{const x=await db.workoutSessions.get(s.id);if(!x)return alert('Log at least one set first.');await db.workoutSessions.update(s.id,{completionStatus:'completed'});done.textContent='Workout finished'};
};

async function extraPage(v){
 const s={id:DATE+'|extra',date:DATE,day:'',weekType:'',sessionType:'extra'};
 v.innerHTML='<h2>Additional workouts</h2>';v.appendChild(dateBox());
 const f=el('<div class="card"><input id="xn" placeholder="Exercise or activity name"><input id="xc" placeholder="Muscle group or category"><select id="xk"><option value="w">Weights / reps</option><option value="c">Walking, dancing, cycling, cardio</option><option value="t">Stretching / timed hold</option></select><input id="xo" placeholder="Notes (optional)"><input id="xu" type="url" placeholder="Video link (optional)"><button class="add">Add workout</button></div>').firstChild;v.appendChild(f);
 const g=id=>f.querySelector('#'+id).value.trim();
 f.querySelector('button').onclick=async()=>{const n=g('xn');if(!n)return alert('Enter a name.');const rows=await db.exerciseLogs.where('sessionId').equals(s.id).toArray();if(rows.some(r=>r.exerciseName==n))return alert('Already added for this date. Use Add set.');await addSet(s,n,g('xk'),{category:g('xc'),note:g('xo'),url:g('xu')});draw()};
 const rows=await db.exerciseLogs.where('sessionId').equals(s.id).sortBy('id');
 for(const r of new Map(rows.map(r=>[r.exerciseName,r])).values()){
  const c=el('<div class="card"><h3>'+q(r.exerciseName)+'</h3><div class="mu">Unplanned. '+q(r.category)+' '+q(r.note)+'</div>'+(/^https?:/.test(r.url)?'<a target="_blank" rel="noopener" href="'+q(r.url)+'">Video</a>':'')+'<div></div></div>').firstChild;v.appendChild(c);
  logger(c.lastChild,s,r.exerciseName,r.kind,{category:r.category,note:r.note,url:r.url})}
}

const REC=[['sleepHours','Sleep (hours)',0,24],['energy','Energy before (1–5)',1,5],['readiness','Readiness (1–5)',1,5],['difficulty','Workout difficulty (1–10)',1,10],['soreness','Muscle soreness (0–10)',0,10],['jointPain','Joint pain (0–10)',0,10],['fatigue','Fatigue (1–10)',1,10],['muscleDetails','Sore muscles, e.g. Glutes 6, Chest 2'],['mood','Mood / mental state'],['notes','Notes']];
async function recoveryPage(v){
 const r=await db.recoveryLogs.get(DATE)||{date:DATE};
 v.innerHTML='<h2>Recovery</h2><div class="card mu">Don’t train through sharp or worsening pain. Stop and get it checked.</div>';v.appendChild(dateBox());
 const c=el('<div class="card">'+REC.map(([k,l,a,b])=>'<label>'+l+'<input data-r="'+k+'" '+(b?'type="number" inputmode="decimal" min="'+a+'" max="'+b+'" step="any"':'')+' value="'+q(r[k])+'"></label>').join('')+'</div>').firstChild;v.appendChild(c);
 c.querySelectorAll('input').forEach(i=>i.onchange=()=>{if(!i.checkValidity()){i.reportValidity();return}r[i.dataset.r]=i.value===''?null:i.type=='number'?+i.value:i.value;db.recoveryLogs.put(r)});
}

const T=['workoutSessions','exerciseLogs','recoveryLogs','weeklyReports','settings'];
const oldKeys=()=>Object.keys(localStorage).filter(k=>/^(g:|n:)|^(lv|ss|wk)$/.test(k));
async function exportData(){const data={};for(const t of T)data[t]=await db[t].toArray();return{app:'vedu_fitness',v:1,data,old:Object.fromEntries(oldKeys().map(k=>[k,localStorage[k]]))}}
async function importData(j){
 if(j?.app!='vedu_fitness'||j.v!=1||!T.every(t=>Array.isArray(j.data?.[t])))throw Error('Not a valid Vedu backup file');
 await db.transaction('rw',T.map(t=>db[t]),async()=>{for(const t of T)await db[t].bulkPut(j.data[t])});
 for(const[k,x]of Object.entries(j.old||{}))if(/^(g:|n:)|^(lv|ss|wk)$/.test(k)&&!localStorage[k])localStorage[k]=x;
}
function backupPage(v){
 v.innerHTML='<h2>Backup</h2><div class="card"><p class="mu">Your log lives only in this browser. Export after each week. Clearing browser data or changing phones loses it without a backup.</p><button class="add">Export backup</button><p>Restore from a file<input type="file" accept=".json,application/json"></p></div>';
 v.querySelector('button').onclick=async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await exportData())],{type:'application/json'}));a.download='vedu-backup-'+today()+'.json';a.click()};
 v.querySelector('[type=file]').onchange=async e=>{try{await importData(JSON.parse(await e.target.files[0].text()));alert('Backup restored.')}catch(x){alert('Restore failed: '+x.message)}};
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
draw();
