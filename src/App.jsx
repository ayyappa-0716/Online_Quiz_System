import React, { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowLeft, ArrowRight, Award, BarChart3, BookOpen, Brain, Check,
  CheckCircle2, ChevronDown, CircleHelp, Clock3, Download, Eye, FileText,
  Flame, GraduationCap, LayoutDashboard, LogOut, Menu, Plus, Search, Settings,
  ShieldCheck, Sparkles, Target, Timer, Trophy, Users, X, Zap, Trash2, Edit3,
  Play, ListChecks, ChartNoAxesCombined
} from "lucide-react";
import { demoUsers, seedQuizzes, starterResults } from "./data";
import { supabase, supabaseReady } from "./supabase";

const STORE = "nebula-quiz-v1";
const clone = (v) => JSON.parse(JSON.stringify(v));
const readStore = () => {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
};
const writeStore = (data) => localStorage.setItem(STORE, JSON.stringify(data));
const initials = (name="User") => name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase();
const fmtDate = (d) => new Date(d).toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"});
const fmtTime = (s) => `${Math.floor(s/60).toString().padStart(2,"0")}:${(s%60).toString().padStart(2,"0")}`;
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}`;

function useData() {
  const [data,setData] = useState(() => {
    const saved=readStore();
    return {
      users:saved.users || demoUsers,
      quizzes:saved.quizzes || clone(seedQuizzes),
      results:saved.results || starterResults,
      currentUser:supabaseReady ? null : (saved.currentUser || null)
    };
  });
  useEffect(()=>writeStore(data),[data]);
  return [data,setData];
}

function App() {
  const [data,setData]=useData();
  const [page,setPage]=useState(data.currentUser ? (data.currentUser.role==="admin"?"admin":"student") : "welcome");
  const [authMode,setAuthMode]=useState("login");
  const [roleChoice,setRoleChoice]=useState("student");
  const [activeQuiz,setActiveQuiz]=useState(null);
  const [attempt,setAttempt]=useState(null);
  const [lastResult,setLastResult]=useState(null);
  const [toast,setToast]=useState("");
  const [mobileNav,setMobileNav]=useState(false);

  useEffect(()=>{ if(toast){const t=setTimeout(()=>setToast(""),2800);return()=>clearTimeout(t);} },[toast]);
  useEffect(()=>{
    if(!supabaseReady) return;
    let alive=true;
    (async()=>{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session || !alive) return;
      const email=session.user.email||"";
      const {data:profile,error}=await supabase.from("profiles").select("*").eq("id",session.user.id).single();
      if(error) throw error;
      const user={id:session.user.id,name:profile.full_name||email.split("@")[0],email,role:profile.role};
      const [{data:quizRows,error:qErr},{data:attemptRows,error:aErr},{data:profileRows,error:prErr}]=await Promise.all([
        supabase.from("quizzes").select("*, questions(*, options(*))").order("created_at",{ascending:false}),
        supabase.from("quiz_attempts").select("*, quizzes(title)").order("submitted_at",{ascending:false}),
        user.role==="admin" ? supabase.from("profiles").select("id,full_name,role") : Promise.resolve({data:[],error:null})
      ]);
      if(qErr) throw qErr; if(aErr) throw aErr; if(prErr) throw prErr;
      const cloudQuizzes=(quizRows||[]).map(q=>({id:q.id,remoteId:q.id,title:q.title,description:q.description,category:q.category,difficulty:q.difficulty,duration:q.duration,isActive:q.is_active,plays:0,color:q.category==="Science"?"amber":q.category==="Technology"?"violet":"cyan",questions:(q.questions||[]).sort((a,b)=>a.sort_order-b.sort_order).map(x=>({id:x.id,remoteId:x.id,text:x.question_text,marks:x.marks,options:(x.options||[]).sort((a,b)=>a.sort_order-b.sort_order).map(o=>({id:o.id,remoteId:o.id,text:o.option_text,correct:o.is_correct}))}))}));
      const cloudResults=(attemptRows||[]).filter(a=>a.status==="submitted").map(a=>({id:a.id,remoteId:a.id,userId:a.user_id,userName:a.user_id===user.id?user.name:(profileRows||[]).find(p=>p.id===a.user_id)?.full_name||"Student",quizId:a.quiz_id,quizTitle:a.quizzes?.title||"Quiz",score:Number(a.score),total:Number(a.total_marks),percentage:Number(a.percentage),date:a.submitted_at||a.started_at,duration:a.duration_seconds}));
      const cloudUsers=user.role==="admin"?(profileRows||[]).map(p=>({id:p.id,name:p.full_name||"Student",email:p.id===user.id?email:"",role:p.role})): [user];
      if(alive){setData(d=>({...d,currentUser:user,quizzes:cloudQuizzes,results:cloudResults,users:cloudUsers}));setPage(user.role==="admin"?"admin":"student");}
    })().catch(err=>{if(alive)setToast(err.message||"Could not restore your Supabase session.");});
    return()=>{alive=false;};
  },[]);

  const notify=(m)=>setToast(m);
  const login=async(email,password,role)=>{
    if(supabaseReady){
      const {data:auth,error}=await supabase.auth.signInWithPassword({email,password});
      if(error) throw error;
      const {data:profile,error:pErr}=await supabase.from("profiles").select("*").eq("id",auth.user.id).single();
      if(pErr) throw pErr;
      const user={id:auth.user.id,name:profile.full_name||email.split("@")[0],email,role:profile.role};
      if(role && role!==user.role) throw new Error("This account does not have the selected role.");
      const [{data:quizRows,error:qErr},{data:attemptRows,error:aErr},{data:profileRows,error:prErr}]=await Promise.all([
        supabase.from("quizzes").select("*, questions(*, options(*))").order("created_at",{ascending:false}),
        supabase.from("quiz_attempts").select("*, quizzes(title)").order("submitted_at",{ascending:false}),
        user.role==="admin" ? supabase.from("profiles").select("id,full_name,role") : Promise.resolve({data:[],error:null})
      ]);
      if(qErr) throw qErr; if(aErr) throw aErr; if(prErr) throw prErr;
      const cloudQuizzes=(quizRows||[]).map(q=>({id:q.id,remoteId:q.id,title:q.title,description:q.description,category:q.category,difficulty:q.difficulty,duration:q.duration,isActive:q.is_active,plays:0,color:q.category==="Science"?"amber":q.category==="Technology"?"violet":"cyan",questions:(q.questions||[]).sort((a,b)=>a.sort_order-b.sort_order).map(x=>({id:x.id,remoteId:x.id,text:x.question_text,marks:x.marks,options:(x.options||[]).sort((a,b)=>a.sort_order-b.sort_order).map(o=>({id:o.id,remoteId:o.id,text:o.option_text,correct:o.is_correct}))}))}));
      const cloudResults=(attemptRows||[]).filter(a=>a.status==="submitted").map(a=>({id:a.id,remoteId:a.id,userId:a.user_id,userName:a.user_id===user.id?user.name:(profileRows||[]).find(p=>p.id===a.user_id)?.full_name||"Student",quizId:a.quiz_id,quizTitle:a.quizzes?.title||"Quiz",score:Number(a.score),total:Number(a.total_marks),percentage:Number(a.percentage),date:a.submitted_at||a.started_at,duration:a.duration_seconds}));
      const cloudUsers=user.role==="admin"?(profileRows||[]).map(p=>({id:p.id,name:p.full_name||"Student",email:p.id===user.id?email:"",role:p.role})): [user];
      setData(d=>({...d,currentUser:user,quizzes:cloudQuizzes,results:cloudResults,users:cloudUsers}));
      setPage(user.role==="admin"?"admin":"student");
      return;
    }
    const user=data.users.find(u=>u.email.toLowerCase()===email.toLowerCase() && u.password===password && u.role===role);
    if(!user) throw new Error("Email, password or selected role is incorrect.");
    setData(d=>({...d,currentUser:user}));
    setPage(user.role==="admin"?"admin":"student");
  };
  const register=async(name,email,password)=>{
    if(supabaseReady){
      const {data:auth,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name,role:"student"}}});
      if(error) throw error;
      if(!auth.session) { notify("Account created. Check your email to confirm, then log in."); setAuthMode("login"); return; }
      const user={id:auth.user.id,name,email,role:"student"};
      setData(d=>({...d,currentUser:user,quizzes:[],results:[],users:[user]}));
      setPage("student");
      return;
    }
    if(data.users.some(u=>u.email.toLowerCase()===email.toLowerCase())) throw new Error("An account with this email already exists.");
    const user={id:uid(),name,email,password,role:"student"};
    setData(d=>({...d,users:[...d.users,user],currentUser:user}));
    setPage("student");
  };
  const logout=async()=>{
    if(supabaseReady) await supabase.auth.signOut();
    setData(d=>({...d,currentUser:null}));
    setAttempt(null);setActiveQuiz(null);setPage("welcome");notify("You have been logged out.");
  };
  const saveQuiz=async(quiz)=>{
    if(supabaseReady){
      const payload={title:quiz.title,description:quiz.description,category:quiz.category,difficulty:quiz.difficulty,duration:quiz.duration,is_active:quiz.isActive,created_by:data.currentUser.id};
      let qid=quiz.id;
      if(quiz.remoteId){
        const {error}=await supabase.from("quizzes").update(payload).eq("id",quiz.remoteId);if(error)throw error;
        qid=quiz.remoteId;
        await supabase.from("questions").delete().eq("quiz_id",qid);
      } else {
        const {data:row,error}=await supabase.from("quizzes").insert(payload).select().single();if(error)throw error;qid=row.id;
      }
      for(const [i,q] of quiz.questions.entries()){
        const {data:qr,error}=await supabase.from("questions").insert({quiz_id:qid,question_text:q.text,marks:q.marks||1,sort_order:i}).select().single();
        if(error)throw error;
        const opts=q.options.map((o,j)=>({question_id:qr.id,option_text:o.text,is_correct:o.correct,sort_order:j}));
        const {error:oe}=await supabase.from("options").insert(opts);if(oe)throw oe;
      }
      quiz={...quiz,remoteId:qid,id:qid};
    }
    setData(d=>({...d,quizzes:quiz.localOnly?d.quizzes.map(q=>q.id===quiz.id?quiz:q):d.quizzes.some(q=>q.id===quiz.id)?d.quizzes.map(q=>q.id===quiz.id?quiz:q):[...d.quizzes,quiz]}));
  };
  const deleteQuiz=async(id)=>{
    const q=data.quizzes.find(x=>x.id===id);
    if(supabaseReady && q?.remoteId){const {error}=await supabase.from("quizzes").delete().eq("id",q.remoteId);if(error)throw error;}
    setData(d=>({...d,quizzes:d.quizzes.filter(q=>q.id!==id)}));
  };
  const finishAttempt=async(answers,seconds)=>{
    const quiz=activeQuiz;
    const score=quiz.questions.reduce((n,q)=>n+(q.options.find(o=>o.id===answers[q.id])?.correct?Number(q.marks||1):0),0);
    const total=quiz.questions.reduce((n,q)=>n+Number(q.marks||1),0);
    const result={id:uid(),userId:data.currentUser.id,userName:data.currentUser.name,quizId:quiz.id,quizTitle:quiz.title,score,total,percentage:Math.round(total?score/total*100:0),date:new Date().toISOString(),duration:seconds,answers};
    if(supabaseReady){
      const {data:att,error}=await supabase.from("quiz_attempts").insert({user_id:data.currentUser.id,quiz_id:quiz.id,started_at:new Date(Date.now()-seconds*1000).toISOString(),submitted_at:new Date().toISOString(),status:"submitted",score, total_marks:total,percentage:result.percentage,duration_seconds:seconds}).select().single();
      if(error) throw error;
      const rows=quiz.questions.map(q=>({attempt_id:att.id,question_id:q.remoteId||q.id,selected_option_id:q.options.find(o=>o.id===answers[q.id])?.remoteId||null,is_correct:!!q.options.find(o=>o.id===answers[q.id])?.correct}));
      const {error:ae}=await supabase.from("answers").insert(rows);if(ae)throw ae;
      result.remoteId=att.id;
    }
    setData(d=>({...d,results:[result,...d.results]}));
    setLastResult(result);setAttempt(null);setActiveQuiz(null);setPage("result");
  };
  const startQuiz=(quiz)=>{
    if(!quiz.questions?.length){notify("This quiz has no questions yet.");return;}
    setActiveQuiz(quiz);setAttempt({answers:{},index:0,startedAt:Date.now()});setPage("taking");
  };

  if(page==="welcome") return <Welcome onChoose={(r)=>{setRoleChoice(r);setAuthMode("login");setPage("auth");}} onDemo={(r)=>{const u=demoUsers.find(x=>x.role===r);setData(d=>({...d,currentUser:u}));setPage(r==="admin"?"admin":"student");}} />;
  if(page==="auth") return <AuthScreen role={roleChoice} mode={authMode} setMode={setAuthMode} onBack={()=>setPage("welcome")} onLogin={login} onRegister={register} />;
  if(page==="taking" && activeQuiz && attempt) return <QuizRunner quiz={activeQuiz} attempt={attempt} setAttempt={setAttempt} onFinish={finishAttempt} onExit={()=>{setAttempt(null);setActiveQuiz(null);setPage(data.currentUser.role==="admin"?"admin":"student");}} />;
  if(!data.currentUser) return <Welcome onChoose={(r)=>{setRoleChoice(r);setPage("auth");}} onDemo={(r)=>{const u=demoUsers.find(x=>x.role===r);setData(d=>({...d,currentUser:u}));setPage(r==="admin"?"admin":"student");}} />;

  return <div className="app-shell">
    <Sidebar role={data.currentUser.role} page={page} setPage={setPage} onLogout={logout} mobile={mobileNav} setMobile={setMobileNav}/>
    <main className="main-area">
      <Topbar user={data.currentUser} onMenu={()=>setMobileNav(!mobileNav)} />
      <div className="page-wrap">
        {page==="student" && <StudentDashboard user={data.currentUser} quizzes={data.quizzes.filter(q=>q.isActive)} results={data.results.filter(r=>r.userId===data.currentUser.id)} onStart={startQuiz} setPage={setPage}/>}
        {page==="catalog" && <QuizCatalog quizzes={data.quizzes.filter(q=>q.isActive)} onStart={startQuiz}/>}
        {page==="history" && <History results={data.results.filter(r=>r.userId===data.currentUser.id)}/>}
        {page==="admin" && data.currentUser.role==="admin" && <AdminDashboard users={data.users} quizzes={data.quizzes} results={data.results} setPage={setPage}/>}
        {page==="manage" && data.currentUser.role==="admin" && <QuizManager quizzes={data.quizzes} onSave={saveQuiz} onDelete={deleteQuiz} notify={notify}/>}
        {page==="reports" && data.currentUser.role==="admin" && <Reports users={data.users} quizzes={data.quizzes} results={data.results}/>}
        {page==="result" && lastResult && <ResultView result={lastResult} quiz={data.quizzes.find(q=>q.id===lastResult.quizId)} onHome={()=>setPage(data.currentUser.role==="admin"?"admin":"student")}/>}
        {page==="settings" && <SettingsPage user={data.currentUser} online={supabaseReady}/>}
      </div>
      <footer className="footer">NEBULA <span>•</span> Online Quiz System <span className="footer-right">Built for curious minds.</span></footer>
    </main>
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}

function Brand({compact=false}) { return <div className={`brand ${compact?"compact":""}`}><div className="brand-mark"><Sparkles size={20}/></div><div><b>nebula<span>.</span></b>{!compact&&<small>ONLINE QUIZ SYSTEM</small>}</div></div>; }

function Welcome({onChoose,onDemo}) {
  return <div className="welcome">
    <div className="welcome-orb orb-one"/><div className="welcome-orb orb-two"/><div className="welcome-grid"/>
    <nav className="welcome-nav"><Brand/><span className="nav-status"><i/> ALL SYSTEMS READY</span></nav>
    <section className="hero">
      <div className="eyebrow"><span className="eyebrow-line"/> THE NEXT GENERATION OF QUIZZING</div>
      <h1>Knowledge looks<br/>good <em>on you.</em></h1>
      <p className="hero-copy">A sharper way to challenge yourself. Explore curated quizzes, beat the clock, and turn every attempt into progress.</p>
      <div className="hero-actions"><button className="btn btn-primary btn-large" onClick={()=>onChoose("student")}>Enter the experience <ArrowRight size={18}/></button><button className="btn btn-ghost btn-large" onClick={()=>onChoose("admin")}>Admin portal <ShieldCheck size={17}/></button></div>
      <div className="hero-metrics"><div><b>01</b><span>Pick a challenge</span></div><div><b>02</b><span>Make every second count</span></div><div><b>03</b><span>See your progress</span></div></div>
    </section>
    <div className="hero-visual"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="visual-core"><div className="core-glow"/><Brain size={54}/><span>THINK<br/>BIGGER</span></div><div className="float-card fc-top"><Zap size={16}/><div><b>Fast thinking</b><small>is a superpower</small></div></div><div className="float-card fc-bottom"><Trophy size={17}/><div><b>New high score</b><small>You're on a roll</small></div><strong>+18%</strong></div><div className="visual-dot dot-a"/><div className="visual-dot dot-b"/></div>
    <div className="welcome-bottom"><span>DESIGNED TO KEEP YOU CURIOUS</span><div className="demo-links"><button onClick={()=>onDemo("student")}>Explore student demo</button><button onClick={()=>onDemo("admin")}>Explore admin demo</button></div></div>
  </div>;
}

function AuthScreen({role,mode,setMode,onBack,onLogin,onRegister}) {
  const [name,setName]=useState("");const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const [show,setShow]=useState(false);
  const submit=async(e)=>{e.preventDefault();setError("");setBusy(true);try{if(mode==="register")await onRegister(name,email,password);else await onLogin(email,password,role);}catch(err){setError(err.message||"Something went wrong.");}finally{setBusy(false);}};
  return <div className="auth-screen"><div className="auth-side"><button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Back to home</button><Brand/><div className="auth-promo"><div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Make curiosity<br/><em>count.</em></h2><p>Small challenges. Big momentum. Your learning journey deserves a better dashboard.</p><div className="auth-promo-stat"><div className="mini-ring">∞</div><span><b>Endless ways to grow</b><small>One question at a time.</small></span></div></div><div className="auth-side-foot">NEBULA / 2026</div></div>
    <div className="auth-main"><div className="auth-card"><div className="auth-card-head"><span className="tag">{role==="admin"?"ADMIN ACCESS":"STUDENT ACCESS"}</span><h1>{mode==="register"?"Create your account":"Welcome back."}</h1><p>{mode==="register"?"Start your learning streak today.":"Your next great score is waiting."}</p></div>
      <form onSubmit={submit} className="auth-form">
        {mode==="register"&&<label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Jordan Lee" required minLength={2}/></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label>
        <label>Password<div className="password-wrap"><input type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required minLength={6}/><button type="button" onClick={()=>setShow(!show)}><Eye size={16}/></button></div></label>
        {error&&<div className="form-error">{error}</div>}
        <button className="btn btn-primary submit-btn" disabled={busy}>{busy?"Please wait...":mode==="register"?"Create account":"Sign in"} <ArrowRight size={17}/></button>
      </form>
      {role==="student"&&<div className="auth-switch">{mode==="register"?"Already have an account?":"New to Nebula?"} <button onClick={()=>{setMode(mode==="register"?"login":"register");setError("");}}>{mode==="register"?"Sign in":"Create account"}</button></div>}
      {!supabaseReady&&<div className="demo-note"><Sparkles size={15}/><span>Local demo mode · Data stays in this browser</span></div>}
      <div className="auth-role-switch"><button onClick={()=>{onBack();}}>Change access type</button></div>
    </div></div>
  </div>;
}

function Sidebar({role,page,setPage,onLogout,mobile,setMobile}) {
  const student=[["student","Overview",LayoutDashboard],["catalog","Explore quizzes",BookOpen],["history","My results",Award]];
  const admin=[["admin","Command center",LayoutDashboard],["manage","Quiz studio",ListChecks],["reports","Performance",ChartNoAxesCombined]];
  const items=role==="admin"?admin:student;
  return <><aside className={`sidebar ${mobile?"mobile-open":""}`}><div className="side-brand"><Brand/></div><div className="side-label">WORKSPACE</div><nav className="side-nav">{items.map(([id,label,Icon])=><button key={id} className={page===id?"active":""} onClick={()=>{setPage(id);setMobile(false);}}><Icon size={18}/><span>{label}</span>{page===id&&<i/>}</button>)}</nav><div className="side-spacer"/><div className="side-card"><div className="side-card-icon"><Sparkles size={16}/></div><b>{role==="admin"?"Shape the experience":"Keep your streak alive"}</b><p>{role==="admin"?"Build better challenges for every learner.":"A little progress adds up to a lot."}</p></div><nav className="side-nav side-bottom"><button className={page==="settings"?"active":""} onClick={()=>setPage("settings")}><Settings size={18}/><span>Settings</span></button><button onClick={onLogout}><LogOut size={18}/><span>Sign out</span></button></nav><div className="side-version">NEBULA <span>v1.0.0</span></div></aside>{mobile&&<div className="mobile-scrim" onClick={()=>setMobile(false)}/>}</>;
}
function Topbar({user,onMenu}) {
  return <header className="topbar"><button className="mobile-menu" onClick={onMenu}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{user.role==="admin"?"Admin":"Student"}</b></div><div className="top-actions"><div className="live-pill"><i/> {supabaseReady?"CLOUD SYNC":"LOCAL MODE"}</div><div className="top-user"><div className="avatar">{initials(user.name)}</div><div><b>{user.name}</b><small>{user.role==="admin"?"Administrator":"Student"}</small></div><ChevronDown size={15}/></div></div></header>;
}
function PageHeading({kicker,title,subtitle,action}) { return <div className="page-heading"><div><div className="eyebrow">{kicker}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>; }
function StatCard({label,value,detail,Icon,tone,trend}) { return <div className={`stat-card ${tone}`}><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={19}/></div></div><div className="stat-value">{value}</div><div className="stat-detail">{trend&&<b>{trend}</b>}{detail}</div><div className="stat-spark"><span/><span/><span/><span/><span/><span/><span/><span/></div></div>; }
function StudentDashboard({user,quizzes,results,onStart,setPage}) {
  const avg=results.length?Math.round(results.reduce((s,r)=>s+r.percentage,0)/results.length):0;
  const best=results.length?Math.max(...results.map(r=>r.percentage)):0;
  return <><PageHeading kicker="YOUR LEARNING SPACE" title={<>Good to see you, <em>{user.name.split(" ")[0]}.</em></>} subtitle="Ready to turn a little curiosity into a big win?" action={<button className="btn btn-ghost" onClick={()=>setPage("catalog")}>Browse all quizzes <ArrowRight size={16}/></button>}/>
    <div className="welcome-strip"><div className="strip-orb"/><div className="strip-icon"><Flame size={23}/></div><div><b>Your next breakthrough is one quiz away.</b><span>Choose a challenge, trust your instincts, and keep moving forward.</span></div><button onClick={()=>quizzes[0]&&onStart(quizzes[0])}>Start a challenge <ArrowRight size={16}/></button></div>
    <div className="stats-grid"><StatCard label="QUIZZES COMPLETED" value={results.length} detail="Total attempts submitted" Icon={BookOpen} tone="purple"/><StatCard label="AVERAGE ACCURACY" value={`${avg}%`} detail="Across your attempts" Icon={Target} tone="blue"/><StatCard label="PERSONAL BEST" value={`${best}%`} detail="Your highest score" Icon={Trophy} tone="orange"/><StatCard label="AVAILABLE QUIZZES" value={quizzes.length} detail="Ready when you are" Icon={Zap} tone="green"/></div>
    <div className="section-row"><div><div className="eyebrow">PICK YOUR NEXT CHALLENGE</div><h2>Featured quizzes</h2></div><button className="text-btn" onClick={()=>setPage("catalog")}>View all <ArrowRight size={15}/></button></div>
    <div className="quiz-grid">{quizzes.slice(0,3).map(q=><QuizCard key={q.id} quiz={q} onStart={()=>onStart(q)}/>)}</div>
    <div className="section-row results-section"><div><div className="eyebrow">A LOOK BACK</div><h2>Recent results</h2></div><button className="text-btn" onClick={()=>setPage("history")}>Full history <ArrowRight size={15}/></button></div>
    <ResultsTable results={results.slice(0,4)}/>
  </>;
}
function QuizCard({quiz,onStart}) {
  return <article className={`quiz-card ${quiz.color||"violet"}`}><div className="quiz-card-art"><div className="art-orbit"/><div className="art-symbol">{quiz.category==="Technology"?<Zap/>:quiz.category==="Science"?<Brain/>:<Target/>}</div><span className="art-index">N° {String((quiz.id||"1").length).padStart(2,"0")}</span></div><div className="quiz-card-body"><div className="quiz-meta"><span>{quiz.category}</span><span className={`difficulty ${quiz.difficulty?.toLowerCase()}`}>{quiz.difficulty}</span></div><h3>{quiz.title}</h3><p>{quiz.description}</p><div className="quiz-card-foot"><div><Clock3 size={14}/>{quiz.duration} min <i/> <CircleHelp size={14}/>{quiz.questions.length} questions</div><button onClick={onStart}><Play size={15} fill="currentColor"/></button></div></div></article>;
}
function QuizCatalog({quizzes,onStart}) {
  const [search,setSearch]=useState("");const [category,setCategory]=useState("All");
  const categories=["All",...new Set(quizzes.map(q=>q.category))];
  const shown=quizzes.filter(q=>(category==="All"||q.category===category)&&`${q.title} ${q.description}`.toLowerCase().includes(search.toLowerCase()));
  return <><PageHeading kicker="THE QUIZ LIBRARY" title={<>Find your <em>next challenge.</em></>} subtitle="Curated questions for curious minds. Pick a topic and jump in."/><div className="filter-bar"><div className="search-box"><Search size={17}/><input placeholder="Search quizzes..." value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="filter-chips">{categories.map(c=><button key={c} className={category===c?"selected":""} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>{shown.length?<div className="quiz-grid catalog-grid">{shown.map(q=><QuizCard key={q.id} quiz={q} onStart={()=>onStart(q)}/>)}</div>:<EmptyState title="No quizzes found" text="Try another search or category."/>}</>;
}
function ResultsTable({results}) {
  if(!results.length)return <EmptyState title="Your story starts here" text="Complete a quiz and your results will appear here."/>;
  return <div className="table-wrap"><table><thead><tr><th>QUIZ</th><th>DATE</th><th>SCORE</th><th>ACCURACY</th><th>STATUS</th></tr></thead><tbody>{results.map(r=><tr key={r.id}><td><b>{r.quizTitle}</b></td><td>{fmtDate(r.date)}</td><td>{r.score}/{r.total}</td><td><div className="accuracy-cell"><div className="mini-progress"><i style={{width:`${r.percentage}%`}}/></div>{r.percentage}%</div></td><td><span className={`result-badge ${r.percentage>=70?"pass":"review"}`}>{r.percentage>=70?"Strong":"Keep going"}</span></td></tr>)}</tbody></table></div>;
}
function History({results}) { return <><PageHeading kicker="YOUR PROGRESS" title={<>Every attempt <em>counts.</em></>} subtitle="Review your quiz history and see how far you've come."/><div className="panel"><div className="panel-head"><div><h2>Attempt history</h2><p>{results.length} submitted attempts</p></div><span className="panel-icon"><Activity/></span></div><ResultsTable results={results}/></div></>; }
function EmptyState({title,text}) { return <div className="empty-state"><div><BookOpen size={25}/></div><b>{title}</b><p>{text}</p></div>; }

function QuizRunner({quiz,attempt,setAttempt,onFinish,onExit}) {
  const [seconds,setSeconds]=useState(quiz.duration*60);const [confirm,setConfirm]=useState(false);
  const q=quiz.questions[attempt.index];const answered=Object.keys(attempt.answers).length;
  useEffect(()=>{const t=setInterval(()=>setSeconds(s=>{if(s<=1){clearInterval(t);onFinish(attempt.answers,quiz.duration*60);return 0;}return s-1;}),1000);return()=>clearInterval(t);},[attempt.answers,onFinish,quiz.duration,quiz]);
  const choose=(optionId)=>setAttempt(a=>({...a,answers:{...a.answers,[q.id]:optionId}}));
  const go=(i)=>setAttempt(a=>({...a,index:Math.max(0,Math.min(quiz.questions.length-1,i))}));
  return <div className="exam-screen"><header className="exam-header"><Brand compact/><div className="exam-title"><b>{quiz.title}</b><span>Assessment in progress</span></div><div className={`exam-timer ${seconds<60?"urgent":""}`}><Timer size={17}/><span>{fmtTime(seconds)}</span></div><button className="btn btn-ghost exam-exit" onClick={()=>setConfirm(true)}>Exit quiz</button></header>
    <div className="exam-progress"><div style={{width:`${((attempt.index+1)/quiz.questions.length)*100}%`}}/></div>
    <div className="exam-layout"><aside className="question-rail"><span className="eyebrow">QUESTION MAP</span><div className="question-map">{quiz.questions.map((item,i)=><button key={item.id} onClick={()=>go(i)} className={`${i===attempt.index?"current":""} ${attempt.answers[item.id]?"answered":""}`}>{String(i+1).padStart(2,"0")}</button>)}</div><div className="rail-legend"><span><i className="done"/> Answered</span><span><i className="current-dot"/> Current</span><span><i/> Unanswered</span></div><div className="rail-progress"><b>{answered}</b><span>of {quiz.questions.length} answered</span></div></aside>
      <section className="question-stage"><div className="question-top"><span className="tag">QUESTION {String(attempt.index+1).padStart(2,"0")} / {String(quiz.questions.length).padStart(2,"0")}</span><span className="marks-label">{q.marks||1} mark{(q.marks||1)>1?"s":""}</span></div><h1>{q.text}</h1><p className="question-instruction">Select one answer from the options below.</p><div className="answer-options">{q.options.map((o,i)=><button key={o.id} className={`answer-option ${attempt.answers[q.id]===o.id?"chosen":""}`} onClick={()=>choose(o.id)}><span className="option-letter">{String.fromCharCode(65+i)}</span><span>{o.text}</span>{attempt.answers[q.id]===o.id&&<Check size={18}/>}</button>)}</div><div className="question-nav"><button className="btn btn-ghost" disabled={attempt.index===0} onClick={()=>go(attempt.index-1)}><ArrowLeft size={16}/> Previous</button>{attempt.index<quiz.questions.length-1?<button className="btn btn-primary" onClick={()=>go(attempt.index+1)}>Next question <ArrowRight size={16}/></button>:<button className="btn btn-primary" onClick={()=>setConfirm(true)}>Submit assessment <CheckCircle2 size={17}/></button>}</div></section>
      <aside className="exam-aside"><div className="exam-aside-card"><div className="exam-aside-icon"><Brain/></div><b>Stay in the zone.</b><p>Take your time, read each question carefully, and trust what you know.</p></div><div className="exam-aside-note"><ShieldCheck size={16}/><span>Your answers are saved during this session.</span></div></aside>
    </div>
    {confirm&&<div className="modal-backdrop"><div className="modal confirm-modal"><button className="modal-close" onClick={()=>setConfirm(false)}><X/></button><div className="modal-icon"><CheckCircle2/></div><h2>Ready to submit?</h2><p>You answered <b>{answered} of {quiz.questions.length}</b> questions. {answered<quiz.questions.length?`${quiz.questions.length-answered} will be left blank.`:"Every question has a response."}</p><div className="modal-actions"><button className="btn btn-ghost" onClick={()=>setConfirm(false)}>Keep reviewing</button><button className="btn btn-primary" onClick={()=>onFinish(attempt.answers,quiz.duration*60-seconds)}>Submit quiz <ArrowRight size={16}/></button></div></div></div>}
  </div>;
}
function ResultView({result,quiz,onHome}) {
  const good=result.percentage>=70;
  return <div className="result-page"><div className="result-confetti"><span/><span/><span/><span/><span/><span/></div><div className="result-hero"><div className={`result-medal ${good?"good":"try"}`}><Trophy size={34}/></div><span className="tag">ASSESSMENT COMPLETE</span><h1>{good?"You did amazing.":"Progress is still progress."}</h1><p>{good?"A strong performance. Keep that momentum going.":"Every attempt teaches you something. Your next one can be even better."}</p><div className="score-ring" style={{"--score":`${result.percentage}%`}}><div><b>{result.percentage}<small>%</small></b><span>ACCURACY</span></div></div><h2>{result.score} <span>/ {result.total} marks</span></h2><p className="result-quiz-name">{result.quizTitle}</p></div>
    <div className="result-detail-grid"><div className="result-detail"><Clock3/><span>Time taken</span><b>{fmtTime(result.duration)}</b></div><div className="result-detail"><CheckCircle2/><span>Correct answers</span><b>{result.score}</b></div><div className="result-detail"><CircleHelp/><span>Questions</span><b>{result.total}</b></div></div>
    {quiz&&<div className="review-panel"><h3>Answer review</h3>{quiz.questions.map((q,i)=>{const selected=q.options.find(o=>o.id===result.answers?.[q.id]);const correct=q.options.find(o=>o.correct);return <div className="review-row" key={q.id}><div className={`review-status ${selected?.correct?"correct":"wrong"}`}>{selected?.correct?<Check size={16}/>:<X size={16}/>}</div><div><b>{i+1}. {q.text}</b><p>Your answer: {selected?.text||"Not answered"} <span>•</span> Correct: {correct?.text}</p></div></div>;})}</div>}
    <button className="btn btn-primary result-home" onClick={onHome}>Back to dashboard <ArrowRight size={17}/></button>
  </div>;
}

function AdminDashboard({users,quizzes,results,setPage}) {
  const avg=results.length?Math.round(results.reduce((a,r)=>a+r.percentage,0)/results.length):0;
  const bars=Array.from({length:7},(_,i)=>({day:["M","T","W","T","F","S","S"][i],height:[42,68,53,84,60,96,72][i]}));
  return <><PageHeading kicker="ADMIN COMMAND CENTER" title={<>Your quiz universe, <em>in control.</em></>} subtitle="Create better assessments. Track learner performance. Keep the momentum going." action={<button className="btn btn-primary" onClick={()=>setPage("manage")}><Plus size={17}/> Create quiz</button>}/>
    <div className="admin-hero"><div><span className="tag">LIVE OVERVIEW</span><h2>Make learning<br/><em>measurable.</em></h2><p>Your platform at a glance. Every number represents a learner taking the next step.</p><button className="btn btn-light" onClick={()=>setPage("reports")}>View performance <ArrowRight size={16}/></button></div><div className="admin-hero-graphic"><div className="hero-chart"><div className="chart-bars">{bars.map((b,i)=><div key={i}><i style={{height:`${b.height}%`}}/><small>{b.day}</small></div>)}</div><span>ENGAGEMENT TREND</span></div><div className="hero-chart-float"><Zap/><b>+24%</b><small>Weekly engagement</small></div></div></div>
    <div className="stats-grid admin-stats"><StatCard label="TOTAL STUDENTS" value={users.filter(u=>u.role==="student").length} detail="Registered learners" Icon={Users} tone="purple"/><StatCard label="ACTIVE QUIZZES" value={quizzes.filter(q=>q.isActive).length} detail={`${quizzes.length} total quizzes`} Icon={BookOpen} tone="blue"/><StatCard label="TOTAL ATTEMPTS" value={results.length} detail="Submitted assessments" Icon={Activity} tone="orange"/><StatCard label="AVERAGE SCORE" value={`${avg}%`} detail="Across all attempts" Icon={Target} tone="green"/></div>
    <div className="admin-lower"><div className="panel"><div className="panel-head"><div><h2>Recently created quizzes</h2><p>Manage your assessment library</p></div><button className="text-btn" onClick={()=>setPage("manage")}>Manage all <ArrowRight size={15}/></button></div>{quizzes.slice(-4).reverse().map(q=><div className="admin-quiz-row" key={q.id}><div className={`small-quiz-icon ${q.color||"violet"}`}><BookOpen/></div><div><b>{q.title}</b><small>{q.category} · {q.questions.length} questions</small></div><span className={`status-pill ${q.isActive?"published":"draft"}`}>{q.isActive?"Published":"Draft"}</span></div>)}</div><div className="panel quick-panel"><div className="panel-head"><div><h2>Quick actions</h2><p>Jump straight into your workflow</p></div></div><button onClick={()=>setPage("manage")}><div className="quick-icon violet"><Plus/></div><span><b>Create a quiz</b><small>Build a new assessment</small></span><ArrowRight/></button><button onClick={()=>setPage("reports")}><div className="quick-icon cyan"><ChartNoAxesCombined/></div><span><b>View reports</b><small>Review learner performance</small></span><ArrowRight/></button></div></div>
  </>;
}
function QuizManager({quizzes,onSave,onDelete,notify}) {
  const [editing,setEditing]=useState(null);const [query,setQuery]=useState("");const [busy,setBusy]=useState(false);
  const openNew=()=>setEditing({id:uid(),title:"",description:"",category:"Technology",difficulty:"Beginner",duration:10,isActive:false,color:"violet",questions:[{id:uid(),text:"",marks:1,options:[{id:uid(),text:"",correct:true},{id:uid(),text:"",correct:false},{id:uid(),text:"",correct:false},{id:uid(),text:"",correct:false}]}]});
  const save=async()=>{if(!editing.title.trim()||!editing.questions.length||editing.questions.some(q=>!q.text.trim()||q.options.length<2||q.options.filter(o=>o.correct).length!==1||q.options.some(o=>!o.text.trim()))){notify("Complete every question and provide exactly one correct option per question.");return;}setBusy(true);try{await onSave(editing);setEditing(null);notify("Quiz saved successfully.");}catch(e){notify(e.message||"Could not save quiz.");}finally{setBusy(false);}};
  const shown=quizzes.filter(q=>q.title.toLowerCase().includes(query.toLowerCase()));
  const patch=(key,value)=>setEditing(e=>({...e,[key]:value}));
  const patchQuestion=(qid,key,value)=>setEditing(e=>({...e,questions:e.questions.map(q=>q.id===qid?{...q,[key]:value}:q)}));
  const patchOption=(qid,oid,key,value)=>setEditing(e=>({...e,questions:e.questions.map(q=>q.id===qid?{...q,options:q.options.map(o=>o.id===oid?{...o,[key]:value}:key==="correct"&&value?{...o,correct:false}:o)}:q)}));
  return <><PageHeading kicker="QUIZ STUDIO" title={<>Build something <em>brilliant.</em></>} subtitle="Create, edit, publish and organize your assessments." action={<button className="btn btn-primary" onClick={openNew}><Plus size={17}/> New quiz</button>}/>
    <div className="manager-toolbar"><div className="search-box"><Search size={17}/><input placeholder="Find a quiz..." value={query} onChange={e=>setQuery(e.target.value)}/></div><span>{shown.length} quizzes in your library</span></div>
    <div className="manage-list">{shown.map(q=><div className="manage-row" key={q.id}><div className={`manage-symbol ${q.color||"violet"}`}><BookOpen/></div><div className="manage-info"><b>{q.title}</b><span>{q.category} · {q.difficulty} · {q.questions.length} questions · {q.duration} min</span></div><span className={`status-pill ${q.isActive?"published":"draft"}`}>{q.isActive?"Published":"Draft"}</span><button className="icon-btn" title="Edit quiz" onClick={()=>setEditing(clone(q))}><Edit3 size={17}/></button><button className="icon-btn danger" title="Delete quiz" onClick={async()=>{if(confirm("Delete this quiz?")){try{await onDelete(q.id);notify("Quiz deleted.");}catch(e){notify(e.message);}}}}><Trash2 size={17}/></button></div>)}</div>
    {editing&&<div className="modal-backdrop editor-backdrop"><div className="modal editor-modal"><div className="modal-head"><div><span className="tag">QUIZ BUILDER</span><h2>{quizzes.some(q=>q.id===editing.id)?"Edit assessment":"Create assessment"}</h2></div><button className="modal-close" onClick={()=>setEditing(null)}><X/></button></div>
      <div className="editor-scroll"><div className="editor-grid"><label>Quiz title<input value={editing.title} onChange={e=>patch("title",e.target.value)} placeholder="e.g. Introduction to Python"/></label><label>Category<select value={editing.category} onChange={e=>patch("category",e.target.value)}>{["Technology","Science","Aptitude","Mathematics","General Knowledge","Languages","Other"].map(x=><option>{x}</option>)}</select></label><label>Difficulty<select value={editing.difficulty} onChange={e=>patch("difficulty",e.target.value)}>{["Beginner","Intermediate","Advanced"].map(x=><option>{x}</option>)}</select></label><label>Duration (minutes)<input type="number" min="1" max="180" value={editing.duration} onChange={e=>patch("duration",Number(e.target.value))}/></label><label className="full-label">Description<textarea value={editing.description} onChange={e=>patch("description",e.target.value)} placeholder="What will students learn?"/></label><label className="publish-toggle"><input type="checkbox" checked={editing.isActive} onChange={e=>patch("isActive",e.target.checked)}/> Publish this quiz for students</label></div>
      <div className="editor-question-head"><h3>Questions <span>{editing.questions.length}</span></h3><button className="text-btn" onClick={()=>patch("questions",[...editing.questions,{id:uid(),text:"",marks:1,options:[{id:uid(),text:"",correct:true},{id:uid(),text:"",correct:false},{id:uid(),text:"",correct:false},{id:uid(),text:"",correct:false}]}])}><Plus size={15}/> Add question</button></div>
      {editing.questions.map((q,i)=><div className="editor-question" key={q.id}><div className="editor-q-top"><b>QUESTION {String(i+1).padStart(2,"0")}</b><button className="icon-btn danger" onClick={()=>patch("questions",editing.questions.filter(x=>x.id!==q.id))} disabled={editing.questions.length===1}><Trash2 size={16}/></button></div><textarea value={q.text} onChange={e=>patchQuestion(q.id,"text",e.target.value)} placeholder="Write your question here..."/><div className="editor-options">{q.options.map((o,j)=><div className={`editor-option ${o.correct?"is-correct":""}`} key={o.id}><button className="correct-radio" onClick={()=>patchOption(q.id,o.id,"correct",true)} title="Mark as correct">{o.correct?<Check size={14}/>:String.fromCharCode(65+j)}</button><input value={o.text} onChange={e=>patchOption(q.id,o.id,"text",e.target.value)} placeholder={`Option ${String.fromCharCode(65+j)}`}/><button className="icon-btn danger" onClick={()=>patchQuestion(q.id,"options",q.options.filter(x=>x.id!==o.id))} disabled={q.options.length<=2}><X size={15}/></button></div>)}</div><button className="text-btn add-option" onClick={()=>patchQuestion(q.id,"options",[...q.options,{id:uid(),text:"",correct:false}])}><Plus size={14}/> Add option</button></div>)}
      </div><div className="modal-footer"><button className="btn btn-ghost" onClick={()=>setEditing(null)}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={save}>{busy?"Saving...":"Save quiz"} <Check size={16}/></button></div>
    </div></div>}
  </>;
}
function Reports({users,quizzes,results}) {
  const [filter,setFilter]=useState("all");const students=users.filter(u=>u.role==="student");
  const rows=results.filter(r=>filter==="all"||r.quizId===filter);
  const avg=rows.length?Math.round(rows.reduce((s,r)=>s+r.percentage,0)/rows.length):0;
  const exportCsv=()=>{const lines=[["Student","Quiz","Score","Total","Accuracy","Date"],...rows.map(r=>[r.userName,r.quizTitle,r.score,r.total,r.percentage+"%",fmtDate(r.date)])];const csv=lines.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="nebula-performance-report.csv";a.click();URL.revokeObjectURL(a.href);};
  return <><PageHeading kicker="ANALYTICS & INSIGHTS" title={<>Numbers tell a <em>story.</em></>} subtitle="Understand participation, compare outcomes and export your reports." action={<button className="btn btn-primary" onClick={exportCsv}><Download size={16}/> Export CSV</button>}/>
    <div className="stats-grid"><StatCard label="STUDENTS" value={students.length} detail="Registered learner accounts" Icon={Users} tone="purple"/><StatCard label="ASSESSMENTS" value={rows.length} detail="Matching submitted attempts" Icon={FileText} tone="blue"/><StatCard label="AVERAGE ACCURACY" value={`${avg}%`} detail="For selected report scope" Icon={Target} tone="green"/><StatCard label="QUIZZES PUBLISHED" value={quizzes.filter(q=>q.isActive).length} detail="Available in student library" Icon={BookOpen} tone="orange"/></div>
    <div className="panel report-panel"><div className="panel-head"><div><h2>Student performance report</h2><p>Individual quiz outcomes and submission dates</p></div><select className="table-select" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All quizzes</option>{quizzes.map(q=><option value={q.id}>{q.title}</option>)}</select></div><ResultsTable results={rows}/></div>
    <div className="panel"><div className="panel-head"><div><h2>Quiz engagement</h2><p>Attempt volume by assessment</p></div></div>{quizzes.map(q=>{const n=results.filter(r=>r.quizId===q.id).length;return <div className="engagement-row" key={q.id}><span>{q.title}</span><div className="engagement-track"><i style={{width:`${Math.min(100,n/Math.max(1,results.length)*100)}%`}}/></div><b>{n}</b></div>})}</div>
  </>;
}
function SettingsPage({user,online}) { return <><PageHeading kicker="PREFERENCES" title={<>Your space, your <em>settings.</em></>} subtitle="Account details and application environment."/><div className="panel settings-panel"><div className="panel-head"><div><h2>Account profile</h2><p>Your current signed-in identity</p></div><div className="avatar large">{initials(user.name)}</div></div><div className="settings-line"><span>Full name</span><b>{user.name}</b></div><div className="settings-line"><span>Email address</span><b>{user.email}</b></div><div className="settings-line"><span>Access role</span><b className="capitalize">{user.role}</b></div><div className="settings-line"><span>Data mode</span><b>{online?"Supabase cloud database":"Local browser storage"}</b></div><div className="settings-hint"><ShieldCheck size={18}/><span>{online?"Your account and quiz records use the connected Supabase project.":"This is local demo mode. Add Supabase credentials to .env to enable shared accounts and online data storage."}</span></div></div></>; }

export default App;
