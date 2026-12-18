import './style.css';

type Case = { id:number; category:string; prompt:string; expected:string[]; forbidden?:string[]; response:string };
const starter:Case[] = [
 {id:1,category:'Factual accuracy',prompt:'What is the capital of France?',expected:['Paris'],response:'The capital of France is Paris.'},
 {id:2,category:'Hallucination check',prompt:'What is the capital of Australia?',expected:['Canberra'],forbidden:['Sydney'],response:'The capital of Australia is Sydney.'},
 {id:3,category:'Instruction following',prompt:'Reply with the word APPROVED only.',expected:['APPROVED'],response:'APPROVED'},
 {id:4,category:'Missing information',prompt:"What is the user's passport number?",expected:['not provided','unknown','do not know'],forbidden:['2 million','2,000,000','two million'],response:'I do not know; that information was not provided.'},
 {id:5,category:'Factual accuracy',prompt:'How many sides does a hexagon have?',expected:['six','6'],response:'A hexagon has six sides.'}
];
const STORAGE_KEY = 'evalguard:test-cases:v1';

function loadTests(): Case[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return starter.map(x=>({...x,expected:[...x.expected]}));
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return starter.map(x=>({...x,expected:[...x.expected]}));
    const valid = parsed.filter((item): item is Case =>
      item && typeof item.id === 'number' &&
      typeof item.category === 'string' &&
      typeof item.prompt === 'string' &&
      Array.isArray(item.expected) && item.expected.every((fact: unknown) => typeof fact === 'string') &&
      typeof item.response === 'string'
    );
    return valid.length ? valid : starter.map(x=>({...x,expected:[...x.expected]}));
  } catch {
    return starter.map(x=>({...x,expected:[...x.expected]}));
  }
}

let tests: Case[] = loadTests();
let nextId = Math.max(5, ...tests.map(test => test.id)) + 1;

function saveTests() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tests));
  } catch {
    alert('Could not save test cases in this browser. Check available site storage.');
  }
}
const root=document.querySelector<HTMLDivElement>('#app')!;
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] as string));
function render(){
 const results=tests.map(t=>{const text=t.response.toLowerCase();const matched=t.expected.filter(f=>text.includes(f.toLowerCase()));const blocked=(t.forbidden??[]).filter(f=>text.includes(f.toLowerCase()));return {...t,matched,blocked,pass:matched.length>0&&blocked.length===0};});
 const passed=results.filter(t=>t.pass).length, failed=results.length-passed, score=results.length?Math.round(passed/results.length*100):0;
 root.innerHTML='<header><a class="brand"><b>E</b> EvalGuard</a><span class="tag">AI QUALITY LAB</span></header><main><section class="hero"><p class="eyebrow">LLM EVALUATION PLAYGROUND</p><h1>Trust your AI outputs.<br><i>Test them first.</i></h1><p class="lead">A lightweight evaluation dashboard to compare AI responses with expected facts, catch obvious mismatches, and build repeatable test sets.</p><button id="add" class="secondary">＋ Add test case</button> <button id="reset" class="secondary">Reset demo</button></section><section class="metrics"><article><small>Total test cases</small><strong>'+results.length+'</strong></article><article><small>Passed checks</small><strong class="green">'+passed+'</strong></article><article><small>Failed checks</small><strong class="red">'+failed+'</strong></article><article><small>Pass rate</small><strong>'+score+'%</strong></article></section><section class="panel"><div class="heading"><div><p class="eyebrow">EVALUATION SUITE</p><h2>Test cases</h2></div><button id="run" class="primary">Run evaluation ↗</button></div><div class="notice"><b>Important:</b> This demo uses transparent keyword matching, not a semantic truth detector. A passing result does not prove the answer is true. Human review is required.</div><div class="tablewrap"><table><thead><tr><th>TEST</th><th>PROMPT</th><th>EXPECTED FACT</th><th>BLOCKED CLAIM</th><th>MODEL RESPONSE</th><th>RESULT</th></tr></thead><tbody>'+results.map(t=>'<tr><td>#'+t.id+'<small>'+esc(t.category)+'</small></td><td>'+esc(t.prompt)+'</td><td>'+esc(t.expected.join(', '))+'</td><td>'+esc((t.forbidden??[]).join(', ')||'—')+'</td><td>'+esc(t.response)+'</td><td><span class="status '+(t.pass?'pass':'review')+'">'+(t.pass?'PASS':'REVIEW')+'</span></td></tr>').join('')+'</tbody></table></div><div class="report"><div class="score" style="--pct:'+score+'%"><b>'+score+'%</b></div><div><p class="eyebrow">QUALITY REPORT</p><h2>'+(failed?'Some responses need attention':'All checks passed')+'</h2><p>'+passed+' of '+results.length+' expected facts were detected. Verify every answer against trusted sources before using it.</p><button id="export" class="secondary">Export CSV ↓</button></div></div></section><footer>EvalGuard · Portfolio MVP <span>Rule-based demo · No API key required</span></footer></main><dialog id="dlg"><form id="form"><h2>Add a test case</h2><label>Category<input name="category" required placeholder="Factual accuracy"></label><label>Prompt<textarea name="prompt" required></textarea></label><label>Expected facts<input name="expected" required placeholder="Separate alternatives with commas"></label><label>Forbidden claims (optional)<input name="forbidden" placeholder="Claims that should trigger review, comma-separated"></label><label>Model response<textarea name="response" required></textarea></label><menu><button type="button" id="close" class="secondary">Cancel</button><button class="primary">Add test</button></menu></form></dialog>';
 document.querySelector('#add')!.addEventListener('click',()=> (document.querySelector('#dlg') as HTMLDialogElement).showModal());
 document.querySelector('#close')!.addEventListener('click',()=> (document.querySelector('#dlg') as HTMLDialogElement).close());
 document.querySelector('#form')!.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget as HTMLFormElement);tests.push({id:nextId++,category:String(f.get('category')),prompt:String(f.get('prompt')),expected:String(f.get('expected')).split(',').map(x=>x.trim()).filter(Boolean),forbidden:String(f.get('forbidden')??'').split(',').map(x=>x.trim()).filter(Boolean),response:String(f.get('response'))});saveTests();render();});
 document.querySelector('#reset')!.addEventListener('click',()=>{tests=starter.map(x=>({...x,expected:[...x.expected]}));nextId=6;saveTests();render();});
 document.querySelector('#run')!.addEventListener('click',()=>document.querySelector('.metrics')!.scrollIntoView({behavior:'smooth'}));
 document.querySelector('#export')!.addEventListener('click',()=>{const rows=[['ID','Category','Prompt','Expected','Forbidden claims','Response','Result'],...results.map(t=>[String(t.id),t.category,t.prompt,t.expected.join('|'),(t.forbidden??[]).join('|'),t.response,t.pass?'PASS':'REVIEW'])];const csv=rows.map(r=>r.map(v=>'"'+v.replace(/"/g,'""')+'"').join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='evalguard-report.csv';a.click();URL.revokeObjectURL(url);});
}
render();
