const COOKIE = "dima_session";
const ITERATIONS = 100000;
const SESSION_DAYS = 7;
const corsHeaders = (origin, env) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {
  status, headers: {"Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", ...headers}
});
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c=>c.charCodeAt(0));
const randomToken = (n=32) => { const a=new Uint8Array(n); crypto.getRandomValues(a); return b64(a); };
async function digest(value) {
  const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(h)).map(x=>x.toString(16).padStart(2,"0")).join("");
}
async function hashPassword(password,salt=randomToken(16),iterations=ITERATIONS) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:unb64(salt),iterations,hash:"SHA-256"},key,256);
  return {salt,hash:Array.from(new Uint8Array(bits)).map(x=>x.toString(16).padStart(2,"0")).join(""),iterations};
}
async function verifyPassword(password,user) {
  const candidate=await hashPassword(password,user.password_salt,user.password_iterations);
  if(candidate.hash.length!==user.password_hash.length) return false;
  let diff=0; for(let i=0;i<candidate.hash.length;i++) diff|=candidate.hash.charCodeAt(i)^user.password_hash.charCodeAt(i);
  return diff===0;
}
function cookie(token,maxAge=SESSION_DAYS*86400) {
  return COOKIE+"="+token+"; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age="+maxAge;
}
function clearCookie(){return COOKIE+"=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0";}
function getCookie(request,name) {
  const raw=request.headers.get("Cookie")||"";
  const item=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));
  return item ? item.slice(name.length+1) : null;
}
async function body(request) {
  const len=Number(request.headers.get("Content-Length")||0);
  if(len>12000) throw new Error("Request too large");
  return await request.json();
}
async function audit(env,actor,action,details) {
  await env.DB.prepare("INSERT INTO activity_logs (id,actor_user_id,action,details,created_at) VALUES (?,?,?,?,?)")
    .bind(crypto.randomUUID(),actor||null,action,JSON.stringify(details||{}),new Date().toISOString()).run();
}
async function ensureAdmin(env) {
  const email=(env.ADMIN_EMAIL||"").trim().toLowerCase(), password=env.ADMIN_INITIAL_PASSWORD||"";
  if(!email || !password) return;
  const found=await env.DB.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").first();
  if(found) return;
  const h=await hashPassword(password);
  const now=new Date().toISOString();
  await env.DB.prepare("INSERT OR IGNORE INTO users (id,full_name,email,phone,password_hash,password_salt,password_iterations,role,status,created_at,updated_at,approved_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),"Academy Administrator",email,"",h.hash,h.salt,h.iterations,"admin","approved",now,now,now).run();
  await audit(env,null,"admin.bootstrap",{email});
}
async function currentUser(request,env) {
  const token=getCookie(request,COOKIE); if(!token) return null;
  const tokenHash=await digest(token);
  const row=await env.DB.prepare("SELECT u.id,u.full_name,u.email,u.phone,u.role,u.status,u.exam_type,u.stream,u.plan,u.boarding,u.subjects_json,u.created_at,u.approved_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status='approved'")
    .bind(tokenHash,new Date().toISOString()).first();
  return row||null;
}
function publicUser(u) {
  return {id:u.id,name:u.full_name,email:u.email,phone:u.phone,role:u.role,status:u.status,examType:u.exam_type,stream:u.stream,plan:u.plan,boarding:u.boarding,subjects:JSON.parse(u.subjects_json||"[]"),createdAt:u.created_at,approvedAt:u.approved_at};
}
async function requireAdmin(request,env) {
  const user=await currentUser(request,env);
  return user && user.role==="admin" && user.status==="approved" ? user : null;
}
async function route(request,env) {
  const origin=request.headers.get("Origin")||"";
  if(request.method==="GET" && new URL(request.url).pathname==="/health") return json({ok:true,service:"dima-academy-auth"});
  const allowedOrigins=new Set([env.ALLOWED_ORIGIN,"https://dvoltty.github.io","https://boa-hub.github.io","https://appassets.androidplatform.net","http://localhost","https://localhost","capacitor://localhost","ionic://localhost"]);
  if(origin && !allowedOrigins.has(origin)) return json({error:"Origin not allowed"},403);
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:corsHeaders(origin,env)});
  const headers=origin?corsHeaders(origin,env):{}, url=new URL(request.url), path=url.pathname;
  if(request.method==="GET" && path==="/health") return json({ok:true,service:"dima-academy-auth"},200,headers);
  if(request.method==="POST" && path==="/api/register") {
    const data=await body(request);
    const name=String(data.fullName||"").trim(), email=String(data.email||"").trim().toLowerCase(), phone=String(data.phone||"").trim(), password=String(data.password||"");
    const role=data.role==="tutor"?"tutor":"student";
    if(name.length<3||email.length>180||!/^.+@.+\..+$/.test(email)||phone.length<7||password.length<10||password.length>128) return json({error:"Enter valid details. Password must be at least 10 characters."},400,headers);
    const existing=await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if(existing) return json({error:"An account with this email already exists."},409,headers);
    const h=await hashPassword(password), now=new Date().toISOString(), id=crypto.randomUUID();
    try {
      await env.DB.prepare("INSERT INTO users (id,full_name,email,phone,password_hash,password_salt,password_iterations,role,status,exam_type,stream,plan,boarding,subjects_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,name,email,phone,h.hash,h.salt,h.iterations,role,"pending",String(data.examType||""),String(data.stream||""),String(data.plan||""),String(data.boarding||""),JSON.stringify(Array.isArray(data.subjects)?data.subjects.slice(0,8):[]),now,now).run();
    } catch(e) { return json({error:"Could not create account. Check whether this email is already registered."},409,headers); }
    await audit(env,null,"signup.submitted",{userId:id,role,email});
    return json({ok:true,message:"Application submitted. Your account is pending academy approval."},201,headers);
  }
  if(request.method==="POST" && path==="/api/login") {
    await ensureAdmin(env);
    const data=await body(request), email=String(data.email||"").trim().toLowerCase(), password=String(data.password||"");
    const user=await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
    if(!user || !(await verifyPassword(password,user))) return json({error:"Invalid email or password."},401,headers);
    if(user.status!=="approved") return json({error:user.status==="pending"?"Your application is awaiting admin approval.":"This account has not been approved. Contact the academy."},403,headers);
    const token=randomToken(32), expires=new Date(Date.now()+SESSION_DAYS*86400000).toISOString();
    await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)").bind(await digest(token),user.id,expires,new Date().toISOString()).run();
    await audit(env,user.id,"auth.login",{role:user.role});
    return json({ok:true,user:publicUser(user)},200,{...headers,"Set-Cookie":cookie(token)});
  }
  if(request.method==="GET" && path==="/api/me") {
    const user=await currentUser(request,env);
    if(!user) return json({user:null},200,headers);
    return json({user:publicUser(user)},200,headers);
  }
  if(request.method==="POST" && path==="/api/logout") {
    const token=getCookie(request,COOKIE);
    if(token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    return json({ok:true},200,{...headers,"Set-Cookie":clearCookie()});
  }
  const admin=await requireAdmin(request,env);
  if(request.method==="GET" && path==="/api/admin/overview") {
    if(!admin) return json({error:"Admin access required"},401,headers);
    const counts=await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) AS approved, SUM(CASE WHEN status='rejected' THEN 1 ELSE 0 END) AS rejected FROM users WHERE role!='admin'").first();
    const recent=await env.DB.prepare("SELECT id,actor_user_id,action,details,created_at FROM activity_logs ORDER BY created_at DESC LIMIT 30").all();
    return json({counts,activities:recent.results||[]},200,headers);
  }
  if(request.method==="GET" && path==="/api/admin/users") {
    if(!admin) return json({error:"Admin access required"},401,headers);
    const status=url.searchParams.get("status");
    const query=status==="pending"||status==="approved"||status==="rejected"
      ? env.DB.prepare("SELECT * FROM users WHERE role!='admin' AND status=? ORDER BY created_at DESC").bind(status)
      : env.DB.prepare("SELECT * FROM users WHERE role!='admin' ORDER BY created_at DESC");
    const rows=await query.all();
    return json({users:(rows.results||[]).map(publicUser)},200,headers);
  }
  const match=path.match(/^\/api\/admin\/users\/([a-f0-9-]+)\/status$/i);
  if(request.method==="PATCH" && match) {
    if(!admin) return json({error:"Admin access required"},401,headers);
    const data=await body(request), status=data.status;
    if(!["approved","rejected","pending"].includes(status)) return json({error:"Invalid status"},400,headers);
    const now=new Date().toISOString();
    const result=await env.DB.prepare("UPDATE users SET status=?,updated_at=?,approved_at=? WHERE id=? AND role!='admin'")
      .bind(status,now,status==="approved"?now:null,match[1]).run();
    if(!result.meta.changes) return json({error:"Account not found"},404,headers);
    await audit(env,admin.id,"user.status_changed",{userId:match[1],status});
    return json({ok:true},200,headers);
  }
  return json({error:"Not found"},404,headers);
}
export default {
  async fetch(request,env) {
    const origin=request.headers.get("Origin")||"";
    try { return await route(request,env); }
    catch(error) { return json({error:"Server error. Please try again later."},500,corsHeaders(origin,env)); }
  }
};