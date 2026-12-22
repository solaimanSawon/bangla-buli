const express=require('express');const path=require('path');const dialectWords=require('./data/words.json').map(w=>({...w,type:'dialect'}));
let indigenousWords=[];try{indigenousWords=require('./data/indigenous.json').map(w=>({...w,type:'indigenous',region:w.language}));}catch(e){}
const words=[...dialectWords,...indigenousWords];words.forEach((w,i)=>w.id=i+1);
const app=express();app.use(express.json({limit:'200kb'}));app.use(express.static(path.join(__dirname,'public')));
const norm=s=>String(s||'').toLowerCase().trim();
function search(q){q=norm(q);if(!q)return words;return words.filter(w=>[w.word,w.meaning,w.roman,w.region,w.category].some(x=>norm(x).includes(q)));}
// PostgreSQL when DATABASE_URL is set (Neon on Vercel), otherwise in-memory
let pool=null;const mem={corrections:[],comments:[]};let memId=1;
if(process.env.DATABASE_URL){try{const {Pool}=require('pg');pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}});}catch(e){pool=null;}}
let dbReady=null;
function ensureDb(){if(!pool)return Promise.resolve(false);
 if(!dbReady)dbReady=(async()=>{await pool.query(`CREATE TABLE IF NOT EXISTS corrections(id SERIAL PRIMARY KEY,word_id INT,word TEXT,name TEXT,suggested_meaning TEXT,suggested_example TEXT,note TEXT,status TEXT DEFAULT 'pending',created_at TIMESTAMPTZ DEFAULT now())`);
  await pool.query(`CREATE TABLE IF NOT EXISTS comments(id SERIAL PRIMARY KEY,word_id INT,word TEXT,name TEXT,comment TEXT,status TEXT DEFAULT 'pending',created_at TIMESTAMPTZ DEFAULT now())`);return true;})().catch(()=>false);
 return dbReady;}
const clean=(v,max)=>String(v||'').replace(/<[^>]*>/g,'').trim().slice(0,max);
const hits=new Map();
function rateLimit(req,res,next){const ip=req.headers['x-forwarded-for']||req.ip||'x';const now=Date.now();
 const list=(hits.get(ip)||[]).filter(t=>now-t<60000);list.push(now);hits.set(ip,list);
 if(list.length>10)return res.status(429).json({error:'একটু পরে আবার চেষ্টা করুন'});next();}
async function saveRow(table,row){if(await ensureDb()){const cols=Object.keys(row);
  const r=await pool.query(`INSERT INTO ${table}(${cols.join(',')}) VALUES(${cols.map((_,i)=>'$'+(i+1)).join(',')}) RETURNING id,status,created_at`,Object.values(row));
  return r.rows[0];}
 const rec={id:memId++,...row,status:'pending',created_at:new Date().toISOString()};mem[table].push(rec);return rec;}
async function listRows(table,wordId,all){if(await ensureDb()){
  const r=all?await pool.query(`SELECT * FROM ${table} ORDER BY created_at DESC LIMIT 200`)
   :await pool.query(`SELECT id,word_id,name,${table==='comments'?'comment':'suggested_meaning,suggested_example,note'},status,created_at FROM ${table} WHERE word_id=$1 AND status='approved' ORDER BY created_at DESC LIMIT 50`,[wordId]);
  return r.rows;}
 return mem[table].filter(x=>all||(x.word_id==wordId&&x.status==='approved')).slice().reverse();}
app.get('/health',async(req,res)=>res.json({ok:true,app:'Bangla Buli',words:words.length,db:(await ensureDb())?'postgres':'memory'}));
app.post('/api/words/:id/corrections',rateLimit,async(req,res)=>{const w=words.find(x=>x.id==req.params.id);if(!w)return res.status(404).json({error:'শব্দ পাওয়া যায়নি'});
 const suggested_meaning=clean(req.body.suggestedMeaning,200),suggested_example=clean(req.body.suggestedExample,300),note=clean(req.body.note,500);
 if(!suggested_meaning&&!suggested_example&&!note)return res.status(400).json({error:'সংশোধনের বিবরণ লিখুন'});
 const rec=await saveRow('corrections',{word_id:w.id,word:w.word,name:clean(req.body.name,60),suggested_meaning,suggested_example,note});
 res.status(201).json({ok:true,id:rec.id,status:'pending',message:'ধন্যবাদ! আপনার সংশোধন পর্যালোচনার অপেক্ষায় আছে।'});});
app.post('/api/words/:id/comments',rateLimit,async(req,res)=>{const w=words.find(x=>x.id==req.params.id);if(!w)return res.status(404).json({error:'শব্দ পাওয়া যায়নি'});
 const comment=clean(req.body.comment,500);if(comment.length<2)return res.status(400).json({error:'মন্তব্য লিখুন'});
 const rec=await saveRow('comments',{word_id:w.id,word:w.word,name:clean(req.body.name,60)||'অতিথি',comment});
 res.status(201).json({ok:true,id:rec.id,status:'pending',message:'ধন্যবাদ! আপনার মন্তব্য পর্যালোচনার পর প্রকাশিত হবে।'});});
app.get('/api/words/:id/comments',async(req,res)=>res.json({comments:await listRows('comments',+req.params.id)}));
app.get('/api/admin/submissions',async(req,res)=>{const token=process.env.ADMIN_TOKEN;
 if(!token||req.headers['x-admin-token']!==token)return res.status(401).json({error:'unauthorized'});
 res.json({corrections:await listRows('corrections',null,true),comments:await listRows('comments',null,true)});});
function paginate(list,query={}){const limit=Math.min(100,Math.max(1,parseInt(query.limit)||24));const offset=Math.max(0,parseInt(query.offset)||0);
 return{total:list.length,limit,offset,words:list.slice(offset,offset+limit)};}
app.get('/api/words',(req,res)=>{let list=search(req.query.q);if(req.query.region)list=list.filter(w=>w.region===req.query.region);if(req.query.category)list=list.filter(w=>w.category===req.query.category);if(req.query.type)list=list.filter(w=>w.type===req.query.type);if(req.query.language)list=list.filter(w=>w.language===req.query.language);
 if(req.query.ids!==undefined){const ids=new Set(String(req.query.ids).split(',').filter(Boolean).map(Number));list=list.filter(w=>ids.has(w.id));}
 res.json(paginate(list,req.query));});
app.get('/api/words/:id',(req,res)=>{const w=words.find(x=>x.id==req.params.id);if(!w)return res.status(404).json({error:'not found'});res.json({...w,sameMeaning:words.filter(x=>x.meaning===w.meaning&&x.id!==w.id)});});
app.get('/api/stats',(req,res)=>{const by=(list,k)=>list.reduce((a,w)=>(a[w[k]]=(a[w[k]]||0)+1,a),{});
 res.json({total:words.length,dialectTotal:dialectWords.length,indigenousTotal:indigenousWords.length,
 regions:by(dialectWords,'region'),languages:by(indigenousWords,'language'),
 categories:by(words,'category'),meanings:new Set(words.map(w=>w.meaning)).size});});
app.get('/api/compare',(req,res)=>{const m=req.query.meaning;const list=m?words.filter(w=>w.meaning===m):words;const groups={};list.forEach(w=>{(groups[w.meaning]=groups[w.meaning]||[]).push(w)});res.json({groups:Object.entries(groups).map(([meaning,items])=>({meaning,items}))});});
function reverse(q,region){q=norm(q);const meanings=[...new Set(words.map(w=>w.meaning))]
 .filter(m=>!q||norm(m).includes(q))
 .sort((a,b)=>(norm(a)===q?-1:norm(b)===q?1:a.length-b.length)).slice(0,20);
 const groups=meanings.map(meaning=>{const items=words.filter(w=>w.meaning===meaning);
  const byRegion={};items.forEach(w=>{(byRegion[w.region]=byRegion[w.region]||[]).push(w)});
  return{meaning,total:items.length,items,regions:Object.entries(byRegion).map(([r,ws])=>({region:r,words:ws})),
   selected:region?items.filter(w=>w.region===region):[]};});
 return{query:q,region:region||'',total:groups.reduce((a,g)=>a+g.total,0),groups};}
app.get('/api/reverse',(req,res)=>res.json(reverse(req.query.q,req.query.region)));
app.get('/api/word-of-day',(req,res)=>{const d=new Date();const seed=d.getFullYear()*372+(d.getMonth()+1)*31+d.getDate();res.json(words[seed%words.length]);});
app.get('/api/quiz',(req,res)=>{const pool=[...words].sort(()=>Math.random()-.5).slice(0,10);const questions=pool.map(w=>{const opts=[w.meaning,...[...new Set(words.map(x=>x.meaning))].filter(m=>m!==w.meaning).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5);return{id:w.id,word:w.word,region:w.region,options:opts,answer:w.meaning};});res.json({questions});});
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
if(require.main===module)app.listen(process.env.PORT||3000,()=>console.log('Bangla Buli running'));
module.exports={app,search,reverse,paginate,words,dialectWords,indigenousWords};
