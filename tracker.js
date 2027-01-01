const db=new Dexie('vedu_fitness');
db.version(1).stores({workoutSessions:'id,date',exerciseLogs:'id,sessionId,exerciseName',recoveryLogs:'date',weeklyReports:'id,weekStart',settings:'id'});
navigator.storage?.persist?.();
addEventListener('unhandledrejection',e=>alert('Not saved: '+(e.reason?.message||e.reason)));
const F={w:[['reps','Reps'],['kg','Weight kg']],t:[['sec','Seconds']],m:[['m','Metres'],['kg','Weight kg']],c:[['min','Minutes'],['km','km']]};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
let DATE=today();
const q=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d};
const dateBox=()=>{const d=el('<div class="card">Log date<input type="date" value="'+DATE+'"></div>').firstChild;d.querySelector('input').onchange=e=>{DATE=e.target.value||today();draw()};return d};
const kindOf=e=>e[5]=='w'?'c':/× \d+–\d+ s\b/.test(e[2])?'t':/× \d+ m\b/.test(e[2])?'m':'w';

async function logger(box,s,name,kind,extra={}){
 const rows=(await db.exerciseLogs.where('exerciseName').equals(name).toArray()).filter(r=>r.sessionId==s.id);
 const filled=rows.filter(r=>F[kind].some(f=>r[f[0]]!=null)),last=filled[filled.length-1]||{};
 const fields=(kind=='c'?[]:[['sets','Sets']]).concat(F[kind]);
 box.innerHTML='<div class="set">'+fields.map(([k,l])=>'<label>'+l+'<input type="number" inputmode="decimal" min="0" step="any" data-f="'+k+'" value="'+q(k=='sets'?filled.length||'':last[k])+'"></label>').join('')+'<button class="save">Save</button></div>';
 const btn=box.querySelector('.save'),inputs=[...box.querySelectorAll('input')];
 inputs.forEach(i=>i.oninput=()=>btn.textContent='Save');
 btn.onclick=async()=>{const v={};inputs.forEach(i=>{if(i.value!=='')v[i.dataset.f]=+i.value});
  if(!Object.keys(v).length){if(rows.length&&confirm('Remove this entry?')){await db.exerciseLogs.bulkDelete(rows.map(r=>r.id));draw()}return}
  const{sets,...nums}=v,n=kind=='c'?1:sets,main=F[kind][0];
  if(!Number.isInteger(n)||n<1||n>20)return alert('Enter sets from 1 to 20.');
  if(!(nums[main[0]]>0)||Object.values(nums).some(x=>x<0))return alert('Enter '+main[1].toLowerCase()+'.');
  await db.transaction('rw',db.exerciseLogs,db.workoutSessions,async()=>{await db.exerciseLogs.bulkDelete(rows.map(r=>r.id));for(let j=0;j<n;j++)await addSet(s,name,kind,{...extra,...nums,done:true})});
  await logger(box,s,name,kind,extra);box.querySelector('.save').textContent='Saved ✓'};
}
async function addSet(s,name,kind,extra){
 if(!await db.workoutSessions.get(s.id))await db.workoutSessions.put({...s,completionStatus:'in_progress',createdAt:new Date().toISOString()});
 await db.exerciseLogs.add({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),sessionId:s.id,date:s.date,exerciseName:name,exerciseType:s.sessionType,kind,done:false,...extra});
}

const planDraw=draw;
tabs.push('Other workout','Recovery','Backup');
draw=function(){
 const v=document.getElementById('view');
 if(cur=='Other workout'){nav();return extraPage(v)}
 if(cur=='Recovery'){nav();return recoveryPage(v)}
 if(cur=='Backup'){nav();return backupPage(v)}
 planDraw();if(!D[cur])return;
 const s={id:DATE+'|'+cur+'|'+(WK?'B':'A'),date:DATE,day:cur,weekType:WK?'B':'A',sessionType:'planned'};
 let i=0;v.querySelectorAll('[data-k^="g:"]').forEach(inp=>{const e=D[cur][2+WK][i++];if(!inp.value)inp.hidden=true;const b=el('');inp.parentNode.appendChild(b);logger(b,s,e[0],kindOf(e))});
 v.insertBefore(dateBox(),v.children[2]);
 const other=el('<div></div>').firstChild;v.appendChild(other);otherBlock(other);
 const done=el('<button class="add">Finish workout</button>').firstChild;v.appendChild(done);
 done.onclick=async()=>{const x=await db.workoutSessions.get(s.id);if(!x)return alert('Log at least one set first.');await db.workoutSessions.update(s.id,{completionStatus:'completed'});done.textContent='Workout finished'};
};

function extraPage(v){v.innerHTML='';v.appendChild(dateBox());const box=el('<div></div>').firstChild;v.appendChild(box);otherBlock(box)}
async function otherBlock(box){
 const s={id:DATE+'|extra',date:DATE,day:'',weekType:'',sessionType:'extra'};
 const inp=(k,ph,kinds,type='number')=>'<input data-x="'+k+'" data-for="'+kinds+'" placeholder="'+ph+'" aria-label="'+ph+'" type="'+type+'"'+(type=='number'?' min="0" step="any" inputmode="decimal"':'')+'>';
 box.innerHTML='<h2>Other workouts</h2><div class="card xform"><p class="mu">Did something outside the plan? Add it here. Saved under '+DATE+'.</p>'+inp('name','Workout name','wtc','text')+'<select aria-label="Type"><option value="w">Weights</option><option value="c">Cardio, dance, walk</option><option value="t">Stretch or hold</option></select><div class="row">'+inp('sets','Sets','wt')+inp('reps','Reps','w')+inp('kg','Weight (kg)','w')+inp('sec','Seconds','t')+inp('min','Minutes','c')+inp('km','km (optional)','c')+'</div>'+inp('note','Notes (optional)','wtc','text')+inp('url','Video link (optional)','wtc','url')+'<button class="add">Save</button></div><div></div>';
 const f=box.querySelector('.xform'),sel=f.querySelector('select');
 const show=()=>f.querySelectorAll('[data-x]').forEach(i=>i.hidden=!i.dataset.for.includes(sel.value));sel.onchange=show;show();
 f.querySelector('button').onclick=async()=>{const val={};f.querySelectorAll('[data-x]').forEach(i=>{if(!i.hidden&&i.value.trim()!=='')val[i.dataset.x]=i.type=='number'?+i.value:i.value.trim()});
  const{name,sets,note,url,...nums}=val,k=sel.value,n=k=='c'?1:sets;
  if(!name)return alert('Enter the workout name.');
  if(!Number.isInteger(n)||n<1||n>20)return alert('Enter sets from 1 to 20.');
  if(Object.values(nums).some(x=>x<0)||(k=='w'&&!nums.reps)||(k=='c'&&!nums.min)||(k=='t'&&!nums.sec))return alert('Enter '+(k=='w'?'reps':k=='c'?'minutes':'seconds')+'.');
  for(let j=0;j<n;j++)await addSet(s,name,k,{...nums,note,url,done:true});draw()};
 const rows=await db.exerciseLogs.where('sessionId').equals(s.id).sortBy('id');
 for(const r of new Map(rows.map(r=>[r.exerciseName,r])).values()){
  const c=el('<div class="card"><h3>'+q(r.exerciseName)+'</h3><div class="mu">'+q(r.note)+'</div>'+(/^https?:/.test(r.url)?'<a target="_blank" rel="noopener" href="'+q(r.url)+'">Video</a>':'')+'<div></div></div>').firstChild;box.lastChild.appendChild(c);
  logger(c.lastChild,s,r.exerciseName,r.kind,{note:r.note,url:r.url})}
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
