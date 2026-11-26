const API_URL="/api";
const ADMIN_PASSWORD="admin123";
document.addEventListener("DOMContentLoaded",()=>{
localStorage.removeItem("citAdminLoggedIn");
setupRoles();
setupBackButtons();
setupStudentLogin();
setupAdminLogin();
});
function setupRoles(){
document.getElementById("studentRole")?.addEventListener("click",()=>showLoginForm("student"));
document.getElementById("adminRole")?.addEventListener("click",()=>showLoginForm("admin"));
}
function showLoginForm(role){
document.getElementById("roleGrid").hidden=true;
document.getElementById("studentLoginWrap").hidden=role!=="student";
document.getElementById("adminLoginWrap").hidden=role!=="admin";
setText("loginTitle",role==="student"?"Student Login":"Admin Login");
setText("loginSubtitle",role==="student"?"Sign in with your registered hostel account.":"Enter the administrator password to continue.");
clearMessage();
setTimeout(()=>document.getElementById(role==="student"?"loginEmail":"adminPassword")?.focus(),80);
}
function setupBackButtons(){
["backFromStudent","backFromAdmin"].forEach(id=>document.getElementById(id)?.addEventListener("click",showRoleSelection));
}
function showRoleSelection(){
document.getElementById("roleGrid").hidden=false;
document.getElementById("studentLoginWrap").hidden=true;
document.getElementById("adminLoginWrap").hidden=true;
setText("loginTitle","Welcome Back");
setText("loginSubtitle","Choose your portal to continue.");
clearMessage();
}
function setupStudentLogin(){
document.getElementById("studentLoginForm")?.addEventListener("submit",async event=>{
event.preventDefault();
const email=document.getElementById("loginEmail").value.trim();
const password=document.getElementById("loginPassword").value;
if(!email||!password){showMessage("Enter both email and password.","error");return;}
try{
const response=await fetch(`${API_URL}/students`);
if(!response.ok)throw new Error("Unable to connect to hostel server.");
const students=await response.json();
const student=students.find(item=>String(item.email||"").trim().toLowerCase()===email.toLowerCase());
if(!student){showMessage("Student record not found. Room is not allocated.","error");return;}
if(String(student.password||"")!==password){showMessage("Incorrect password. Please check your password.","error");return;}
if(!student.roomNumber||!String(student.roomNumber).trim()){showMessage("Room is not allocated to this student.","error");return;}
const roomResponse=await fetch(`${API_URL}/rooms`);
if(!roomResponse.ok)throw new Error("Unable to verify room allocation.");
const rooms=await roomResponse.json();
const room=rooms.find(item=>String(item.roomNumber||"").trim().toLowerCase()===String(student.roomNumber).trim().toLowerCase());
if(!room){showMessage("Room is not allocated. Assigned room was not found.","error");return;}
localStorage.setItem("citStudentId",String(student.id));
localStorage.setItem("citStudentEmail",String(student.email||email));
showMessage("Login successful. Opening student portal...","success");
setTimeout(()=>window.location.href="student.html",250);
}catch(error){console.error(error);showMessage(error.message||"Unable to connect to hostel server.","error");}
});
}
function setupAdminLogin(){
document.getElementById("adminLoginForm")?.addEventListener("submit",event=>{
event.preventDefault();
const password=document.getElementById("adminPassword").value;
if(password!==ADMIN_PASSWORD){showMessage("Incorrect administrator password.","error");return;}
localStorage.setItem("citAdminLoggedIn","true");
showMessage("Password verified. Opening admin portal...","success");
setTimeout(()=>window.location.href="admin.html",250);
});
}
function showMessage(message,type){const el=document.getElementById("loginMessage");if(!el)return;el.textContent=message;el.className=`login-message show ${type}`}
function clearMessage(){const el=document.getElementById("loginMessage");if(el){el.textContent="";el.className="login-message"}}
function setText(id,value){const el=document.getElementById(id);if(el)el.textContent=value}
