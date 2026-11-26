const API_URL="/api";
let students=[];
let rooms=[];
let currentStudent=null;
let currentRoom=null;
let toastTimer=null;
document.addEventListener("DOMContentLoaded",()=>{
applySavedTheme();
setCurrentDate();
setupNavigation();
setupMobileMenu();
setupRefresh();
setupLogin();
setupSettings();
setupComplaints();
setupTopProfile();
setupStudentLogout();
if(localStorage.getItem("citStudentId")){
loadStudentSession();
}else{
showLogin();
}
});

function setupStudentLogout(){
const logout=()=>{localStorage.removeItem("citStudentId");localStorage.removeItem("citStudentEmail");currentStudent=null;currentRoom=null;window.location.href="login.html";};
document.getElementById("studentLogoutButton")?.addEventListener("click",logout);
}
async function loadStudentSession(){
try{
await loadData();
const savedId=Number(localStorage.getItem("citStudentId"));
const student=students.find(item=>Number(item.id)===savedId);
if(!student){
logoutStudent();
return;
}
if(!student.roomNumber||!String(student.roomNumber).trim()){
logoutStudent();
showLogin();
setLoginMessage("Room is not allocated to this student.","error");
return;
}
currentStudent=student;
currentRoom=rooms.find(room=>normalize(room.roomNumber)===normalize(student.roomNumber));
if(!currentRoom){
logoutStudent();
showLogin();
setLoginMessage("Room is not allocated to this student.","error");
return;
}
hideLogin();
renderStudentPortal();
loadComplaints();
}catch(error){
console.error(error);
showLogin();
setLoginMessage("Unable to connect to the hostel server.","error");
}
}
async function loadData(){
const [studentResponse,roomResponse]=await Promise.all([fetch(`${API_URL}/students`),fetch(`${API_URL}/rooms`)]);
if(!studentResponse.ok||!roomResponse.ok){
throw new Error("Unable to load hostel data");
}
students=await studentResponse.json();
rooms=await roomResponse.json();
rooms=rooms.map(room=>({...room,occupied:Number(room.occupied||0),capacity:Number(room.capacity||0)}));
}
async function loginStudent(email,password){
try{
await loadData();
const student=students.find(item=>String(item.email||"").trim().toLowerCase()===email.trim().toLowerCase());
if(!student){
setLoginMessage("Student record not found. Room is not allocated.","error");
return;
}
if(String(student.password||"")!==password){
setLoginMessage("Incorrect password. Please check your password.","error");
return;
}
if(!student.roomNumber||!String(student.roomNumber).trim()){
setLoginMessage("Room is not allocated to this student.","error");
return;
}
const room=rooms.find(item=>normalize(item.roomNumber)===normalize(student.roomNumber));
if(!room){
setLoginMessage("Room is not allocated. Assigned room was not found.","error");
return;
}
currentStudent=student;
currentRoom=room;
localStorage.setItem("citStudentId",String(student.id));
loadComplaints();
localStorage.setItem("citStudentEmail",student.email);
setLoginMessage("Login successful.","success");
setTimeout(()=>{
hideLogin();
renderStudentPortal();
},250);
}catch(error){
console.error(error);
setLoginMessage("Unable to connect to the hostel server.","error");
}
}
function renderStudentPortal(){
if(!currentStudent||!currentRoom)return;
const name=currentStudent.name||"Student";
const room=currentRoom;
const roommates=students.filter(student=>Number(student.id)!==Number(currentStudent.id)&&normalize(student.roomNumber)===normalize(room.roomNumber));
const available=Math.max(room.capacity-room.occupied,0);
const percent=room.capacity?Math.min(Math.round((room.occupied/room.capacity)*100),100):0;
const status=room.capacity>0&&room.occupied>=room.capacity?"FULL":"AVAILABLE";
setText("welcomeStudentName",name);
setText("sidebarStudentName",name);
setText("topStudentName",name);
setText("topStudentRoom",`Room ${room.roomNumber}`);
setText("dashboardRoom",room.roomNumber);
setText("dashboardFloor",`Floor ${room.floor}`);
setText("dashboardRoommates",roommates.length);
setText("dashboardRoomStatus",status);
setText("dashboardDepartment",currentStudent.department||"--");
setText("overviewRoomNumber",room.roomNumber);
setText("overviewFloor",room.floor);
setText("overviewCapacity",`${room.capacity} beds`);
setText("overviewOccupied",`${room.occupied} beds`);
setText("overviewAvailable",`${available} beds`);
setText("overviewPercentage",`${percent}%`);
setWidth("overviewProgress",percent);
setText("dashboardStudentName",name);
setText("dashboardEmail",currentStudent.email||"Email not available");
setText("dashboardProfileDepartment",currentStudent.department||"--");
setText("dashboardPhone",currentStudent.phone||"--");
setText("myRoomNumber",room.roomNumber);
setText("myRoomFloor",`Floor ${room.floor}`);
setText("myRoomStatus",status);
document.getElementById("myRoomStatus")?.classList.toggle("full",status==="FULL");
setText("myRoomOccupiedText",`${room.occupied} / ${room.capacity}`);
setText("myRoomPercentage",`${percent}%`);
setWidth("myRoomProgress",percent);
setText("myRoomAvailable",available);
setText("myRoomCapacity",room.capacity);
setText("roomMetaNumber",room.roomNumber);
setText("roomMetaFloor",room.floor);
setText("roomMetaCapacity",room.capacity);
setText("roomMetaOccupied",room.occupied);
setText("profileName",name);
setText("profileEmail",currentStudent.email||"--");
setText("profileDetailName",name);
setText("profileDetailEmail",currentStudent.email||"--");
setText("profileDetailPhone",currentStudent.phone||"--");
setText("profileDetailDepartment",currentStudent.department||"--");
setText("profileDetailRoom",room.roomNumber);
setText("profileAllocationStatus","ALLOCATED");
setText("complaintStudentName",name);
setText("complaintStudentRoom",`Room ${room.roomNumber}`);
const initial=getInitial(name);
["sidebarAvatar","topAvatar","dashboardAvatar","profileAvatar"].forEach(id=>setText(id,initial));
renderRoommates(roommates);
}
function renderRoommates(list){
const container=document.getElementById("roommatesList");
const empty=document.getElementById("roommatesEmpty");
setText("roommateCount",list.length);
if(!container||!empty)return;
container.innerHTML="";
empty.classList.toggle("show",list.length===0);
list.forEach(student=>{
const item=document.createElement("div");
item.className="roommate-item";
item.innerHTML=`<div class="roommate-avatar">${escapeHtml(getInitial(student.name))}</div><div class="roommate-info"><strong>${escapeHtml(student.name||"Student")}</strong><span>${escapeHtml(student.department||"Department not specified")}</span></div><span class="roommate-tag">ROOMMATE</span>`;
container.appendChild(item);
});
}
function setupLogin(){
const form=document.getElementById("studentSetupForm");
form?.addEventListener("submit",event=>{
event.preventDefault();
const email=document.getElementById("studentLookupEmail").value.trim();
const password=document.getElementById("studentLookupPassword").value;
if(!email||!password){
setLoginMessage("Enter both email and password.","error");
return;
}
loginStudent(email,password);
});
}
function showLogin(){
document.getElementById("studentSetupModal")?.classList.remove("hidden");
document.body.style.overflow="hidden";
}
function hideLogin(){
document.getElementById("studentSetupModal")?.classList.add("hidden");
document.body.style.overflow="";
}
function logoutStudent(){
localStorage.removeItem("citStudentId");
localStorage.removeItem("citStudentEmail");
currentStudent=null;
currentRoom=null;
}
function setLoginMessage(message,type){
const element=document.getElementById("setupMessage");
if(!element)return;
element.textContent=message;
element.className=`setup-message show ${type}`;
}
function setupNavigation(){
document.querySelectorAll(".nav-link,.view-link,.notification-button").forEach(link=>{
link.addEventListener("click",event=>{
event.preventDefault();
const section=link.dataset.section;
if(section)showSection(section);
});
});
}
function showSection(section){
document.querySelectorAll(".page-section").forEach(item=>item.classList.remove("active"));
document.querySelectorAll(".nav-link").forEach(item=>item.classList.toggle("active",item.dataset.section===section));
document.getElementById(section)?.classList.add("active");
const titles={dashboard:"Dashboard",room:"My Room",profile:"My Profile",complaints:"Complaints",notifications:"Notifications",settings:"Settings"};
setText("pageTitle",titles[section]||"Dashboard");
closeMobileMenu();
window.location.hash=section;
}
function setupMobileMenu(){
const button=document.getElementById("mobileMenuButton");
const sidebar=document.getElementById("sidebar");
const overlay=document.getElementById("sidebarOverlay");
button?.addEventListener("click",()=>{
sidebar?.classList.toggle("mobile-open");
overlay?.classList.toggle("active");
});
overlay?.addEventListener("click",closeMobileMenu);
}
function closeMobileMenu(){
document.getElementById("sidebar")?.classList.remove("mobile-open");
document.getElementById("sidebarOverlay")?.classList.remove("active");
}
function setupRefresh(){
document.getElementById("refreshButton")?.addEventListener("click",async()=>{
const button=document.getElementById("refreshButton");
if(button)button.disabled=true;
try{
await loadData();
if(currentStudent){
const fresh=students.find(item=>Number(item.id)===Number(currentStudent.id));
if(!fresh||!fresh.roomNumber){
logoutStudent();
showLogin();
setLoginMessage("Room is not allocated to this student.","error");
return;
}
const freshRoom=rooms.find(room=>normalize(room.roomNumber)===normalize(fresh.roomNumber));
if(!freshRoom){
logoutStudent();
showLogin();
setLoginMessage("Room is not allocated. Assigned room was not found.","error");
return;
}
currentStudent=fresh;
currentRoom=freshRoom;
renderStudentPortal();
showToast("Updated","Your hostel information is up to date.");
}
}catch(error){
showToast("Refresh Failed","Unable to refresh hostel data.","error");
}finally{
if(button)button.disabled=false;
}
});
}
function setupSettings(){
const notification=document.getElementById("notificationSetting");
const theme=document.getElementById("themeSetting");
const savedNotification=localStorage.getItem("citStudentNotifications");
if(savedNotification!==null&&notification)notification.checked=savedNotification==="true";
if(notification){
notification.addEventListener("change",()=>{
localStorage.setItem("citStudentNotifications",String(notification.checked));
showToast("Settings Saved",notification.checked?"Notifications enabled.":"Notifications disabled.");
});
}
if(theme){
theme.checked=document.body.classList.contains("light");
theme.addEventListener("change",()=>{
setTheme(theme.checked?"light":"dark");
showToast("Theme Changed",theme.checked?"Light mode enabled.":"Dark mode enabled.");
});
}
}
function applySavedTheme(){
const theme=localStorage.getItem("citStudentTheme")||"dark";
setTheme(theme,false);
}
function setTheme(theme,updateControl=true){
document.body.classList.toggle("light",theme==="light");
localStorage.setItem("citStudentTheme",theme);
const control=document.getElementById("themeSetting");
if(control&&updateControl)control.checked=theme==="light";
}
function setCurrentDate(){
setText("currentDate",new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}));
}
function setText(id,value){
const element=document.getElementById(id);
if(element)element.textContent=value;
}
function setWidth(id,value){
const element=document.getElementById(id);
if(element)element.style.width=`${value}%`;
}
function normalize(value){
return String(value??"").trim().toLowerCase();
}
function getInitial(name){
return String(name||"Student").trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>word[0].toUpperCase()).join("")||"S";
}
function escapeHtml(value){
return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}
function showToast(title,message,type="success"){
const toast=document.getElementById("toast");
if(!toast)return;
setText("toastTitle",title);
setText("toastMessage",message);
const icon=toast.querySelector(".toast-icon");
if(icon){
icon.textContent=type==="error"?"!":"✓";
icon.style.color=type==="error"?"#ff7187":"#35d39a";
}
toast.classList.add("show");
clearTimeout(toastTimer);
toastTimer=setTimeout(()=>toast.classList.remove("show"),3200);
}
window.addEventListener("hashchange",()=>{
const section=window.location.hash.replace("#","");
if(section&&document.getElementById(section)&&currentStudent)showSection(section);
});

let complaints=[];
function getComplaintStorageKey(){
return currentStudent?`citHostelComplaints_${currentStudent.id}`:"citHostelComplaints";
}
function loadComplaints(){
try{
complaints=JSON.parse(localStorage.getItem(getComplaintStorageKey())||"[]");
if(!Array.isArray(complaints))complaints=[];
}catch(error){
complaints=[];
}
renderComplaints();
}
function saveComplaints(){
localStorage.setItem(getComplaintStorageKey(),JSON.stringify(complaints));
}
function renderComplaints(){
const list=document.getElementById("complaintList");
const empty=document.getElementById("complaintEmpty");
const count=document.getElementById("complaintCount");
if(!list||!empty)return;
if(count)count.textContent=complaints.length;
list.innerHTML="";
empty.classList.toggle("show",complaints.length===0);
complaints.forEach(item=>{
const card=document.createElement("div");
card.className="complaint-item";
card.innerHTML=`<div class="complaint-item-top"><div><h3>${escapeHtml(item.subject)}</h3><span class="complaint-category">${escapeHtml(item.category)}</span></div><span class="complaint-status">${escapeHtml(item.status)}</span></div><p>${escapeHtml(item.description)}</p><span class="complaint-date">${escapeHtml(item.date)}</span>`;
list.appendChild(card);
});
}
function setupComplaints(){
const form=document.getElementById("complaintForm");
const button=document.getElementById("newComplaintButton");
button?.addEventListener("click",()=>{
document.getElementById("complaintSubject")?.focus();
document.getElementById("complaintForm")?.scrollIntoView({behavior:"smooth",block:"center"});
});
form?.addEventListener("submit",event=>{
event.preventDefault();
if(!currentStudent||!currentRoom){
showToast("Access Denied","A valid student account and room allocation are required.","error");
return;
}
const category=document.getElementById("complaintCategory").value;
const subject=document.getElementById("complaintSubject").value.trim();
const description=document.getElementById("complaintDescription").value.trim();
if(!category||!subject||!description){
showToast("Missing Details","Please complete the complaint form.","error");
return;
}
complaints.unshift({
id:Date.now(),
studentId:currentStudent.id,
studentName:currentStudent.name,
email:currentStudent.email,
roomNumber:currentRoom.roomNumber,
category,
subject,
description,
status:"PENDING",
date:new Date().toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})
});
saveComplaints();
renderComplaints();
form.reset();
showToast("Complaint Submitted","Your complaint has been saved as pending.");
});
}
function setupTopProfile(){
document.getElementById("topProfileButton")?.addEventListener("click",()=>{
if(currentStudent)showSection("profile");
});
}
