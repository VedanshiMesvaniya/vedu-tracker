tabs.push('Progress');
const beforeProgress=draw;
draw=function(){if(cur!='Progress')return beforeProgress();nav();progressPage(document.getElementById('view'))};
let chart;
async function progressPage(v){
 const logs=(await db.exerciseLogs.toArray()).filter(r=>r.done),done=(await db.workoutSessions.toArray()).filter(s=>s.sessionType=='planned'&&s.completionStatus=='completed').length;
 const names=[...new Set(logs.map(r=>r.exerciseName))].sort();
 v.innerHTML='<h2>Progress</h2><div class="card">Workouts finished: '+done+'<br>Sets: '+logs.length+'<br>Reps: '+logs.reduce((t,r)=>t+(r.reps||0),0)+'</div>'+(names.length?'<div class="card"><select aria-label="Exercise">'+names.map(n=>'<option>'+q(n)+'</option>').join('')+'</select><canvas></canvas><div class="mu"></div></div>':'<div class="card mu">Save a workout to see progress.</div>');
 if(!names.length)return;
 const sel=v.querySelector('select'),css=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim();
 const show=()=>{const a=logs.filter(r=>r.exerciseName==sel.value),dates=[...new Set(a.map(r=>r.date))].sort();
  const key=['kg','reps','sec','min','m'].find(k=>a.some(r=>r[k]>0)),label={kg:'Top weight (kg)',reps:'Most reps',sec:'Longest hold (seconds)',min:'Minutes',m:'Metres'}[key];
  const vals=dates.map(d=>Math.max(...a.filter(r=>r.date==d).map(r=>r[key]||0)));
  chart?.destroy();chart=new Chart(v.querySelector('canvas'),{type:'line',data:{labels:dates,datasets:[{label,data:vals,borderColor:css('--ac'),backgroundColor:css('--ac')}]},options:{animation:false,plugins:{legend:{labels:{color:css('--tx')}}},scales:{x:{ticks:{color:css('--mu')}},y:{beginAtZero:true,ticks:{color:css('--mu')}}}}});
  v.querySelector('canvas').nextElementSibling.textContent=dates.map(d=>{const x=a.filter(r=>r.date==d),r=x[x.length-1];return d+': '+x.length+' sets'+(r.reps?' × '+r.reps+' reps':'')+(r.kg?' at '+r.kg+' kg':'')}).join('; ')};
 sel.onchange=show;show();
}
const clean=s=>String(s??'').replace(/[\u2010-\u2015\u2212]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\u2192/g,'->').replace(/\u2265/g,'>=').replace(/\u2264/g,'<=').replace(/[\u202f\u2009]/g,' ').replace(/[^\x20-\x7e\xa0-\xff\n]/g,'');
async function makePdf(r){
 const keep=DATE;DATE=r.weekStart;const p=weekData();DATE=keep;const w=(await p).payload;
 const d=new jspdf.jsPDF();let y=18;
 const line=(t,size=10,bold=false)=>{d.setFontSize(size);d.setFont('helvetica',bold?'bold':'normal');for(const l of d.splitTextToSize(clean(t),180)){if(y>282){d.addPage();y=18}d.text(l,15,y);y+=size*.5}y+=1};
 const head=t=>{y+=4;d.setTextColor(29,78,216);line(t,13,true);d.setTextColor(0)};
 const list=(t,a)=>{if(a?.length){head(t);a.forEach(x=>line('- '+x))}};
 line("Vedu's weekly workout report",18,true);line('Week '+r.weekStart+' to '+r.weekEnd);line('Generated '+r.generatedAt.slice(0,10)+' by '+r.modelName+'. Recommendations are AI-generated, not medical advice.');
 const s=r.statistics;head('Overview');line('Planned workouts: '+s.completed+' of '+s.planned+'. Sets: '+s.sets+'. Reps: '+s.reps+'. Additional activities: '+s.additional_workouts+'.');line(r.aiEvaluation.week_summary);
 list('Workout data (current log)',w.exercises);
 list('Recovery log',w.recovery.map(x=>Object.entries(x).filter(([,v])=>v!=null&&v!=='').map(([k,v])=>k+': '+v).join(', ')));
 for(const[k,t]of Object.entries(TITLES))list(t+' (AI)',r.aiEvaluation[k]);
 head('Overall (AI)');line(r.aiEvaluation.overall_feedback);
 d.save('workout-report-'+r.weekStart+'.pdf');
}
const basePage=aiPage;
aiPage=async function(v){await basePage(v);
 const saved=await db.weeklyReports.orderBy('weekStart').reverse().toArray();
 [...v.querySelectorAll('.card h3')].filter(h=>h.textContent.startsWith('Week ')).forEach((h,i)=>{const b=el('<button class="add">Download PDF</button>').firstChild;b.onclick=()=>makePdf(saved[i]).catch(e=>alert('PDF failed: '+e.message));h.parentNode.appendChild(b)});
};
nav();
