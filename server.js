const express=require('express');const path=require('path');const words=require('./data/words.json');
const app=express();app.use(express.json({limit:'200kb'}));app.use(express.static(path.join(__dirname,'public')));
const norm=s=>String(s||'').toLowerCase().trim();
function search(q){q=norm(q);if(!q)return words;return words.filter(w=>[w.word,w.meaning,w.roman,w.region,w.category].some(x=>norm(x).includes(q)));}
app.get('/health',(req,res)=>res.json({ok:true,app:'Bangla Buli',words:words.length}));
app.get('/api/words',(req,res)=>{let list=search(req.query.q);if(req.query.region)list=list.filter(w=>w.region===req.query.region);if(req.query.category)list=list.filter(w=>w.category===req.query.category);res.json({total:list.length,words:list.slice(0,500)});});
app.get('/api/words/:id',(req,res)=>{const w=words.find(x=>x.id==req.params.id);if(!w)return res.status(404).json({error:'not found'});res.json({...w,sameMeaning:words.filter(x=>x.meaning===w.meaning&&x.id!==w.id)});});
app.get('/api/stats',(req,res)=>{const by=k=>words.reduce((a,w)=>(a[w[k]]=(a[w[k]]||0)+1,a),{});res.json({total:words.length,regions:by('region'),categories:by('category'),meanings:new Set(words.map(w=>w.meaning)).size});});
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
module.exports={app,search,reverse,words};
