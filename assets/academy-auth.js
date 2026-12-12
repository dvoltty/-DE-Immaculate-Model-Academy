(function(){
const API="https://dima-academy-auth.dvoltty.workers.dev";
async function api(path,options={}) {
 const response=await fetch(API+path,{...options,credentials:"include",headers:{"Content-Type":"application/json",...(options.headers||{})}});
 const data=await response.json().catch(()=>({error:"Unexpected server response"}));
 if(!response.ok) throw new Error((data.error||"Request failed")+(data.stage?" (Failed at: "+data.stage+")":""));
 return data;
}
window.academyRequireRole=async function(role){
 const result=await api("/api/me"),user=result.user;
 if(!user||user.status!=="approved"||user.role!==role)throw new Error("This action is restricted to an approved "+role+" account.");
 return user;
};
window.initAcademySignup=function(){
 const stream=document.getElementById("stream"),box=document.getElementById("subjects");
 const options={Science:["Use of English","Mathematics","Physics","Chemistry","Biology"],Art:["Use of English","Literature in English","Government","CRS / IRS","Civic Education"],Commercial:["Use of English","Economics","Financial Accounting","Commerce","Mathematics"]};
 function draw(){box.innerHTML=options[stream.value].map((s,i)=>'<label><input type="checkbox" value="'+s.replace(/"/g,"&quot;")+'" '+(i<4?"checked":"")+'> '+s+'</label>').join("");}
 stream.addEventListener("change",draw);draw();
 document.getElementById("registerForm").addEventListener("submit",async e=>{
  e.preventDefault();const msg=document.getElementById("message"),btn=e.currentTarget.querySelector("button");btn.disabled=true;msg.textContent="Submitting application…";
  try{const subjects=[...box.querySelectorAll("input:checked")].map(x=>x.value);
   const data=await api("/api/register",{method:"POST",body:JSON.stringify({fullName:document.getElementById("fullName").value,email:document.getElementById("email").value,phone:document.getElementById("phone").value,role:document.getElementById("role").value,password:document.getElementById("password").value,examType:document.getElementById("examType").value,stream:stream.value,plan:document.getElementById("plan").value,boarding:document.getElementById("boarding").value,subjects})});
   msg.style.color="#147044";msg.textContent=data.message;e.currentTarget.reset();draw();if(window.resetSignupWizard)window.resetSignupWizard();
  }catch(err){msg.style.color="#a12b2b";msg.textContent=err.message;}finally{btn.disabled=false;}
 });
};
window.initAdminLogin=function(){
 document.getElementById("adminLoginForm").addEventListener("submit",async e=>{
  e.preventDefault();const msg=document.getElementById("message"),btn=e.currentTarget.querySelector("button");btn.disabled=true;msg.textContent="Verifying administrator…";
  try{await api("/api/login",{method:"POST",body:JSON.stringify({email:document.getElementById("email").value,password:document.getElementById("password").value})});
   const me=await api("/api/me");if(!me.user||me.user.role!=="admin")throw new Error("This account is not an administrator.");location.href="./admin-dashboard.html";
  }catch(err){msg.textContent=err.message;}finally{btn.disabled=false;}
 });
};
window.initAdminDashboard=async function(){
 const statusMsg=document.getElementById("statusMessage");let filter="pending";
 try{const me=await api("/api/me");if(!me.user||me.user.role!=="admin"){location.replace("./admin-login.html");return;}document.getElementById("adminWelcome").textContent="Signed in as "+me.user.email;
 }catch(e){location.replace("./admin-login.html");return;}
 document.getElementById("logoutBtn").onclick=async()=>{try{await api("/api/logout",{method:"POST",body:"{}"});}finally{location.href="./admin-login.html";}};
 async function load(){
  const [overview,list]=await Promise.all([api("/api/admin/overview"),api("/api/admin/users"+(filter==="all"?"":"?status="+filter))]);
  document.getElementById("total").textContent=overview.counts.total||0;document.getElementById("pending").textContent=overview.counts.pending||0;document.getElementById("approved").textContent=overview.counts.approved||0;document.getElementById("rejected").textContent=overview.counts.rejected||0;
  document.getElementById("listTitle").textContent=filter==="all"?"All registrations":filter.charAt(0).toUpperCase()+filter.slice(1)+" registrations";
  const tbody=document.getElementById("usersTable");
  tbody.innerHTML=list.users.length?list.users.map(u=>'<tr><td><strong>'+esc(u.name)+'</strong><br><span class="muted">'+esc(u.email)+'</span></td><td>'+esc(u.phone)+'</td><td><span class="pill">'+esc(u.role)+'</span></td><td>'+esc(u.examType||"—")+' / '+esc(u.stream||"—")+'<br><small>'+esc((u.subjects||[]).join(", "))+'</small></td><td>'+esc(u.plan||"—")+'<br>'+esc(u.boarding||"")+'</td><td>'+new Date(u.createdAt).toLocaleString()+'</td><td>'+(u.status==="pending"?'<button class="action approve" data-id="'+u.id+'" data-status="approved">Approve</button><button class="action reject" data-id="'+u.id+'" data-status="rejected">Reject</button>': '<span class="pill">'+esc(u.status)+'</span> <button class="action" data-id="'+u.id+'" data-status="pending">Reset</button>')+'</td></tr>').join(""):'<tr><td colspan="7">No registrations found.</td></tr>';
  const searchBox=document.getElementById("userSearch");
  if(searchBox){const q=searchBox.value.trim().toLowerCase();tbody.querySelectorAll("tr").forEach(row=>{row.hidden=!!q&&!row.innerText.toLowerCase().includes(q);});}
  tbody.querySelectorAll("button[data-id]").forEach(btn=>btn.onclick=async()=>{if(!confirm("Change this account status to "+btn.dataset.status+"?"))return;try{await api("/api/admin/users/"+btn.dataset.id+"/status",{method:"PATCH",body:JSON.stringify({status:btn.dataset.status})});statusMsg.textContent="Account status updated.";await load();}catch(e){statusMsg.textContent=e.message;}});
  document.getElementById("activityList").innerHTML=(overview.activities||[]).map(a=>'<div class="activity"><strong>'+esc(a.action)+'</strong> · '+new Date(a.created_at).toLocaleString()+'<br><small>'+esc(a.details||"")+'</small></div>').join("")||"No activity recorded yet.";
 }
 const searchBox=document.getElementById("userSearch");
 if(searchBox)searchBox.addEventListener("input",()=>{const q=searchBox.value.trim().toLowerCase();document.querySelectorAll("#usersTable tr").forEach(row=>{row.hidden=!!q&&!row.innerText.toLowerCase().includes(q);});});
 document.querySelectorAll(".tabs button[data-status]").forEach(btn=>btn.onclick=()=>{filter=btn.dataset.status;document.querySelectorAll(".tabs button").forEach(b=>b.classList.remove("active"));btn.classList.add("active");document.getElementById("usersCard").hidden=false;document.getElementById("activityCard").hidden=true;load().catch(e=>statusMsg.textContent=e.message);});
 document.getElementById("activityTab").onclick=()=>{document.querySelectorAll(".tabs button").forEach(b=>b.classList.remove("active"));document.getElementById("activityTab").classList.add("active");document.getElementById("usersCard").hidden=true;document.getElementById("activityCard").hidden=false;};
 await load();
};
window.togglePortalSidebar=function(role){
 const root=document.getElementById(role==="tutor"?"view-tutor-dashboard":"view-student-dashboard");
 if(!root)return;const sidebar=root.querySelector(".dash-sidebar"),button=root.querySelector(".portal-menu-toggle");
 if(!sidebar)return;const open=sidebar.classList.toggle("is-open");
 if(button)button.setAttribute("aria-expanded",String(open));
};
document.addEventListener("click",function(e){
 const side=e.target.closest(".dash-sidebar .side-btn");
 if(side){const root=side.closest(".dashboard-wrapper");if(root){const sidebar=root.querySelector(".dash-sidebar"),button=root.querySelector(".portal-menu-toggle");if(sidebar)sidebar.classList.remove("is-open");if(button)button.setAttribute("aria-expanded","false");}}
});
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
window.handleStudentSignup = async function(e) {
 e.preventDefault();
 const form=e.currentTarget;
 const msg=document.getElementById("inlineRegistrationMessage")||(()=>{const el=document.createElement("div");el.id="inlineRegistrationMessage";el.setAttribute("role","status");el.style.cssText="margin-top:14px;padding:12px;border-radius:10px;font-weight:700";form.appendChild(el);return el;})();
 const btn=form.querySelector('button[type="submit"]');
 const subjects=[...form.querySelectorAll("input[name='signupSub']:checked")].map(x=>x.value);
 if(subjects.length<4){msg.textContent="Please select at least four subjects.";msg.style.background="#fff3d7";return;}
 if(document.getElementById("regPassword").value.length<10){msg.textContent="Please use a password with at least 10 characters.";msg.style.background="#fff3d7";return;}
 btn.disabled=true;msg.textContent="Submitting your registration for administrator review…";msg.style.background="#eef3ff";
 try {
  const result=await api("/api/register",{method:"POST",body:JSON.stringify({
   fullName:document.getElementById("regName").value.trim(),
   email:document.getElementById("regEmail").value.trim(),
   phone:document.getElementById("regPhone").value.trim(),
   password:document.getElementById("regPassword").value,
   role:"student",
   examType:document.getElementById("regExamType").value,
   stream:document.getElementById("regStream").value,
   plan:document.getElementById("regPlan").value,
   boarding:document.getElementById("regBoarding").value,
   subjects
  })});
  msg.textContent="Registration submitted successfully. Your account is PENDING. You cannot sign in or access the student dashboard until the Academy Administrator approves your application.";
  msg.style.background="#e7f7ed";msg.style.color="#17633b";
  form.reset();if(typeof updateSignupSubjects==="function")updateSignupSubjects();
 } catch(err) {
  msg.textContent=err.message;msg.style.background="#fff0f0";msg.style.color="#a32626";
 } finally {btn.disabled=false;}
};
window.handleLogin = async function(e) {
 e.preventDefault();
 const role = typeof currentLoginRole !== "undefined" ? currentLoginRole : "student";
 const hint = document.getElementById("loginRoleHint");
 if (role === "admin") { location.href = "./admin-login.html"; return; }
 try {
  const result = await api("/api/login", {method:"POST", body:JSON.stringify({
   email:document.getElementById("loginIdentifier").value.trim(),
   password:document.getElementById("loginPassword").value
  })});
  const u = result.user;
  if (role !== u.role) throw new Error("This account does not match the selected login type.");
  if (role === "student") {
   currentUser = {role:"student",data:{id:u.id,name:u.name,email:u.email,phone:u.phone,examType:u.examType||"JAMB",stream:u.stream||"Science",plan:u.plan||"",boarding:u.boarding||"Online Session",subjects:u.subjects||[],approved:true,online:true}};
   loadStudentDashboard(); navigateTo("student-dashboard");
  } else {
   currentUser = {role:"tutor",data:{id:u.id,name:u.name,email:u.email,subject:"General",approved:true,online:true}};
   loadTutorDashboard(); navigateTo("tutor-dashboard");
  }
 } catch(err) { alert(err.message); if(hint) hint.textContent=err.message; }
};

const academyOriginalNavigateTo = window.navigateTo;
window.navigateTo = function(viewName) {
 if (viewName === "admin-dashboard") { location.href = "./admin-dashboard.html"; return; }
 if (viewName === "student-dashboard" || viewName === "tutor-dashboard") {
  api("/api/me").then(result => {
   const u = result.user;
   if (!u || u.status !== "approved" || (viewName === "student-dashboard" && u.role !== "student") || (viewName === "tutor-dashboard" && u.role !== "tutor")) {
    currentUser = null;
    alert("Your account must be approved by the Academy Administrator before you can access this dashboard.");
    academyOriginalNavigateTo("login");
    return;
   }
   academyOriginalNavigateTo(viewName);
  }).catch(() => {
   currentUser = null;
   alert("Please sign in with an approved academy account to access the dashboard.");
   academyOriginalNavigateTo("login");
  });
  return;
 }
 return academyOriginalNavigateTo(viewName);
};
document.addEventListener("DOMContentLoaded",function(){
 const requested=new URLSearchParams(window.location.search).get("portal");
 if(requested!=="student"&&requested!=="tutor")return;
 api("/api/me").then(result=>{
  const u=result.user;
  if(!u||u.status!=="approved"||u.role!==requested){location.replace("./"+requested+"-login.html");return;}
  const profile={id:u.id,name:u.name||u.full_name||"Academy member",email:u.email,phone:u.phone,examType:u.examType||u.exam_type||"JAMB",stream:u.stream||"Science",plan:u.plan||"",boarding:u.boarding||"Online Session",subjects:u.subjects||JSON.parse(u.subjects_json||"[]"),approved:true,online:true};
  if(requested==="student"){
   currentUser={role:"student",data:profile};
   loadStudentDashboard();academyOriginalNavigateTo("student-dashboard");
  }else{
   currentUser={role:"tutor",data:{...profile,subject:u.subject||"General"}};
   loadTutorDashboard();academyOriginalNavigateTo("tutor-dashboard");
  }
 }).catch(()=>location.replace("./"+requested+"-login.html"));
});

})();