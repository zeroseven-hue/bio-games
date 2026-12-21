const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('./classroom-model.js');
const players=()=>Array.from({length:4},(_,id)=>({id,name:`第${id+1}組`,color:'#24573f',pos:0,totalAnswers:0,correctAnswers:0}));
const state=(overrides={})=>({id:'lesson',startedAt:'start',now:'now',players:players(),ledger:[],log:[],phase:'idle',activeId:0,origin:null,ended:false,mode:'projector',unitFile:'sample.json',unitTitle:'快問快答',...overrides});
test('waiting never consumes the question allowance, even after forty ticks',()=>{
 let quiz={phase:'waiting',remaining:30};for(let i=0;i<40;i++)quiz=M.quizTick(quiz,false,'hold');
 assert.deepEqual(quiz,{phase:'waiting',remaining:30});
});
test('ready countdown can hold for the teacher or use the original timeout rule',()=>{
 assert.deepEqual(M.quizTick({phase:'answering',remaining:1},false,'hold'),{phase:'expired',remaining:0});
 assert.deepEqual(M.quizTick({phase:'answering',remaining:1},false,'mark'),{phase:'timeout',remaining:0});
 assert.deepEqual(M.quizTick({phase:'answering',remaining:3},true,'mark'),{phase:'answering',remaining:3});
 assert.deepEqual(M.quizTick({phase:'expired',remaining:0},false,'hold'),{phase:'expired',remaining:0});
});
test('lesson waits for first roll, the student, frozen screen and open tools',()=>{
 const live={started:true,frozen:false,ended:false,toolsOpen:false,phase:'answering'};
 assert.equal(M.lessonCanTick(live),true);
 for(const change of [{started:false},{frozen:true},{ended:true},{toolsOpen:true},{phase:'waiting'},{phase:'expired'}])assert.equal(M.lessonCanTick({...live,...change}),false);
});
test('every unfinished team has an explicit zero score, even with no answers',()=>{
 const report=M.report(state({ended:true}));assert.equal(report.rows.length,4);
 assert.ok(report.rows.every(row=>row.score===0&&row.status==='未完成'&&row.totalAnswers===0&&row.accuracy===null));
});
test('an unanswered landing cannot inflate the recorded progress',()=>{
 const p=players();p[0].pos=18;
 const r=M.report(state({players:p,phase:'waiting',origin:{teamId:0,pos:13}}));
 assert.equal(r.rows.find(row=>row.id===0).score,13);assert.equal(r.pending.phase,'waiting');
});
test('wrong answer awaiting animation keeps its original score and its answer record',()=>{
 const p=players();p[0].pos=10;p[0].totalAnswers=1;
 const r=M.report(state({players:p,phase:'answered',result:false,origin:{teamId:0,pos:4},ledger:[{teamId:0,status:'wrong'}]}));
 assert.equal(r.rows.find(row=>row.id===0).score,4);assert.equal(r.rows.find(row=>row.id===0).wrongAnswers,1);
});
test('running progress is provisional but a reached exit remains a completed score',()=>{
 const p=players();p[0].pos=10;
 assert.equal(M.report(state({players:p,moving:true,origin:{teamId:0,pos:4}})).rows.find(row=>row.id===0).score,4);
 p[0].pos=36;const row=M.report(state({players:p,moving:true,ended:true,origin:{teamId:0,pos:34}})).rows[0];
 assert.equal(row.score,36);assert.equal(row.status,'已逃生');
});
test('unanswered records do not become wrong answers or timeout counts',()=>{
 const p=players();p[0].totalAnswers=2;p[0].correctAnswers=1;p[0].pos=7;
 const r=M.report(state({players:p,ended:true,ledger:[{teamId:0,status:'correct'},{teamId:0,status:'timeout'},{teamId:0,status:'unanswered'}]}));
 const first=r.rows.find(row=>row.id===0);assert.equal(first.score,7);assert.equal(first.timeouts,1);assert.equal(first.wrongAnswers,1);assert.equal(first.accuracy,50);
 assert.equal(r.rows.length,4);
});
test('CSV contains all teams and protects spreadsheet formula characters in custom names',()=>{
 const p=players();p[0].name='=1+1';const csv=M.csv(M.report(state({players:p,ended:true})));
 assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes("'=1+1"));assert.equal(csv.split('\r\n').length,5);assert.ok(csv.includes('未完成'));
});
test('dispatch settings reject malformed shape and clamp unsupported ranges',()=>{
 assert.equal(M.settings(null).questionSeconds,30);
 const cfg=M.settings({lessonMinutes:500,questionSeconds:-10,teamCount:99,mode:'bad',names:'bad'});
 assert.equal(cfg.lessonMinutes,120);assert.equal(cfg.questionSeconds,0);assert.equal(cfg.teamCount,12);assert.equal(cfg.mode,'group-tablet');assert.deepEqual(cfg.names,{});
});
