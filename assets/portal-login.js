(function(){
const API="https://dima-academy-auth.dvoltty.workers.dev";
const role=document.body.dataset.portalRole;
const form=document.getElementById("portalLoginForm");
const message=document.getElementById("loginMessage");
form.addEventListener("submit",async function(event){
 event.preventDefault();
 const button=form.querySelector('button[type="submit"]');button.disabled=true;message.textContent="Verifying your account…";
 try{
  const response=await fetch(API+"/api/login",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:document.getElementById("email").value.trim(),password:document.getElementById("password").value})});
  const data=await response.json().catch(()=>({error:"Unexpected server response"}));
  if(!response.ok)throw new Error(data.error||"Unable to sign in.");
  if(!data.user||data.user.role!==role){await fetch(API+"/api/logout",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:"{}"});throw new Error("This account is not authorized for the selected portal.");}
  location.href="./index.html?portal="+encodeURIComponent(role);
 }catch(error){message.textContent=error.message;button.disabled=false;}
});
})();