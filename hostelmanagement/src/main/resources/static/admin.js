
function loadAdminNotifications(){
const list=document.getElementById("adminNotificationList");
const empty=document.getElementById("adminNotificationEmpty");
const total=document.getElementById("adminNotificationTotal");
if(!list||!empty)return;
let complaints=getAllAdminComplaints();
const notifications=complaints.map(item=>({
id:item.id||Date.now(),
title:"New Complaint Raised",
message:`${item.studentName||"A student"} raised "${item.subject||"a complaint"}" for Room ${item.roomNumber||"--"}.`,
date:item.date||"Unknown date"
}));
notifications.sort((a,b)=>Number(b.id||0)-Number(a.id||0));
if(total)total.textContent=notifications.length;
list.innerHTML="";
empty.classList.toggle("show",notifications.length===0);
notifications.forEach(item=>{
const card=document.createElement("div");
card.className="admin-notification-item";
card.innerHTML=`<div class="admin-notification-icon">⚠</div><div class="admin-notification-info"><h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.message)}</p><span class="admin-notification-date">${escapeHtml(item.date)}</span></div>`;
list.appendChild(card);
});
}
function getAllAdminComplaints(){
let all=[];
for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i);
if(key&&key.startsWith("citHostelComplaints_")){
try{const items=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(items))all.push(...items);}catch(error){}
}
}
all.sort((a,b)=>Number(b.id||0)-Number(a.id||0));
return all;
}
function updateAdminReports(){
const totalRooms=rooms.length;
const capacity=rooms.reduce((sum,r)=>sum+Number(r.capacity||0),0);
const occupied=rooms.reduce((sum,r)=>sum+Number(r.occupied||0),0);
const available=Math.max(capacity-occupied,0);
const rate=capacity?Math.round(occupied/capacity*100):0;
setText("reportTotalRooms",totalRooms);
setText("reportCapacity",capacity);
setText("reportOccupied",occupied);
setText("reportAvailable",available);
setText("reportStudents",students.length);
setText("reportRate",`${rate}%`);
const roomRows=document.getElementById("roomReportRows");
if(roomRows){
roomRows.innerHTML="";
const sorted=[...rooms].sort((a,b)=>String(a.roomNumber).localeCompare(String(b.roomNumber),undefined,{numeric:true}));
sorted.forEach(room=>{
const p=room.capacity?Math.round(room.occupied/room.capacity*100):0;
const row=document.createElement("div");
row.className="report-row";
row.innerHTML=`<div class="report-row-main"><strong>Room ${escapeHtml(room.roomNumber)}</strong><span>Floor ${escapeHtml(room.floor)} · ${room.occupied}/${room.capacity} occupied</span></div><div class="report-row-bar"><span style="width:${p}%"></span></div><span class="report-row-value">${p}%</span>`;
roomRows.appendChild(row);
});
if(!sorted.length)roomRows.innerHTML='<div class="report-row"><div class="report-row-main"><span>No rooms available.</span></div></div>';
}
const floorRows=document.getElementById("floorReportRows");
if(floorRows){
floorRows.innerHTML="";
const floors={};
rooms.forEach(room=>{
const key=String(room.floor||"Unknown");
if(!floors[key])floors[key]={capacity:0,occupied:0,rooms:0};
floors[key].capacity+=Number(room.capacity||0);
floors[key].occupied+=Number(room.occupied||0);
floors[key].rooms++;
});
Object.keys(floors).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).forEach(floor=>{
const data=floors[floor];
const p=data.capacity?Math.round(data.occupied/data.capacity*100):0;
const row=document.createElement("div");
row.className="report-row";
row.innerHTML=`<div class="report-row-main"><strong>Floor ${escapeHtml(floor)}</strong><span>${data.rooms} rooms · ${data.occupied}/${data.capacity} occupied</span></div><div class="report-row-bar"><span style="width:${p}%"></span></div><span class="report-row-value">${p}%</span>`;
floorRows.appendChild(row);
});
if(!Object.keys(floors).length)floorRows.innerHTML='<div class="report-row"><div class="report-row-main"><span>No floor data available.</span></div></div>';
}
}
function updateStudentPortalInfo(){
setText("portalRegisteredStudents",students.length);
const allocated=students.filter(s=>s.roomNumber&&String(s.roomNumber).trim()&&rooms.some(r=>normalize(r.roomNumber)===normalize(s.roomNumber))).length;
setText("portalAllocatedStudents",allocated);
setText("portalUnallocatedStudents",Math.max(students.length-allocated,0));
}
function setupAdminExtraModules(){
document.getElementById("refreshNotificationsButton")?.addEventListener("click",()=>{loadAdminNotifications();showToast("Notifications Updated","Latest hostel activity is displayed.");});
document.getElementById("refreshReportsButton")?.addEventListener("click",()=>{updateAdminReports();showToast("Reports Updated","Report values were recalculated from the database.");});
document.getElementById("openStudentLoginButton")?.addEventListener("click",()=>{window.location.href="login.html";});
}

const API_URL="/api";
const ADMIN_PASSWORD="admin123";
let adminComplaintTimer=null;
let rooms=[];
let students=[];
let selectedRoomId=null;
let deleteRoomId=null;
let toastTimer=null;
document.addEventListener("DOMContentLoaded",()=>{
setupAdminAuth();
if(!localStorage.getItem("citAdminLoggedIn")){showAdminAuth();return;}
initializeAdminPortal();
});

function setupAdminAuth(){
const form=document.getElementById("adminAuthForm");
form?.addEventListener("submit",event=>{
event.preventDefault();
const password=document.getElementById("adminAuthPassword")?.value||"";
const error=document.getElementById("adminAuthError");
if(password!==ADMIN_PASSWORD){
if(error){error.textContent="Incorrect administrator password.";error.classList.add("show");}
return;
}
localStorage.setItem("citAdminLoggedIn","true");
if(error)error.classList.remove("show");
hideAdminAuth();
initializeAdminPortal();
});
}
function initializeAdminPortal(){
setCurrentDate();
setupNavigation();
setupRoomForm();
setupStudentForm();
setupEditRoomForm();
setupMobileMenu();
setupDeleteConfirmation();
setupFilters();
setupTopActions();
setupSettings();
setupAdminComplaints();
setupAdminLogout();
setupAdminExtraModules();
loadDashboard();
loadAdminComplaints();
loadAdminNotifications();
if(!adminComplaintTimer)adminComplaintTimer=setInterval(loadAdminComplaints,2000);
}
function showAdminAuth(){
document.getElementById("adminAuthModal")?.classList.add("show");
document.body.style.overflow="hidden";
setTimeout(()=>document.getElementById("adminAuthPassword")?.focus(),100);
}
function hideAdminAuth(){
document.getElementById("adminAuthModal")?.classList.remove("show");
document.body.style.overflow="";
}
function setupAdminLogout(){
const logout=()=>{localStorage.removeItem("citAdminLoggedIn");if(adminComplaintTimer)clearInterval(adminComplaintTimer);window.location.href="login.html";};
document.getElementById("sidebarLogoutButton")?.addEventListener("click",logout);
document.getElementById("topProfileButton")?.addEventListener("click",logout);
}
function loadAdminComplaints(){
const list=document.getElementById("adminComplaintList");
const empty=document.getElementById("adminComplaintEmpty");
const total=document.getElementById("adminComplaintTotal");
const badge=document.getElementById("complaintBadge");
if(!list||!empty)return;
let all=[];
for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i);
if(key&&key.startsWith("citHostelComplaints_")){
try{const items=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(items))all.push(...items);}catch(error){console.error(error);}
}
}
all.sort((a,b)=>Number(b.id||0)-Number(a.id||0));
if(total)total.textContent=all.length;
if(badge){badge.textContent=all.length;badge.hidden=all.length===0;}
list.innerHTML="";
empty.style.display=all.length?"none":"block";
all.forEach(item=>{
const card=document.createElement("div");
card.className="admin-complaint-item";
card.innerHTML=`<div class="admin-complaint-top"><div><h4>${escapeHtml(item.subject||"Untitled complaint")}</h4><span class="admin-complaint-meta">${escapeHtml(item.category||"OTHER")}</span><div class="admin-complaint-student">Student: ${escapeHtml(item.studentName||"Registered student")} · Room ${escapeHtml(item.roomNumber||"--")} · ${escapeHtml(item.email||"")}</div></div><span class="admin-complaint-status">${escapeHtml(item.status||"PENDING")}</span></div><p>${escapeHtml(item.description||"")}</p><span class="admin-complaint-date">Raised: ${escapeHtml(item.date||"Unknown date")}</span>`;
list.appendChild(card);
});
}
function setupAdminComplaints(){
document.getElementById("refreshComplaintsButton")?.addEventListener("click",()=>{loadAdminComplaints();showToast("Complaints Updated","Latest student complaints are displayed.");});
}
async function loadDashboard(){
try{
await Promise.all([loadRooms(),loadStudents()]);
updateDashboardStats();
populateFloorFilter();
filterRooms();
refreshSelectedRoom();
updateAdminReports();
updateStudentPortalInfo();
loadAdminNotifications();
}catch(error){
console.error(error);
showToast("Connection Error","Unable to connect to the hostel server.","error");
}
}
async function loadRooms(){
const response=await fetch(`${API_URL}/rooms`);
if(!response.ok)throw new Error("Unable to load rooms");
rooms=await response.json();
rooms=rooms.map(room=>({...room,occupied:Number(room.occupied||0),capacity:Number(room.capacity||0)}));
}
async function loadStudents(){
const response=await fetch(`${API_URL}/students`);
if(!response.ok)throw new Error("Unable to load students");
students=await response.json();
renderStudents(students);
}
function updateDashboardStats(){
const totalRooms=rooms.length;
const occupied=rooms.reduce((sum,room)=>sum+room.occupied,0);
const capacity=rooms.reduce((sum,room)=>sum+room.capacity,0);
const available=Math.max(capacity-occupied,0);
const rate=capacity?Math.round(occupied/capacity*100):0;
setText("totalRooms",totalRooms);
setText("occupiedBeds",occupied);
setText("availableBeds",available);
setText("occupancyRate",`${rate}%`);
setText("capacityOccupied",occupied);
setText("capacityAvailable",available);
setText("capacityTotal",capacity);
setText("capacityPercentage",`${rate}%`);
setText("studentTotal",students.length);
const progress=document.getElementById("occupancyProgress");
if(progress)progress.style.width=`${rate}%`;
const ring=document.getElementById("capacityRing");
if(ring)ring.style.background=`conic-gradient(#4f8cff 0deg ${rate*3.6}deg,rgba(255,255,255,.06) ${rate*3.6}deg 360deg)`;
}
function getRoomStatus(room){
return room.capacity>0&&room.occupied>=room.capacity?"FULL":"AVAILABLE";
}
function filterRooms(){
const search=(document.getElementById("roomSearch")?.value||"").trim().toLowerCase();
const floor=document.getElementById("floorFilter")?.value||"all";
const status=document.getElementById("statusFilter")?.value||"all";
const filtered=rooms.filter(room=>{
const matchesSearch=String(room.roomNumber||"").toLowerCase().includes(search);
const matchesFloor=floor==="all"||String(room.floor)===String(floor);
const matchesStatus=status==="all"||getRoomStatus(room)===status;
return matchesSearch&&matchesFloor&&matchesStatus;
});
renderRooms(filtered);
}
function renderRooms(list){
const grid=document.getElementById("roomGrid");
const empty=document.getElementById("roomsEmpty");
const count=document.getElementById("roomCount");
if(!grid||!empty||!count)return;
grid.innerHTML="";
count.textContent=`${list.length} ${list.length===1?"room":"rooms"}`;
empty.classList.toggle("show",list.length===0);
list.forEach(room=>{
const occupied=room.occupied;
const capacity=room.capacity;
const remaining=Math.max(capacity-occupied,0);
const percent=capacity?Math.min(occupied/capacity*100,100):0;
const full=getRoomStatus(room)==="FULL";
const card=document.createElement("div");
card.className=`room-card ${full?"full ":""}${Number(selectedRoomId)===Number(room.id)?"selected":""}`;
card.dataset.roomId=room.id;
card.innerHTML=`<div class="room-top"><div><div class="room-number">ROOM ${escapeHtml(room.roomNumber)}</div><div class="room-floor">Floor ${escapeHtml(room.floor)}</div></div><span class="room-status ${full?"full":"available"}">${full?"FULL":"AVAILABLE"}</span></div><div class="room-occupancy"><strong>${occupied}</strong><span>/ ${capacity} beds</span></div><div class="room-progress"><div class="room-progress-bar" style="width:${percent}%"></div></div><div class="room-bottom"><span>${remaining} ${remaining===1?"bed":"beds"} left</span><strong>View →</strong></div>`;
card.addEventListener("click",()=>showRoomDetails(room.id));
grid.appendChild(card);
});
}
function showRoomDetails(roomId){
const room=rooms.find(item=>Number(item.id)===Number(roomId));
const panel=document.getElementById("roomDetails");
if(!room||!panel)return;
selectedRoomId=room.id;
const roomStudents=students.filter(student=>normalize(student.roomNumber)===normalize(room.roomNumber));
const status=getRoomStatus(room);
const remaining=Math.max(room.capacity-room.occupied,0);
const percent=room.capacity?Math.round(room.occupied/room.capacity*100):0;
panel.innerHTML=`<div class="room-detail-header"><div class="detail-title-row"><div><h3>Room ${escapeHtml(room.roomNumber)}</h3><div class="detail-floor">Floor ${escapeHtml(room.floor)}</div></div><span class="detail-status ${status==="FULL"?"full":"available"}">${status}</span></div><div class="detail-stats"><div class="detail-stat"><strong>${room.capacity}</strong><span>CAPACITY</span></div><div class="detail-stat"><strong>${room.occupied}</strong><span>OCCUPIED</span></div><div class="detail-stat"><strong>${remaining}</strong><span>REMAINING</span></div></div><div class="room-progress"><div class="room-progress-bar" style="width:${percent}%"></div></div></div><div class="students-heading"><h4>Students in this Room</h4><span>${roomStudents.length} ${roomStudents.length===1?"student":"students"}</span></div><div class="room-students">${renderRoomStudents(roomStudents)}</div><div class="detail-actions"><button class="allocate-button" onclick="openStudentForm('${escapeAttribute(room.roomNumber)}')" ${status==="FULL"?"disabled":""}>+ Allocate Student</button><button class="edit-button" onclick="editRoom(${room.id})">Edit Room</button><button class="delete-room-button" onclick="openDeleteModal(${room.id})">Delete Room</button></div>`;
document.querySelectorAll(".room-card").forEach(card=>card.classList.toggle("selected",Number(card.dataset.roomId)===Number(roomId)));
}
function renderRoomStudents(list){
if(!list.length)return`<div class="no-room-students">No students are currently assigned to this room.</div>`;
return list.map(student=>`<div class="room-student"><div class="student-avatar">${escapeHtml(getInitial(student.name))}</div><div class="room-student-info"><strong>${escapeHtml(student.name)}</strong><span>${escapeHtml(student.department||"Department not specified")}</span></div><button class="student-remove" title="Remove Student" onclick="deleteStudent(${student.id},event)">×</button></div>`).join("");
}
function renderStudents(list){
const container=document.getElementById("studentList");
const empty=document.getElementById("studentsEmpty");
if(!container||!empty)return;
container.innerHTML="";
empty.classList.toggle("show",list.length===0);
list.forEach(student=>{
const assigned=!!rooms.find(room=>normalize(room.roomNumber)===normalize(student.roomNumber));
const row=document.createElement("div");
row.className="student-row";
row.innerHTML=`<div class="student-cell student-main"><div class="student-avatar">${escapeHtml(getInitial(student.name))}</div><div><strong>${escapeHtml(student.name)}</strong><span>${escapeHtml(student.email||"No email")}</span></div></div><div class="student-cell">${escapeHtml(student.department||"Not specified")}</div><div class="student-cell"><span class="room-pill">${escapeHtml(student.roomNumber||"Unassigned")}</span></div><div class="student-cell">${escapeHtml(student.phone||"Not available")}</div><div class="student-cell"><span class="active-pill">${assigned?"ALLOCATED":"UNASSIGNED"}</span></div><div class="student-cell"><button class="table-delete" onclick="deleteStudent(${student.id},event)">Delete</button></div>`;
container.appendChild(row);
});
}
function populateFloorFilter(){
const select=document.getElementById("floorFilter");
if(!select)return;
const current=select.value;
const floors=[...new Set(rooms.map(room=>String(room.floor||"")).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
select.innerHTML=`<option value="all">All Floors</option>`;
floors.forEach(floor=>{
const option=document.createElement("option");
option.value=floor;
option.textContent=`Floor ${floor}`;
select.appendChild(option);
});
if(floors.includes(current))select.value=current;
}
function setupFilters(){
document.getElementById("roomSearch")?.addEventListener("input",filterRooms);
document.getElementById("floorFilter")?.addEventListener("change",filterRooms);
document.getElementById("statusFilter")?.addEventListener("change",filterRooms);
}
function setupRoomForm(){
document.getElementById("roomForm")?.addEventListener("submit",async event=>{
event.preventDefault();
const roomNumber=document.getElementById("roomNumber").value.trim();
const floor=document.getElementById("floor").value.trim();
const capacity=Number(document.getElementById("capacity").value);
if(!roomNumber||!floor||!Number.isInteger(capacity)||capacity<=0){showToast("Invalid Details","Enter a valid room number, floor and capacity.","error");return;}
if(rooms.some(room=>normalize(room.roomNumber)===normalize(roomNumber))){showToast("Room Exists",`Room ${roomNumber} already exists.`,"error");return;}
try{
const response=await fetch(`${API_URL}/rooms`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({roomNumber,floor,capacity,occupied:0,status:"AVAILABLE"})});
if(!response.ok)throw new Error(await response.text());
document.getElementById("roomForm").reset();
closeRoomForm();
selectedRoomId=null;
await loadDashboard();
showToast("Room Added",`Room ${roomNumber} was added successfully.`);
}catch(error){console.error(error);showToast("Error",error.message||"Unable to add the room.","error");}
});
}
function openRoomForm(){
document.getElementById("roomForm")?.reset();
document.getElementById("roomModal")?.classList.add("show");
document.body.style.overflow="hidden";
setTimeout(()=>document.getElementById("roomNumber")?.focus(),100);
}
function closeRoomForm(){document.getElementById("roomModal")?.classList.remove("show");restoreBodyScroll();}
function setupStudentForm(){
document.getElementById("studentForm")?.addEventListener("submit",async event=>{
event.preventDefault();
const roomNumber=document.getElementById("allocationRoom").value;
const room=rooms.find(item=>normalize(item.roomNumber)===normalize(roomNumber));
const name=document.getElementById("studentName").value.trim();
const email=document.getElementById("studentEmail").value.trim();
const phone=document.getElementById("studentPhone").value.trim();
const password=document.getElementById("studentPassword").value;
const department=document.getElementById("studentDepartment").value.trim();
if(!name||!email||!phone||!password||!department){showToast("Invalid Details","Please complete all student fields.","error");return;}
if(!room){showToast("Room Error","Selected room could not be found.","error");return;}
if(room.occupied>=room.capacity){showToast("Room Full","This room has no available beds.","error");return;}
if(students.some(student=>String(student.email||"").toLowerCase()===email.toLowerCase())){showToast("Student Exists","A student with this email already exists.","error");return;}
try{
const response=await fetch(`${API_URL}/students`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,email,phone,password,department,roomNumber:room.roomNumber})});
if(!response.ok)throw new Error(await response.text());
document.getElementById("studentForm").reset();
closeStudentForm();
await loadDashboard();
const updated=rooms.find(item=>normalize(item.roomNumber)===normalize(room.roomNumber));
if(updated)showRoomDetails(updated.id);
showToast("Student Allocated",`${name} was assigned to Room ${room.roomNumber}.`);
}catch(error){console.error(error);showToast("Error",error.message||"Unable to allocate the student.","error");}
});
}
function openStudentForm(roomNumber){
const room=rooms.find(item=>normalize(item.roomNumber)===normalize(roomNumber));
if(!room)return;
if(room.occupied>=room.capacity){showToast("Room Full","This room has no available beds.","error");return;}
document.getElementById("studentForm")?.reset();
document.getElementById("allocationRoom").value=room.roomNumber;
document.getElementById("studentModal")?.classList.add("show");
document.body.style.overflow="hidden";
setTimeout(()=>document.getElementById("studentName")?.focus(),100);
}
function closeStudentForm(){document.getElementById("studentModal")?.classList.remove("show");restoreBodyScroll();}
function setupEditRoomForm(){
document.getElementById("editRoomForm")?.addEventListener("submit",async event=>{
event.preventDefault();
const id=Number(document.getElementById("editRoomId").value);
const room=rooms.find(item=>Number(item.id)===id);
const roomNumber=document.getElementById("editRoomNumber").value.trim();
const floor=document.getElementById("editFloor").value.trim();
const capacity=Number(document.getElementById("editCapacity").value);
if(!room||!roomNumber||!floor||!Number.isInteger(capacity)||capacity<=0){showToast("Invalid Details","Enter valid room information.","error");return;}
if(capacity<room.occupied){showToast("Invalid Capacity",`Capacity cannot be less than occupied beds: ${room.occupied}.`,"error");return;}
if(rooms.some(item=>Number(item.id)!==id&&normalize(item.roomNumber)===normalize(roomNumber))){showToast("Room Exists",`Room ${roomNumber} already exists.`,"error");return;}
try{
const response=await fetch(`${API_URL}/rooms/${id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({roomNumber,floor,capacity})});
if(!response.ok)throw new Error(await response.text());
closeEditRoomForm();
await loadDashboard();
const updated=rooms.find(item=>Number(item.id)===id);
if(updated)showRoomDetails(updated.id);
showToast("Room Updated",`Room ${roomNumber} was updated successfully.`);
}catch(error){console.error(error);showToast("Error",error.message||"Unable to update the room.","error");}
});
}
function editRoom(roomId){
const room=rooms.find(item=>Number(item.id)===Number(roomId));
if(!room)return;
document.getElementById("editRoomId").value=room.id;
document.getElementById("editRoomNumber").value=room.roomNumber;
document.getElementById("editFloor").value=room.floor;
document.getElementById("editCapacity").value=room.capacity;
setText("editRoomOccupied",room.occupied);
setText("editRoomRemaining",Math.max(room.capacity-room.occupied,0));
document.getElementById("editRoomModal")?.classList.add("show");
document.body.style.overflow="hidden";
}
function closeEditRoomForm(){document.getElementById("editRoomModal")?.classList.remove("show");restoreBodyScroll();}
function deleteStudent(studentId,event){
if(event)event.stopPropagation();
const student=students.find(item=>Number(item.id)===Number(studentId));
if(!student)return;
if(!confirm(`Remove ${student.name} from the hostel?`))return;
fetch(`${API_URL}/students/${studentId}`,{method:"DELETE"}).then(async response=>{
if(!response.ok)throw new Error(await response.text());
const roomNumber=student.roomNumber;
await loadDashboard();
const room=rooms.find(item=>normalize(item.roomNumber)===normalize(roomNumber));
if(room)showRoomDetails(room.id);
showToast("Student Removed",`${student.name} was removed from Room ${roomNumber}.`);
}).catch(error=>{console.error(error);showToast("Error",error.message||"Unable to remove the student.","error");});
}
function openDeleteModal(roomId){
const room=rooms.find(item=>Number(item.id)===Number(roomId));
if(!room)return;
if(room.occupied>0){showToast("Room Not Empty",`Remove all ${room.occupied} assigned student(s) before deleting this room.`,"error");return;}
deleteRoomId=room.id;
setText("deleteRoomMessage",`Room ${room.roomNumber} is empty. Are you sure you want to permanently delete it?`);
document.getElementById("deleteModal")?.classList.add("show");
document.body.style.overflow="hidden";
}
function closeDeleteModal(){document.getElementById("deleteModal")?.classList.remove("show");deleteRoomId=null;restoreBodyScroll();}
function setupDeleteConfirmation(){
document.getElementById("confirmDeleteButton")?.addEventListener("click",async()=>{
if(!deleteRoomId)return;
const room=rooms.find(item=>Number(item.id)===Number(deleteRoomId));
if(!room){closeDeleteModal();return;}
if(room.occupied>0){closeDeleteModal();showToast("Room Not Empty","Remove all students before deleting the room.","error");return;}
try{
const response=await fetch(`${API_URL}/rooms/${deleteRoomId}`,{method:"DELETE"});
if(!response.ok)throw new Error(await response.text());
const number=room.roomNumber;
selectedRoomId=null;
closeDeleteModal();
await loadDashboard();
showToast("Room Deleted",`Room ${number} was deleted successfully.`);
}catch(error){console.error(error);closeDeleteModal();showToast("Error",error.message||"Unable to delete the room.","error");}
});
}
function refreshSelectedRoom(){
if(selectedRoomId!==null){
const room=rooms.find(item=>Number(item.id)===Number(selectedRoomId));
if(room)showRoomDetails(room.id);else selectedRoomId=null;
}
}
function setupNavigation(){
document.querySelectorAll(".nav-link,[data-section].view-link,.notification-button").forEach(link=>{
link.addEventListener("click",event=>{
event.preventDefault();
const section=link.dataset.section;
if(!section)return;
showSection(section);
});
});
}
function showSection(section){
document.querySelectorAll(".page-section").forEach(item=>item.classList.remove("active"));
document.querySelectorAll(".nav-link").forEach(item=>item.classList.toggle("active",item.dataset.section===section));
const target=document.getElementById(section);
if(target)target.classList.add("active");
const titles={dashboard:"Dashboard",rooms:"Room Management",students:"Student Directory",complaints:"Complaints",notifications:"Notifications",reports:"Reports",settings:"Settings"};
setText("pageTitle",titles[section]||"Dashboard");
closeMobileMenu();
if(section==="rooms")filterRooms();
}
function setupMobileMenu(){
const button=document.getElementById("mobileMenuButton");
const sidebar=document.getElementById("sidebar");
const overlay=document.getElementById("sidebarOverlay");
button?.addEventListener("click",()=>{sidebar?.classList.toggle("mobile-open");overlay?.classList.toggle("active");});
overlay?.addEventListener("click",closeMobileMenu);
}
function closeMobileMenu(){document.getElementById("sidebar")?.classList.remove("mobile-open");document.getElementById("sidebarOverlay")?.classList.remove("active");}
function setupTopActions(){
document.getElementById("topSearchButton")?.addEventListener("click",()=>showSection("rooms"));
}
function setupSettings(){
const notification=document.getElementById("notificationSetting");
const theme=document.getElementById("themeSetting");
const savedNotification=localStorage.getItem("citAdminNotifications");
if(savedNotification!==null&&notification)notification.checked=savedNotification==="true";
notification?.addEventListener("change",()=>{localStorage.setItem("citAdminNotifications",String(notification.checked));showToast("Settings Saved",notification.checked?"Admin alerts enabled.":"Admin alerts disabled.");});
const savedTheme=localStorage.getItem("citAdminTheme")||"dark";
applyAdminTheme(savedTheme);
theme?.addEventListener("change",()=>{const value=theme.checked?"light":"dark";applyAdminTheme(value);showToast("Theme Changed",theme.checked?"Light mode enabled.":"Dark mode enabled.");});
}
function applyAdminTheme(theme){
document.body.classList.toggle("light",theme==="light");
localStorage.setItem("citAdminTheme",theme);
const control=document.getElementById("themeSetting");
if(control)control.checked=theme==="light";
}
function setCurrentDate(){
setText("currentDate",new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}));
}
function restoreBodyScroll(){
if(!document.querySelector(".modal.show"))document.body.style.overflow="";
}
function showToast(title,message,type="success"){
const toast=document.getElementById("toast");
const titleEl=document.getElementById("toastTitle");
const messageEl=document.getElementById("toastMessage");
const icon=toast?.querySelector(".toast-icon");
if(!toast)return;
if(titleEl)titleEl.textContent=title;
if(messageEl)messageEl.textContent=message;
if(icon){icon.textContent=type==="error"?"!":"✓";icon.style.color=type==="error"?"#ff7187":"#35d39a";}
toast.classList.add("show");
clearTimeout(toastTimer);
toastTimer=setTimeout(()=>toast.classList.remove("show"),3500);
}
function setText(id,value){const element=document.getElementById(id);if(element)element.textContent=value;}
function normalize(value){return String(value??"").trim().toLowerCase();}
function getInitial(name){if(!name)return"?";return String(name).trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>word[0].toUpperCase()).join("")||"?";}
function escapeHtml(value){return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");}
function escapeAttribute(value){return escapeHtml(value).replace(/`/g,"&#096;");}
document.addEventListener("keydown",event=>{
if(event.key==="Escape"){closeRoomForm();closeStudentForm();closeEditRoomForm();closeDeleteModal();closeMobileMenu();}
});
window.loadDashboard=loadDashboard;
window.openRoomForm=openRoomForm;
window.closeRoomForm=closeRoomForm;
window.openStudentForm=openStudentForm;
window.closeStudentForm=closeStudentForm;
window.editRoom=editRoom;
window.openDeleteModal=openDeleteModal;
window.closeDeleteModal=closeDeleteModal;
window.deleteStudent=deleteStudent;
window.filterRooms=filterRooms;
window.showRoomDetails=showRoomDetails;
window.showSection=showSection;
window.showToast=showToast;
