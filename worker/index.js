const PAGE = `<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>MMD Remote Agent</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#080d16;color:#e5edf8;font:15px system-ui,-apple-system,Segoe UI,sans-serif;display:grid;place-items:center;padding:22px}.wrap{width:min(760px,100%)}header{margin-bottom:20px}h1{font-size:26px;margin:0 0 8px}.muted{color:#9aabc1;line-height:1.9}.card{background:#111c2b;border:1px solid #26364b;border-radius:18px;padding:22px;margin:14px 0}.row{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.status{font-weight:700}.dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#64748b;margin-left:8px}.dot.on{background:#22c55e}.code-input{width:100%;margin:15px 0 10px;padding:16px;background:#080d16;border:1px solid #42546d;border-radius:12px;color:#e5edf8;text-align:center;direction:ltr;font:700 25px ui-monospace,monospace;letter-spacing:7px}.code{direction:ltr;text-align:center;font:700 34px ui-monospace,monospace;letter-spacing:9px;padding:18px;background:#080d16;border:1px dashed #42546d;border-radius:12px;margin:15px 0}.btn{border:0;border-radius:10px;padding:11px 17px;font-weight:700;cursor:pointer;background:#2563eb;color:white}.btn.secondary{background:#26364b}.btn.danger{background:#991b1b}.btn:disabled{opacity:.45;cursor:not-allowed}.hidden{display:none}.job{border-top:1px solid #26364b;padding:12px 0;direction:ltr;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}.hint{font-size:13px;color:#93a4ba}.pill{border-radius:99px;padding:5px 10px;background:#1e293b;color:#cbd5e1;font-size:12px}code{direction:ltr}
body{background:radial-gradient(ellipse at 80% -10%,#18365d 0,transparent 44%),#080d18;padding:28px 18px}.wrap{width:min(980px,100%)}header{display:flex;align-items:center;gap:14px;margin-bottom:24px}header:before{content:"M";width:48px;height:48px;display:grid;place-items:center;border-radius:15px;background:linear-gradient(135deg,#3978f6,#1645a5);font-weight:900;font-size:20px;box-shadow:0 10px 30px #174ca866}h1{font-size:23px}.card{background:linear-gradient(155deg,#142238,#101a29);border-color:#2b405d;box-shadow:0 14px 35px #0003}.job{background:#0a1422;border:1px solid #263a55;border-radius:13px;padding:14px;margin:12px 0}.job-command{direction:ltr;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;background:#080f1a;border:1px solid #26364b;border-radius:9px;padding:11px;font:13px/1.65 ui-monospace,Consolas,monospace;color:#dbeafe}.job-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:11px}.btn.success{background:#137653}.approval-pending{color:#f4c15d;font-weight:700}.approval-done{color:#4adea2;font-weight:700}.topline{display:flex;justify-content:space-between;align-items:center;gap:12px}.job-output{max-height:220px;overflow:auto}.btn{transition:filter .15s,transform .15s}.btn:hover{filter:brightness(1.12);transform:translateY(-1px)}</style></head><body><main class="wrap"><header><h1>MMD Remote Agent</h1><div class="muted">پنل امن مدیریت چند دستگاه Windows و Linux، وضعیت اتصال و تأیید فرمان‌های MCP.</div></header>
<section class="card"><div class="row"><span class="dot" id="dot"></span><span class="status" id="status">در حال بررسی اتصال…</span><span class="pill" id="seen">—</span></div><p class="muted" id="description">Agent را اجرا کنید؛ پس از ثبت هویت رمزنگاری‌شده، مالک دستگاه را در پنل تأیید می‌کند.</p>
<div class="row" style="margin:12px 0"><label for="deviceSelect">Device</label><select id="deviceSelect" style="min-width:220px;padding:10px;background:#080d16;color:#e5edf8;border:1px solid #42546d;border-radius:9px"></select><button class="btn secondary" id="renameDevice" type="button">Rename</button><button class="btn danger" id="deleteDevice" type="button" disabled>حذف دستگاه اضافی</button></div><p class="hint">حذف فقط برای دستگاه آفلاین و در صورت باقی‌ماندن حداقل یک دستگاه دیگر ممکن است. دستگاه حذف‌شده از فهرست خارج و اعتبار اتصالش باطل می‌شود؛ سوابق امنیتی برای بازیابی باقی می‌مانند.</p><div class="muted" style="margin:18px 0;padding:16px;border:1px solid #2b405d;border-radius:12px">اتصال دستگاه با هویت رمزنگاری‌شده Ed25519 انجام می‌شود؛ کد جفت‌سازی حذف شده است. Agent را اجرا کنید، سپس برای بررسی و تأیید مالک به <a href="/admin/login" style="color:#93c5fd">پنل تأیید دستگاه‌ها</a> بروید.</div>
<div class="row"><button class="btn" id="start" disabled>شروع اتصال AI</button><button class="btn secondary" id="stop" disabled>توقف موقت</button><button class="btn danger" id="disconnect" disabled>قطع و لغو اتصال</button></div></section>
<section class="card"><h3>تأیید خودکار با سهمیه</h3><p class="hint">با فعال‌سازی، همه فرمان‌های MCP تا سقف تعیین‌شده بدون تأیید جداگانه PowerShell اجرا می‌شوند؛ حتی فرمان‌های مخرب یا حذف‌کننده. فقط در صورت اطمینان فعال کنید.</p><div class="row"><input id="autoCount" type="number" min="1" max="500" value="10" style="max-width:130px;padding:10px"><button class="btn" id="autoEnable">فعال‌سازی سهمیه</button><button class="btn danger" id="autoRevoke" disabled>لغو فوری</button></div><p class="hint" id="autoState">تأیید دستی PowerShell فعال است.</p></section><section class="card"><h3>آخرین فرمان‌ها</h3><div class="hint">هر فرمان در حالت عادی باید در PowerShell محلی تأیید شود، مگر سهمیه خودکار فعال باشد.</div><div id="jobs" class="muted">هنوز فرمانی ثبت نشده است.</div></section>
<footer class="hint">اتصال خروجی HTTPS است؛ هیچ پورت ورودی یا SSH Server روی ویندوز لازم نیست.</footer></main>
<script>
const $=id=>document.getElementById(id);let state=null,selectedDeviceId=null,deviceRows=[];
async function api(path,method='GET',body){const r=await fetch(path,{method,headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin',cache:'no-store'});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||('HTTP '+r.status));return d}
function render(d){state=d;const online=d.device&&d.online; $('dot').className='dot'+(online?' on':'');$('status').textContent=!d.device?'Agent متصل نیست':online?'Agent متصل است': 'Agent آفلاین است';$('seen').textContent=d.device?(d.state==='running'?'در حال اجرا':d.state==='stopped'?'متوقف':'متصل'):'بدون دستگاه';$('description').textContent=d.device?'شناسه دستگاه: '+d.device.id.slice(0,8)+' — وضعیت اجرا را از اینجا کنترل کنید.':'Agent را اجرا کنید؛ دستگاه با هویت رمزنگاری‌شده ثبت می‌شود و منتظر تأیید مالک می‌ماند.';$('start').disabled=!d.device||!online||d.state==='running';$('stop').disabled=!d.device||d.state!=='running';$('disconnect').disabled=!d.device}
function renderJobs(rows){$('jobs').innerHTML=rows.length?rows.map(j=>{const pending=j.status==='running'&&(j.approval_status||'pending')==='pending';return '<article class="job"><div class="topline"><b class="'+(pending?'approval-pending':'approval-done')+'">'+(pending?'در انتظار تأیید':esc(j.status))+'</b><span class="hint">'+esc(j.id)+'</span></div><pre class="job-command">'+esc(j.command)+'</pre>'+(j.output?'<pre class="job-command job-output">'+esc(j.output.slice(0,5000))+'</pre>':'')+(pending?'<div class="job-actions"><button class="btn danger" data-reject="'+esc(j.id)+'">رد فرمان</button></div>':'')+'</article>'}).join(''):'هنوز فرمانی ثبت نشده است.'}
async function refreshAuto(){try{const d=await api("/api/auto-approval?device_id="+encodeURIComponent(selectedDeviceId||""));$("autoRevoke").disabled=!d.active;$("autoEnable").disabled=!!d.active;$("autoCount").disabled=!!d.active;$("autoState").textContent=d.active?("فعال: "+d.remaining_count+" فرمان از "+d.grant.initial_count+" باقی مانده — پایان: "+new Date(d.grant.expires_at*1000).toLocaleString()):"تأیید دستی PowerShell فعال است."}catch(e){$("autoState").textContent=e.message}}
$("autoEnable").onclick=async()=>{const count=Number($("autoCount").value);if(!Number.isInteger(count)||count<1||count>500){alert("تعداد باید بین ۱ تا ۵۰۰ باشد.");return;}if(!confirm("هشدار: همه فرمان‌های MCP، حتی فرمان‌های مخرب، تا سقف "+count+" مورد بدون تأیید جداگانه PowerShell اجرا می‌شوند. فعال شود؟"))return;try{await api("/api/auto-approval/enable","POST",{count,device_id:selectedDeviceId});await refreshAuto()}catch(e){alert(e.message)}};
$("autoRevoke").onclick=async()=>{if(!confirm("تأیید خودکار فوراً لغو شود؟"))return;try{await api("/api/auto-approval/revoke","POST",{device_id:selectedDeviceId});await refreshAuto()}catch(e){alert(e.message)}};
refreshAuto();setInterval(refreshAuto,3000);
async function refreshDevices(){const d=await api('/api/devices');deviceRows=d.devices||[];if(!deviceRows.some(x=>x.id===selectedDeviceId))selectedDeviceId=deviceRows[0]?.id||null;const sel=$('deviceSelect');sel.innerHTML=deviceRows.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+esc(x.os||'unknown')+' · '+(x.online?'online':'offline')+'</option>').join('');sel.value=selectedDeviceId||'';sel.disabled=!deviceRows.length;$('renameDevice').disabled=!selectedDeviceId;const chosen=deviceRows.find(x=>x.id===selectedDeviceId);$('deleteDevice').disabled=!selectedDeviceId||deviceRows.length<=1||!!chosen?.online;}
async function refresh(){try{await refreshDevices();if(!selectedDeviceId){render({device:null,state:'stopped',online:false,last_seen:0});renderJobs([]);await refreshAuto();return;}render(await api('/api/status?device_id='+encodeURIComponent(selectedDeviceId)));const d=await api('/api/jobs?device_id='+encodeURIComponent(selectedDeviceId));renderJobs(d.jobs||[]);await refreshAuto()}catch(e){$('status').textContent=e.message}}
$('jobs').addEventListener('click',async e=>{const b=e.target.closest('[data-approve],[data-reject]');if(!b)return;const id=b.dataset.approve||b.dataset.reject,decision=b.dataset.approve?'approve':'reject';if(!confirm(decision==='approve'?'این فرمان اجرا شود؟':'این فرمان رد شود؟'))return;b.disabled=true;try{await api('/api/'+decision,'POST',{id,device_id:selectedDeviceId});await refresh()}catch(err){alert(err.message);await refresh()}});
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('deviceSelect').onchange=async()=>{selectedDeviceId=$('deviceSelect').value||null;await refresh()};
$('renameDevice').onclick=async()=>{const d=deviceRows.find(x=>x.id===selectedDeviceId);if(!d)return;const name=prompt('Device name (max 40 characters)',d.name);if(name===null)return;try{await api('/api/device-name','POST',{device_id:selectedDeviceId,name});await refresh()}catch(e){alert(e.message)}}; $('deleteDevice').onclick=async()=>{const d=deviceRows.find(x=>x.id===selectedDeviceId);if(!d)return;if(!confirm('دستگاه «'+d.name+'» از فهرست حذف و اتصال آن باطل شود؟ سوابق برای بازیابی نگه داشته می‌شوند.'))return;try{await api('/api/device-delete','POST',{device_id:selectedDeviceId});selectedDeviceId=null;await refresh();alert('دستگاه از فهرست حذف شد.')}catch(e){alert(e.message);await refresh()}};
$('start').onclick=async()=>{try{await api('/api/start','POST',{device_id:selectedDeviceId});await refresh()}catch(e){alert(e.message)}};
$('stop').onclick=async()=>{try{await api('/api/stop','POST',{device_id:selectedDeviceId});await refresh()}catch(e){alert(e.message)}};
$('disconnect').onclick=async()=>{if(!confirm('اتصال این دستگاه قطع و اعتبار آن باطل شود؟'))return;try{await api('/api/disconnect','POST',{device_id:selectedDeviceId});$('description').textContent='اتصال این دستگاه لغو شد.';await refresh()}catch(e){alert(e.message)}};
refresh();setInterval(refresh,3000);
</script></body></html>`;
const cors = { "content-type":"application/json; charset=utf-8", "cache-control":"no-store", "x-content-type-options":"nosniff" };
const reply = (data,status=200,extra={}) => new Response(JSON.stringify(data),{status,headers:{...cors,...extra}});
const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const random = n => {const b=new Uint8Array(n);crypto.getRandomValues(b);return hex(b)};
const hash = async s => hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const parseBody = async r => {try{return await r.json()}catch{return null}};
const bearer = r => (r.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
const passwordKey = async (password,salt) => {
 const saltBytes=new Uint8Array(salt.match(/.{2}/g).map(x=>parseInt(x,16)));
 let key;
 try { key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]); }
 catch(e) { throw new Error("pbkdf2_import:"+e.name); }
 try { return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:saltBytes,iterations:100000,hash:{name:"SHA-256"}},key,256)); }
 catch(e) { throw new Error("pbkdf2_derive:"+e.name); }
};
const sameSecret = (a,b) => {if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0;};

async function browserSession(req,env,create=false){
 const raw=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("mmd_session="))?.slice(12);
 if(raw){const row=await env.DB.prepare("SELECT id FROM browser_sessions WHERE id=? AND expires_at>?").bind(await hash(raw),Math.floor(Date.now()/1000)).first();if(row)return {id:row.id,cookie:null};}
 if(!create)return null;
 const secret=random(32),id=await hash(secret),now=Math.floor(Date.now()/1000);
 await env.DB.prepare("INSERT INTO browser_sessions(id,created_at,expires_at) VALUES(?,?,?)").bind(id,now,now+60*60*24*30).run();
 return {id,cookie:"mmd_session="+secret+"; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Strict"};
}
async function deviceFromToken(req,env){const token=bearer(req);if(!token)return null;return await env.DB.prepare("SELECT id,session_id,state FROM devices WHERE token_hash=?").bind(await hash(token)).first();}
async function browserDevices(session,env){const r=await env.DB.prepare("SELECT id,COALESCE(name,'Windows '||substr(id,1,6)) AS name,state,last_seen,version,os,paired_at FROM devices WHERE session_id=? AND state!='deleted' ORDER BY paired_at DESC").bind(session.id).all();return r.results||[];}
async function browserDevice(session,env,deviceId=null){if(deviceId)return await env.DB.prepare("SELECT id,COALESCE(name,'Windows '||substr(id,1,6)) AS name,state,last_seen,version,os FROM devices WHERE session_id=? AND id=? AND state!='deleted'").bind(session.id,deviceId).first();return await env.DB.prepare("SELECT id,COALESCE(name,'Windows '||substr(id,1,6)) AS name,state,last_seen,version,os FROM devices WHERE session_id=? AND state!='deleted' ORDER BY paired_at DESC LIMIT 1").bind(session.id).first();}
async function mcp(req,env){
 const ip=req.headers.get("cf-connecting-ip")||"unknown";
 const ipHash=await hash(ip);
 const now=Math.floor(Date.now()/1000);
 const limit=await env.DB.prepare("INSERT INTO mcp_rate_limits(ip_hash,window_started_at,requests) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_started_at=CASE WHEN excluded.window_started_at-mcp_rate_limits.window_started_at>=60 THEN excluded.window_started_at ELSE mcp_rate_limits.window_started_at END,requests=CASE WHEN excluded.window_started_at-mcp_rate_limits.window_started_at>=60 THEN 1 ELSE mcp_rate_limits.requests+1 END RETURNING requests").bind(ipHash,now).first();
 if(limit&&limit.requests>60)return reply({jsonrpc:"2.0",error:{code:-32005,message:"Rate limit exceeded. Try again in one minute."},id:null},429);

 const b=await parseBody(req);if(!b||b.jsonrpc!=="2.0")return reply({jsonrpc:"2.0",error:{code:-32600,message:"Invalid Request"},id:b?.id??null},400);
 if(b.method==="initialize")return reply({jsonrpc:"2.0",id:b.id,result:{protocolVersion:"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"ssh-the-end-gateway",version:"2.2.0"},instructions:"MMD Remote Agent supports multiple paired Windows and Linux devices. Call list_devices before choosing a target. Identify the exact device_id and pass it to run_command whenever the tool interface supports it. Never guess a target: if device_id is unavailable and more than one device is online, ask the user to select a device in the website dashboard; only implicit routing is allowed when exactly one device is online. Windows agents execute PowerShell; Linux agents execute Bash. Pairing another device does not disconnect existing devices. In the dashboard, select a device to view its status, rename it, stop or disconnect it, or remove an extra offline device from the active list. Removal is blocked for the last remaining device and while jobs are queued or running; it revokes that device’s auto-approval grants and invalidates its credential. The device is hidden from normal lists, while its audit and historical records are retained for recovery. Each device has its own command history and at most 50 terminal job records; this limit is per device, not global. Save the returned job_id and device_id, then WAIT for the answer: keep calling get_result with that same id, pausing briefly between calls, until the actual final status is completed, rejected, or failed and command output is available. Do not stop at queued or running, do not send a new command just because the first one is still processing, and do not tell the user to fetch the result themselves. You are responsible for waiting and retrieving the final answer. Never claim a command finished before reading its final result and exit_code. When auto_approval is active, run_command returns auto_approved:true and remaining_count; no separate local YES is needed for that command. When approval_required:true, the user must approve once in the website dashboard or local PowerShell; do not repeatedly resubmit the command. Auto-approval is an explicit, session- and device-bound quota for all commands, including destructive commands; each command consumes one unit. Respect the remaining_count, and do not enable, extend, or bypass the quota yourself. After quota exhaustion or revocation, manual approval applies again. Use safe, targeted PowerShell commands, preserve existing user changes, avoid destructive operations unless specifically requested, and report exact results."}});
 if(b.method==="notifications/initialized")return new Response(null,{status:202});
 if(b.method==="ping")return reply({jsonrpc:"2.0",id:b.id,result:{}});
 if(b.method==="tools/list")return reply({jsonrpc:"2.0",id:b.id,result:{tools:[
 {name:"list_devices",description:"List paired devices with device_id, name, online/offline status and last_seen. Call before sending commands.",inputSchema:{type:"object",properties:{}},securitySchemes:[{type:"oauth2",scopes:["mcp"]}]},
 {name:"run_command",description:"Execute a shell command on the selected device (Windows uses PowerShell; Linux uses Bash). Provide device_id when multiple devices are online (maximum 4000 characters). The agent must be online. Returns job_id and whether approval is required or the command was auto-approved; if auto_approved is true, no separate YES is needed and remaining_count shows the quota left. If approval_required is true, wait for the user to approve once in the dashboard or local PowerShell; do not resubmit. ALWAYS call get_result with the returned job_id and poll while queued/running until a final status and output/exit_code are returned. Do not claim completion before checking the final result. Auto-approval, when explicitly enabled by the user, applies to all commands including destructive ones and consumes one quota unit per command. Never enable or bypass it yourself. Use targeted commands and preserve user data.",inputSchema:{type:"object",properties:{command:{type:"string",minLength:1,maxLength:4000},device_id:{type:"string"}},required:["command"]},securitySchemes:[{type:"oauth2",scopes:["mcp"]}]},
 {name:"get_result",description:"Retrieve the current or final status, output, and exit_code for a previously queued command. Use the exact job_id returned by run_command. If status is queued or running, wait briefly and call get_result again; continue until completed, rejected, or failed. This is the required second step after every run_command; never assume queued means finished.",inputSchema:{type:"object",properties:{id:{type:"string"},device_id:{type:"string"}},required:["id"]},securitySchemes:[{type:"oauth2",scopes:["mcp"]}]}
 ]}});
 if(b.method==="tools/call"){const name=b.params?.name,args=b.params?.arguments||{};
 if(name==="list_devices"){const rows=await env.DB.prepare("SELECT id,COALESCE(name,'Windows '||substr(id,1,6)) AS name,state,last_seen,version,os FROM devices WHERE state!='deleted' ORDER BY paired_at DESC").all();const devices=(rows.results||[]).map(d=>({...d,online:d.state==="running"&&now-d.last_seen<45}));return reply({jsonrpc:"2.0",id:b.id,result:{content:[{type:"text",text:JSON.stringify({devices})}]}});}if(name==="run_command"){if(typeof args.command!=="string"||!args.command.trim()||args.command.length>4000)return reply({jsonrpc:"2.0",id:b.id,result:{isError:true,content:[{type:"text",text:"Invalid command"}]}});let deviceId=typeof args.device_id==="string"?args.device_id.trim():"";if(!deviceId){const online=await env.DB.prepare("SELECT id FROM devices WHERE state='running' AND last_seen>? ORDER BY paired_at DESC LIMIT 2").bind(now-45).all();if((online.results||[]).length!==1)return reply({jsonrpc:"2.0",id:b.id,result:{isError:true,content:[{type:"text",text:"device_id required: call list_devices and choose a target"}]}});deviceId=online.results[0].id;}const dev=await env.DB.prepare("SELECT id,state,session_id,last_seen FROM devices WHERE id=?").bind(deviceId).first();const legacy=await env.DB.prepare("SELECT last_seen FROM agent_state WHERE id=1").first();const legacyOnline=!!legacy&&now-legacy.last_seen<45;if(dev?dev.state!=="running"||now-dev.last_seen>45:!legacyOnline)return reply({jsonrpc:"2.0",id:b.id,result:{isError:true,content:[{type:"text",text:"Windows agent is offline. Start MMD-Remote-Agent on Windows and ensure its gateway token is configured."}]}});const id=random(16);let auto=null;if(dev&&dev.state==="running"){auto=await env.DB.prepare("UPDATE auto_approval_grants SET remaining_count=remaining_count-1,updated_at=? WHERE id=(SELECT id FROM auto_approval_grants WHERE session_id=? AND device_id=? AND revoked_at IS NULL AND expires_at>? AND remaining_count>0 ORDER BY created_at DESC LIMIT 1) AND remaining_count>0 AND revoked_at IS NULL RETURNING id,remaining_count").bind(now,dev.session_id,dev.id,now).first();await env.DB.prepare("INSERT INTO jobs(id,command,status,created_at,updated_at,owner_session_id,approval_status,approval_source,approval_grant_id,device_id) VALUES(?,?,'queued',?,?,?,?,?,?,?)").bind(id,args.command,now,now,dev.session_id,auto?"approved":"pending",auto?"auto":null,auto?.id||null,dev.id).run();await env.DB.prepare("DELETE FROM jobs WHERE device_id=? AND status IN ('completed','rejected','failed') AND id NOT IN (SELECT id FROM jobs WHERE device_id=? AND status IN ('completed','rejected','failed') ORDER BY created_at DESC LIMIT 50)").bind(dev.id,dev.id).run();if(auto)await env.DB.prepare("INSERT INTO auto_approval_events(id,grant_id,session_id,device_id,job_id,event,created_at,details) VALUES(?,?,?,?,?,?,?,?)").bind(random(16),auto.id,dev.session_id,dev.id,id,"consumed",now,JSON.stringify({remaining_count:auto.remaining_count})).run();}else{await env.DB.prepare("INSERT INTO jobs(id,command,status,created_at,updated_at) VALUES(?,?,'queued',?,?)").bind(id,args.command,now,now).run();}return reply({jsonrpc:"2.0",id:b.id,result:{content:[{type:"text",text:JSON.stringify({job_id:id,device_id:dev?.id||null,status:"queued",approval_required:!auto,auto_approved:!!auto,remaining_count:auto?.remaining_count??0,approval_options:auto?[]:["website","local"]})}]}});}
 if(name==="get_result"){if(typeof args.id!=="string")return reply({jsonrpc:"2.0",id:b.id,result:{isError:true,content:[{type:"text",text:"Missing job id"}]}});const row=typeof args.device_id==="string"?await env.DB.prepare("SELECT id,device_id,status,output,exit_code,created_at,updated_at FROM jobs WHERE id=? AND device_id=?").bind(args.id,args.device_id).first():await env.DB.prepare("SELECT id,device_id,status,output,exit_code,created_at,updated_at FROM jobs WHERE id=?").bind(args.id).first();return reply({jsonrpc:"2.0",id:b.id,result:{content:[{type:"text",text:row?JSON.stringify(row):"Job not found"}]}});}
 return reply({jsonrpc:"2.0",id:b.id,result:{isError:true,content:[{type:"text",text:"Unknown tool"}]}});}
 return reply({jsonrpc:"2.0",id:b.id,error:{code:-32601,message:"Method not found"}});
}
export default {async fetch(request,env){
 const u=new URL(request.url),p=u.pathname,now=Math.floor(Date.now()/1000);


const ownerLoginPage='<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ورود مدیر</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#080d16;color:#e5edf8;font:15px system-ui}.card{width:min(420px,90vw);padding:28px;background:#111c2b;border:1px solid #293b53;border-radius:18px}input,button{box-sizing:border-box;width:100%;padding:14px;margin-top:12px;border-radius:10px}input{background:#080d16;border:1px solid #42546d;color:white}button{border:0;background:#2563eb;color:white;font-weight:700}#msg{color:#fca5a5}</style><main class="card"><h2>ورود مدیر</h2><p>برای مدیریت دستگاه‌ها و اجرای فرمان‌ها، رمز مالک را وارد کن.</p><form id="f"><input id="pw" type="password" minlength="14" autocomplete="current-password" required placeholder="رمز مالک"><button>ورود امن</button></form><p id="msg"></p></main><script>f.onsubmit=async e=>{e.preventDefault();msg.textContent="";let r=await fetch("/admin/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({password:pw.value})});let d=await r.json().catch(()=>({}));if(!r.ok){msg.textContent=d.error||"ورود ناموفق بود";return}location.href="/"};</script></html>';
const htmlEscape = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const b64uBytes = s => { const t=String(s||"").replace(/-/g,"+").replace(/_/g,"/"); const raw=atob(t+"=".repeat((4-t.length%4)%4)); return Uint8Array.from(raw,c=>c.charCodeAt(0)); };
const b64uText = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
const verifyDeviceSignature = async (pub,signature,message) => {
 try { const k=await crypto.subtle.importKey("raw",b64uBytes(pub),{name:"Ed25519"},false,["verify"]); return await crypto.subtle.verify({name:"Ed25519"},k,b64uBytes(signature),new TextEncoder().encode(message)); } catch { return false; }
};
const ownerSession = async req => {
 const s=await browserSession(req,env,false); if(!s)return null;
 const r=await env.DB.prepare("SELECT owner_authenticated_at,expires_at FROM browser_sessions WHERE id=?").bind(s.id).first();
 return r&&r.owner_authenticated_at&&r.expires_at>now?s:null;
};
const oauthCors={"access-control-allow-origin":"*","access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"accept, authorization, content-type, mcp-session-id, mcp-protocol-version, last-event-id","access-control-expose-headers":"mcp-session-id, www-authenticate","access-control-max-age":"86400"};
const origin=u.origin;
const resourceUri=origin+"/mcp";
const authServerMeta={issuer:origin,authorization_endpoint:origin+"/authorize",token_endpoint:origin+"/token",registration_endpoint:origin+"/register",response_types_supported:["code"],response_modes_supported:["query"],grant_types_supported:["authorization_code"],token_endpoint_auth_methods_supported:["none"],code_challenge_methods_supported:["S256"],scopes_supported:["mcp"],client_id_metadata_document_supported:true,authorization_response_iss_parameter_supported:false};
const resourceMeta={resource:resourceUri,authorization_servers:[origin],bearer_methods_supported:["header"],scopes_supported:["mcp"]};
async function oauthClientMetadata(clientId,env){
 if(typeof clientId!=="string"||!clientId||clientId.length>2048)return null;
 const stored=await env.DB.prepare("SELECT redirect_uris,client_name,token_endpoint_auth_method FROM oauth_clients WHERE client_id=?").bind(clientId).first();
 if(stored)return {redirect_uris:JSON.parse(stored.redirect_uris||"[]"),client_name:stored.client_name||"MCP client",token_endpoint_auth_method:stored.token_endpoint_auth_method||"none"};
 let u;try{u=new URL(clientId)}catch{return null}
 if(u.protocol!=="https:"||u.username||u.password||u.hash)return null;
 const chatgpt=u.origin==="https://chatgpt.com"&&!u.search?u.pathname.match(/^\/oauth\/([A-Za-z0-9_-]{8,64})\/client\.json$/):null;
 if(chatgpt)return {redirect_uris:["https://chatgpt.com/connector/oauth/"+chatgpt[1]],client_name:"ChatGPT",token_endpoint_auth_method:"none"};
 try{
  const response=await fetch(u.toString(),{headers:{accept:"application/json, application/*+json;q=0.9, */*;q=0.1"},redirect:"follow"});
  if(!response.ok||!response.url.startsWith("https://"))return null;
  const raw=await response.text();if(raw.length>32768)return null;
  const doc=JSON.parse(raw);
  if(!doc||doc.client_id!==clientId||!Array.isArray(doc.redirect_uris)||doc.redirect_uris.length<1||doc.redirect_uris.length>10)return null;
  const validRedirect=x=>{try{const z=new URL(x);return typeof x==="string"&&x.length<=2048&&!z.username&&!z.password&&!z.hash&&((z.protocol==="https:"&&!!z.hostname)||(z.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(z.hostname)&&!!z.port));}catch{return false}};
  if(doc.redirect_uris.some(x=>!validRedirect(x)))return null;
  const grants=doc.grant_types||["authorization_code"],responses=doc.response_types||["code"],method=doc.token_endpoint_auth_method||"none";
  if(!Array.isArray(grants)||!grants.includes("authorization_code")||!Array.isArray(responses)||!responses.includes("code")||method!=="none")return null;
  return {redirect_uris:doc.redirect_uris,client_name:typeof doc.client_name==="string"?doc.client_name.slice(0,128):"MCP client",token_endpoint_auth_method:method};
 }catch{return null}
}

const withMcpCors=async response=>{const h=new Headers(response.headers);for(const [k,v] of Object.entries(oauthCors))h.set(k,v);return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h});};
if(["/agent/pair/init","/agent/pair/complete","/agent/pair","/agent/unpair","/api/pair-code"].includes(p))return reply({error:"legacy_pairing_disabled",message:"Use Ed25519 device enrollment."},410);
if(p==="/mcp"&&request.method==="OPTIONS")return new Response(null,{status:204,headers:oauthCors});
if(p==="/mcp"&&request.method==="GET")return new Response(null,{status:405,headers:{...oauthCors,"allow":"POST, OPTIONS"}});
if(p==="/mcp"&&request.method==="POST"){
 const token=bearer(request);
 if(!token)return reply({error:"unauthorized",error_description:"Authenticate through OAuth 2.1 and PKCE."},401,{...oauthCors,"www-authenticate":'Bearer resource_metadata="'+origin+'/.well-known/oauth-protected-resource", scope="mcp"'});
 const row=await env.DB.prepare("SELECT token_hash,resource_uri FROM mcp_access_tokens WHERE token_hash=? AND expires_at>? AND revoked_at IS NULL").bind(await hash(token),now).first();
 if(!row||row.resource_uri!==resourceUri)return reply({error:"invalid_token",error_description:"The access token is expired or was not issued for this MCP resource."},401,{...oauthCors,"www-authenticate":'Bearer error="invalid_token", resource_metadata="'+origin+'/.well-known/oauth-protected-resource", scope="mcp"'});
 return withMcpCors(await mcp(request,env));
}
if((p==="/.well-known/oauth-authorization-server"||p==="/.well-known/oauth-authorization-server/")&&request.method==="GET")return reply(authServerMeta,200,oauthCors);
if((p==="/.well-known/oauth-protected-resource"||p==="/.well-known/oauth-protected-resource/mcp"||p==="/mcp/.well-known/oauth-protected-resource")&&request.method==="GET")return reply(resourceMeta,200,oauthCors);
if(["/register","/token"].includes(p)&&request.method==="OPTIONS")return new Response(null,{status:204,headers:oauthCors});
if(p==="/register"&&request.method==="POST"){
 const b=await parseBody(request),redirects=Array.isArray(b?.redirect_uris)?b.redirect_uris:[];
 const validRedirect=x=>{try{const z=new URL(x);return !z.username&&!z.password&&!z.hash&&((z.protocol==="https:"&&!!z.hostname)||(z.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(z.hostname)&&!!z.port));}catch{return false;}};
 if(!redirects.length||redirects.length>10||redirects.some(x=>typeof x!=="string"||x.length>2048||!validRedirect(x)))return reply({error:"invalid_redirect_uri"},400,oauthCors);
 const grants=Array.isArray(b?.grant_types)?b.grant_types:["authorization_code"],responses=Array.isArray(b?.response_types)?b.response_types:["code"],method=b?.token_endpoint_auth_method||"none";
 if(grants.length!==1||!grants.includes("authorization_code")||responses.length!==1||!responses.includes("code")||method!=="none")return reply({error:"invalid_client_metadata"},400,oauthCors);
 const client=random(24),name=typeof b.client_name==="string"?b.client_name.slice(0,128):null;
 await env.DB.prepare("INSERT INTO oauth_clients(client_id,redirect_uris,grant_types,response_types,token_endpoint_auth_method,created_at,client_name) VALUES(?,?,?,?,?,?,?)").bind(client,JSON.stringify(redirects),JSON.stringify(grants),JSON.stringify(responses),method,now,name).run();
 return reply({client_id:client,client_id_issued_at:now,redirect_uris:redirects,grant_types:grants,response_types:responses,token_endpoint_auth_method:method,client_name:name},201,oauthCors);
}
if(p==="/authorize"&&request.method==="GET"){
 const q=u.searchParams,client=await oauthClientMetadata(q.get("client_id")||"",env);
 const redirect=q.get("redirect_uri")||"",resource=q.get("resource")||"",valid=!!client&&client.redirect_uris.includes(redirect)&&resource===resourceUri;
 if(!client)return reply({error:"invalid_request",diagnostic:"client_metadata_unavailable_or_invalid"},400);
 if(!client.redirect_uris.includes(redirect))return reply({error:"invalid_request",diagnostic:"redirect_uri_not_registered"},400);
 if(resource!==resourceUri)return reply({error:"invalid_request",diagnostic:"resource_mismatch"},400);
 const clientName=htmlEscape(client?.client_name||"MCP client"),redirectHost=htmlEscape((()=>{try{return new URL(redirect).host}catch{return "unknown"}})());
 const responseType=q.get("response_type")||"",challengeMethod=q.get("code_challenge_method")||"",challenge=q.get("code_challenge")||"";
 if(responseType!=="code")return reply({error:"invalid_request",diagnostic:"unsupported_response_type",received:{response_type:responseType||null}},400);
 if(challengeMethod!=="S256")return reply({error:"invalid_request",diagnostic:"unsupported_code_challenge_method",received:{code_challenge_method:challengeMethod||null}},400);
 if(!/^[A-Za-z0-9_-]{43,128}$/.test(challenge))return reply({error:"invalid_request",diagnostic:"invalid_code_challenge",received:{code_challenge_length:challenge.length}},400);
 const fields=["client_id","redirect_uri","code_challenge","code_challenge_method","state","resource"].map(k=>'<input type="hidden" name="'+k+'" value="'+htmlEscape(q.get(k)||"")+'">').join("");
 return new Response('<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>اجازه اتصال MCP</title><style>body{background:#080d16;color:#e5edf8;font:15px system-ui;display:grid;place-items:center;min-height:100vh;margin:0}.card{width:min(430px,90vw);padding:26px;background:#111c2b;border:1px solid #293b53;border-radius:18px}input,button{box-sizing:border-box;width:100%;padding:14px;margin-top:14px;border-radius:10px}input{background:#080d16;border:1px solid #42546d;color:white}button{background:#2563eb;color:white;border:0;font-weight:700}small{color:#9aabc1}</style><main class="card"><h2>درخواست اتصال از '+clientName+'</h2><p>این برنامه درخواست دسترسی به MCP دستگاه‌ها را دارد.</p><p>مقصد بازگشت: <strong>'+redirectHost+'</strong></p><p>اگر برنامه را نمی‌شناسی، این درخواست را تأیید نکن.</p><form method="post" action="/authorize">'+fields+'<input type="password" name="password" autocomplete="current-password" required placeholder="رمز مالک"><button>تأیید و اتصال</button></form><small>این مجوز از OAuth 2.1 و PKCE استفاده می‌کند.</small></main></html>',{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
}
if(p==="/authorize"&&request.method==="POST"){
 const ip=request.headers.get("cf-connecting-ip")||"unknown",ipHash=await hash(ip+(env.MCP_TOKEN||""));
 const attempt=await env.DB.prepare("INSERT INTO mcp_auth_attempts(ip_hash,window_started_at,attempts) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_started_at=CASE WHEN excluded.window_started_at-mcp_auth_attempts.window_started_at>=60 THEN excluded.window_started_at ELSE mcp_auth_attempts.window_started_at END,attempts=CASE WHEN excluded.window_started_at-mcp_auth_attempts.window_started_at>=60 THEN 1 ELSE mcp_auth_attempts.attempts+1 END RETURNING attempts").bind(ipHash,now).first();
 if(attempt&&attempt.attempts>8)return new Response("تلاش بیش از حد؛ یک دقیقه دیگر امتحان کن.",{status:429,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});
 const f=new URLSearchParams(await request.text()),clientId=f.get("client_id")||"",redirect=f.get("redirect_uri")||"",challenge=f.get("code_challenge")||"",state=f.get("state")||"",resource=f.get("resource")||"",password=f.get("password")||"";
 const client=await oauthClientMetadata(clientId,env),allowed=client&&client.redirect_uris.includes(redirect);
 const owner=await env.DB.prepare("SELECT password_salt,password_hash FROM mcp_owner_auth WHERE id=1").first();
 if(!allowed||resource!==resourceUri||!/^https:\/\//i.test(redirect)&&!/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\//i.test(redirect)||!/^([A-Za-z0-9_-]{43,128})$/.test(challenge)||!owner?.password_hash||!sameSecret(await passwordKey(password,owner.password_salt),owner.password_hash))return new Response("ورود یا درخواست OAuth نامعتبر است.",{status:401,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}});
 const code=random(32);await env.DB.prepare("INSERT INTO oauth_codes(code_hash,client_id,redirect_uri,code_challenge,code_challenge_method,expires_at,used_at,resource_uri) VALUES(?,?,?,?,?,?,NULL,?)").bind(await hash(code),clientId,redirect,challenge,"S256",now+300,resource).run();
 const dest=new URL(redirect);dest.searchParams.set("code",code);if(state)dest.searchParams.set("state",state);
 return Response.redirect(dest.toString(),303);
}
if(p==="/token"&&request.method==="POST"){
 const f=new URLSearchParams(await request.text()),grant=f.get("grant_type"),code=f.get("code")||"",clientId=f.get("client_id")||"",redirect=f.get("redirect_uri")||"",verifier=f.get("code_verifier")||"",resource=f.get("resource")||"";
 if(grant!=="authorization_code"||resource!==resourceUri||!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier))return reply({error:"invalid_request"},400,oauthCors);
 const client=await oauthClientMetadata(clientId,env);
 const row=await env.DB.prepare("SELECT * FROM oauth_codes WHERE code_hash=? AND client_id=? AND redirect_uri=? AND used_at IS NULL AND expires_at>?").bind(await hash(code),clientId,redirect,now).first();
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)),computed=b64uText(digest);
 if(!client||!row||row.resource_uri!==resource||row.code_challenge_method!=="S256"||!sameSecret(computed,row.code_challenge))return reply({error:"invalid_grant"},400,oauthCors);
 const used=await env.DB.prepare("UPDATE oauth_codes SET used_at=? WHERE code_hash=? AND used_at IS NULL AND expires_at>? RETURNING code_hash").bind(now,await hash(code),now).first();
 if(!used)return reply({error:"invalid_grant"},400,oauthCors);
 const token=random(32),expires=now+2592000;
 await env.DB.prepare("INSERT INTO mcp_access_tokens(token_hash,created_at,expires_at,revoked_at,resource_uri) VALUES(?,?,?,NULL,?)").bind(await hash(token),now,expires,resource).run();
 return reply({access_token:token,token_type:"Bearer",expires_in:2592000,scope:"mcp"},200,oauthCors);
}
if(p==="/admin/login"&&request.method==="GET")return new Response(ownerLoginPage,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
if(p==="/admin/login"&&request.method==="POST"){
 const ip=request.headers.get("cf-connecting-ip")||"unknown",ipHash=await hash(ip+(env.MCP_TOKEN||""));
 const attempt=await env.DB.prepare("INSERT INTO mcp_auth_attempts(ip_hash,window_started_at,attempts) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_started_at=CASE WHEN excluded.window_started_at-mcp_auth_attempts.window_started_at>=60 THEN excluded.window_started_at ELSE mcp_auth_attempts.window_started_at END,attempts=CASE WHEN excluded.window_started_at-mcp_auth_attempts.window_started_at>=60 THEN 1 ELSE mcp_auth_attempts.attempts+1 END RETURNING attempts").bind(ipHash,now).first();
 if(attempt&&attempt.attempts>8)return reply({error:"تلاش بیش از حد؛ یک دقیقه دیگر امتحان کن."},429);
 const b=await parseBody(request),owner=await env.DB.prepare("SELECT password_salt,password_hash FROM mcp_owner_auth WHERE id=1").first();
 if(!owner?.password_hash||typeof b?.password!=="string"||!sameSecret(await passwordKey(b.password,owner.password_salt),owner.password_hash))return reply({error:"رمز مالک نادرست است."},401);
 const s=await browserSession(request,env,true);
 await env.DB.prepare("UPDATE browser_sessions SET owner_authenticated_at=? WHERE id=?").bind(now,s.id).run();
 await env.DB.prepare("UPDATE devices SET session_id=? WHERE state!='deleted'").bind(s.id).run();
 await env.DB.prepare("UPDATE jobs SET owner_session_id=? WHERE device_id IN (SELECT id FROM devices WHERE state!='deleted')").bind(s.id).run();
 await env.DB.prepare("UPDATE auto_approval_grants SET session_id=?,updated_at=? WHERE revoked_at IS NULL").bind(s.id,now).run();
 await env.DB.prepare("UPDATE auto_approval_events SET session_id=? WHERE device_id IN (SELECT id FROM devices WHERE state!='deleted')").bind(s.id).run();
 const headers={...cors,"cache-control":"no-store"};if(s.cookie)headers["set-cookie"]=s.cookie;
 return new Response(JSON.stringify({ok:true}),{headers});
}
if(p==="/admin/logout"&&request.method==="POST"){
 const s=await browserSession(request,env,false);if(s)await env.DB.prepare("UPDATE browser_sessions SET owner_authenticated_at=NULL WHERE id=?").bind(s.id).run();
 return new Response(JSON.stringify({ok:true}),{headers:{...cors,"set-cookie":"mmd_session=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict"}});
}
if(p==="/admin/enrollments"&&request.method==="GET"){
 const s=await ownerSession(request);if(!s)return Response.redirect(origin+"/admin/login",303);
 const rows=await env.DB.prepare("SELECT id,identity_json,created_at FROM device_enrollments WHERE verified_at IS NOT NULL AND approved_at IS NULL AND rejected_at IS NULL AND expires_at>? ORDER BY created_at DESC").bind(now).all();
 const items=(rows.results||[]).map(x=>{let z={};try{z=JSON.parse(x.identity_json)}catch{};return '<article class="item"><h3>'+htmlEscape(z.name||z.hostname||"دستگاه جدید")+'</h3><p class="muted">'+htmlEscape(z.os||"unknown")+' · '+htmlEscape(z.platform||"")+' · '+htmlEscape(z.arch||"")+'</p><pre>'+htmlEscape(JSON.stringify(z,null,2))+'</pre><button class="btn yes" data-id="'+htmlEscape(x.id)+'" data-approve="1">تأیید دستگاه</button><button class="btn no" data-id="'+htmlEscape(x.id)+'" data-approve="0">رد</button></article>'}).join("");
 const page='<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مدیریت دستگاه‌ها</title><style>body{margin:0;padding:24px;background:#080d16;color:#e5edf8;font:15px system-ui}.wrap{max-width:900px;margin:auto}.item{background:#111c2b;border:1px solid #293b53;border-radius:14px;padding:18px;margin:12px 0}.muted{color:#9aabc1}.btn{padding:10px 18px;border:0;border-radius:9px;margin:8px 4px;cursor:pointer}.yes{background:#16a34a;color:white}.no{background:#991b1b;color:white}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style><main class="wrap"><h1>دستگاه‌های در انتظار تأیید</h1><p class="muted">هر دستگاه با کلید رمزنگاری اختصاصی شناسایی می‌شود. اطلاعات سیستم فقط برای شناسایی خوانده می‌شود؛ هیچ فرمانی پیش از تأیید اجرا نمی‌شود.</p><div id="list">'+items+'</div><a href="/">بازگشت به داشبورد</a></main><script>document.getElementById("list").addEventListener("click",async e=>{const b=e.target.closest("button[data-id]");if(!b)return;const yes=b.dataset.approve==="1";const r=await fetch("/api/enrollments/"+(yes?"approve":"reject"),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:b.dataset.id})});const d=await r.json();if(!r.ok)alert(d.error||"خطا");location.reload()});</script></html>';
 return new Response(page,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
}
if(p.startsWith("/api/")||p==="/"){
 const s=await ownerSession(request);
 if(!s)return p.startsWith("/api/")?reply({error:"owner_auth_required"},401):new Response(ownerLoginPage,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
}
if(p==="/"&&request.method==="GET"){
 const s=await ownerSession(request);
 const injected=PAGE.replace("</body>",'<script>(function(){var e=document.getElementById("pairArea");if(e)e.style.display="none";var d=document.getElementById("description");if(d)d.textContent="برای افزودن دستگاه جدید، Agent را اجرا کن و درخواست آن را از بخش مدیریت و تأیید دستگاه‌های جدید تأیید کن.";var n=document.createElement("div");n.style.cssText="margin:14px auto;padding:16px;max-width:760px;background:#10243a;border:1px solid #31516f;border-radius:12px;text-align:center;color:#e5edf8";n.innerHTML="<a href=/admin/enrollments>مدیریت و تأیید دستگاه‌های جدید</a> &nbsp;·&nbsp; <button id=ownerLogout>خروج مدیر</button>";n.querySelector("a").style.cssText="color:#93c5fd;font-weight:700";n.querySelector("button").style.cssText="background:#334155;color:white;border:0;border-radius:8px;padding:8px 12px";document.body.insertBefore(n,document.body.firstChild);document.getElementById("ownerLogout").onclick=async()=>{await fetch("/admin/logout",{method:"POST"});location.href="/admin/login"}})();</script></body>');
 return new Response(injected,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","content-security-policy":"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'","referrer-policy":"no-referrer","x-content-type-options":"nosniff",...(s?.cookie?{"set-cookie":s.cookie}:{})}});
}
if(p==="/api/enrollments"&&request.method==="GET"){
 const rows=await env.DB.prepare("SELECT id,identity_json,created_at FROM device_enrollments WHERE verified_at IS NOT NULL AND approved_at IS NULL AND rejected_at IS NULL AND expires_at>? ORDER BY created_at DESC").bind(now).all();
 const enrollments=(rows.results||[]).map(x=>{let identity={};try{identity=JSON.parse(x.identity_json)}catch{};return {id:x.id,identity,name:identity.name||identity.hostname||null,os:identity.os||null,platform:identity.platform||null,arch:identity.arch||null,created_at:x.created_at}});
 return reply({enrollments});
}
if((p==="/api/enrollments/approve"||p==="/api/enrollments/reject")&&request.method==="POST"){
 const s=await ownerSession(request),b=await parseBody(request);
 if(!b||typeof b.id!=="string")return reply({error:"invalid_enrollment"},400);
 const e=await env.DB.prepare("SELECT * FROM device_enrollments WHERE id=? AND verified_at IS NOT NULL AND approved_at IS NULL AND rejected_at IS NULL AND expires_at>?").bind(b.id,now).first();
 if(!e)return reply({error:"enrollment_not_found"},404);
 if(p.endsWith("/reject")){await env.DB.prepare("UPDATE device_enrollments SET rejected_at=?,session_id=? WHERE id=? AND rejected_at IS NULL").bind(now,s.id,e.id).run();return reply({ok:true,rejected:true});}
 const deviceId=e.device_id||(await hash(e.public_key)).slice(0,24),key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.AGENT_TOKEN),{name:"HMAC",hash:"SHA-256"},false,["sign"]),token=hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode("mmd-device:"+deviceId+":"+e.public_key)));
 let identity={};try{identity=JSON.parse(e.identity_json)}catch{}
 const deviceName=identity.name||identity.hostname||("Device "+deviceId.slice(0,6)),deviceOS=identity.os||"unknown",tokenHash=await hash(token);
 if(e.device_id){
  const current=await env.DB.prepare("SELECT id FROM devices WHERE id=? AND state!='deleted'").bind(deviceId).first();
  if(!current)return reply({error:"existing_device_not_found_or_deleted"},409);
  await env.DB.prepare("UPDATE devices SET session_id=?,token_hash=?,state='running',last_seen=?,version=?,name=?,os=?,public_key=?,identity_json=?,approved_at=?,enrollment_status='approved' WHERE id=? AND state!='deleted'").bind(s.id,tokenHash,now,"3.0.0",deviceName,deviceOS,e.public_key,e.identity_json,now,deviceId).run();
 }else{
  await env.DB.prepare("INSERT OR IGNORE INTO devices(id,session_id,token_hash,state,paired_at,last_seen,version,name,os,public_key,identity_json,approved_at,enrollment_status) VALUES(?,?,?,'running',?,?,?, ?,?,?,?,?,'approved')").bind(deviceId,s.id,tokenHash,now,now,"3.0.0",deviceName,deviceOS,e.public_key,e.identity_json,now).run();
 }
 await env.DB.prepare("UPDATE device_enrollments SET approved_at=?,device_id=?,session_id=? WHERE id=? AND approved_at IS NULL").bind(now,deviceId,s.id,e.id).run();
 return reply({ok:true,device_id:deviceId});
}
if(p==="/agent/enroll/start"&&request.method==="POST"){
 const b=await parseBody(request),pub=typeof b?.public_key==="string"?b.public_key:"";
 let keyBytes;try{keyBytes=b64uBytes(pub)}catch{return reply({error:"invalid_public_key"},400)}
 if(keyBytes.length!==32||!b.identity||typeof b.identity!=="object")return reply({error:"invalid_enrollment"},400);
 const identity=JSON.stringify(b.identity);if(identity.length>8192)return reply({error:"identity_too_large"},413);
 const legacyToken=bearer(request),legacyDevice=legacyToken?await env.DB.prepare("SELECT id,session_id FROM devices WHERE token_hash=? AND state!='deleted'").bind(await hash(legacyToken)).first():null;
 const existing=await env.DB.prepare("SELECT id,challenge,expires_at,approved_at,rejected_at,device_id FROM device_enrollments WHERE public_key=?").bind(pub).first();
 let id,challenge;
 if(existing){
  id=existing.id;
  if(existing.approved_at){if(existing.device_id){const active=await env.DB.prepare("SELECT id FROM devices WHERE id=? AND state!='deleted'").bind(existing.device_id).first();if(!active)return reply({error:"device_revoked"},403);let identityData={};try{identityData=JSON.parse(identity)}catch{};await env.DB.prepare("UPDATE devices SET identity_json=?,name=?,os=?,last_seen=? WHERE id=?").bind(identity,identityData.name||identityData.hostname||("Device "+existing.device_id.slice(0,6)),identityData.os||"unknown",now,existing.device_id).run();await env.DB.prepare("UPDATE device_enrollments SET identity_json=? WHERE id=?").bind(identity,id).run();}return reply({enrollment_id:id,already_approved:true,device_id:existing.device_id||null});}
  if(existing.device_id&&legacyDevice&&existing.device_id!==legacyDevice.id)return reply({error:"device_key_already_linked"},409);
  challenge=existing.challenge;
  if(existing.rejected_at||existing.expires_at<=now){
   challenge=random(32);
   await env.DB.prepare("UPDATE device_enrollments SET identity_json=?,challenge=?,created_at=?,expires_at=?,verified_at=NULL,approved_at=NULL,rejected_at=NULL,device_id=COALESCE(?,device_id),claim_challenge=NULL,claim_expires_at=NULL,claimed_at=NULL,session_id=COALESCE(?,session_id) WHERE id=?").bind(identity,challenge,now,now+900,legacyDevice?.id||null,legacyDevice?.session_id||null,id).run();
  }else if(legacyDevice&&!existing.device_id){
   await env.DB.prepare("UPDATE device_enrollments SET device_id=?,session_id=? WHERE id=?").bind(legacyDevice.id,legacyDevice.session_id,id).run();
  }
 }else{
  id=random(16);challenge=random(32);
  await env.DB.prepare("INSERT INTO device_enrollments(id,public_key,identity_json,challenge,created_at,expires_at,device_id,session_id) VALUES(?,?,?,?,?,?,?,?)").bind(id,pub,identity,challenge,now,now+900,legacyDevice?.id||null,legacyDevice?.session_id||null).run();
 }
 return reply({enrollment_id:id,challenge,device_id:legacyDevice?.id||existing?.device_id||null,expires_in:900});
}
if(p==="/agent/enroll/complete"&&request.method==="POST"){
 const b=await parseBody(request),e=await env.DB.prepare("SELECT * FROM device_enrollments WHERE id=? AND rejected_at IS NULL AND expires_at>?").bind(b?.enrollment_id||"",now).first();
 if(!e)return reply({error:"enrollment_expired"},410);
 if(e.verified_at)return reply({ok:true,status:"pending_owner_approval"});
 if(!await verifyDeviceSignature(e.public_key,b?.signature,"mmd-enroll|"+e.id+"|"+e.challenge))return reply({error:"invalid_enrollment_proof"},401);
 await env.DB.prepare("UPDATE device_enrollments SET verified_at=? WHERE id=? AND verified_at IS NULL").bind(now,e.id).run();
 return reply({ok:true,status:"pending_owner_approval"});
}
if(p==="/agent/enroll/status"&&request.method==="POST"){
 const b=await parseBody(request),e=await env.DB.prepare("SELECT id,approved_at,rejected_at,expires_at FROM device_enrollments WHERE id=?").bind(b?.enrollment_id||"").first();
 if(!e||e.expires_at<=now)return reply({error:"enrollment_expired"},410);
 if(e.rejected_at)return reply({status:"rejected"});
 if(!e.approved_at)return reply({status:"pending"});
 const challenge=random(32);await env.DB.prepare("UPDATE device_enrollments SET claim_challenge=?,claim_expires_at=? WHERE id=?").bind(challenge,now+120,e.id).run();
 return reply({status:"approved",challenge});
}
if(p==="/agent/enroll/claim"&&request.method==="POST"){
 const b=await parseBody(request),e=await env.DB.prepare("SELECT * FROM device_enrollments WHERE id=? AND approved_at IS NOT NULL AND rejected_at IS NULL AND claim_expires_at>?").bind(b?.enrollment_id||"",now).first();
 if(!e||!await verifyDeviceSignature(e.public_key,b?.signature,"mmd-claim|"+e.id+"|"+e.claim_challenge))return reply({error:"invalid_claim_proof"},401);
 const deviceId=e.device_id||(await hash(e.public_key)).slice(0,24),key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.AGENT_TOKEN),{name:"HMAC",hash:"SHA-256"},false,["sign"]),token=hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode("mmd-device:"+deviceId+":"+e.public_key)));
 await env.DB.prepare("UPDATE device_enrollments SET claimed_at=? WHERE id=?").bind(now,e.id).run();
 return reply({device_id:deviceId,device_token:token,paired:true});
}
if(p.startsWith("/agent/pair")||p==="/api/pair-code")return reply({error:"pair_code_removed",message:"Use cryptographic device enrollment."},410);

const SETUP_PAGE = "<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"color-scheme\" content=\"dark\"><title>تنظیم رمز مالک</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#080d16;color:#e5edf8;font:15px system-ui,Segoe UI,sans-serif}.card{width:min(440px,100%);background:#111c2b;border:1px solid #293b53;border-radius:20px;padding:26px}h1{font-size:23px;margin:0 0 8px}.muted{color:#9aabc1;line-height:1.9}label{display:block;margin:14px 0 7px}input{width:100%;padding:14px;border:1px solid #42546d;border-radius:11px;background:#080d16;color:white;font-size:16px}button{width:100%;margin-top:20px;padding:14px;border:0;border-radius:11px;background:#2563eb;color:white;font-size:16px;font-weight:700}.msg{display:none;margin-top:16px;padding:12px;border-radius:10px;line-height:1.8}.err{display:block;background:#451a22;color:#fecaca}.ok{display:block;background:#123524;color:#bbf7d0}</style></head><body><main class=\"card\"><h1>تنظیم رمز مالک</h1><p class=\"muted\">کد راه‌اندازی یک‌بارمصرف و رمز جدید را وارد کن. رمز باید حداقل ۱۴ نویسه داشته باشد.</p><form id=\"f\"><label>کد راه‌اندازی</label><input id=\"code\" required autocomplete=\"off\"><label>رمز جدید</label><input id=\"pw\" type=\"password\" minlength=\"14\" maxlength=\"256\" required autocomplete=\"new-password\"><label>تکرار رمز</label><input id=\"pw2\" type=\"password\" minlength=\"14\" maxlength=\"256\" required autocomplete=\"new-password\"><button id=\"btn\">ذخیره رمز</button></form><div id=\"msg\" class=\"msg\" role=\"status\"></div></main><script>const f=document.getElementById(\"f\"),msg=document.getElementById(\"msg\"),btn=document.getElementById(\"btn\");f.addEventListener(\"submit\",async e=>{e.preventDefault();const password=document.getElementById(\"pw\").value;if(password!==document.getElementById(\"pw2\").value){msg.className=\"msg err\";msg.textContent=\"تکرار رمز مطابقت ندارد.\";return}btn.disabled=true;try{const r=await fetch(\"/mcp/auth/setup\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({setup_code:document.getElementById(\"code\").value,password})});const d=await r.json();if(!r.ok)throw Error(d.error===\"setup_internal_error\"?\"خطا در مرحله \"+d.stage+\" (\"+d.reason+\")\":(d.error||\"ذخیره ناموفق بود\"));msg.className=\"msg ok\";msg.textContent=\"رمز با موفقیت ذخیره شد.\";f.reset()}catch(e){msg.className=\"msg err\";msg.textContent=e.message}finally{btn.disabled=false}});</script></body></html>";
 if(p==="/setup"&&request.method==="GET")return new Response(SETUP_PAGE,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
 if(p==="/health"){const d=await env.DB.prepare("SELECT id FROM devices WHERE state='running' AND last_seen>? ORDER BY last_seen DESC LIMIT 1").bind(now-45).first();return reply({ok:true,service:"ssh-gateway",agent:d?"online":"offline",mcp:true,pairing:false});}
 
 if(p==="/mcp/auth/setup"&&request.method==="POST"){
  let stage="parse_request";
  try{
   const b=await parseBody(request);
   stage="read_owner_record";
   const row=await env.DB.prepare("SELECT setup_hash,password_hash FROM mcp_owner_auth WHERE id=1").first();
   if(!row||row.password_hash||!sameSecret(await hash(String(b?.setup_code||"")),row.setup_hash||""))return reply({error:"کد راه‌اندازی نامعتبر یا قبلاً مصرف شده است."},401);
   stage="validate_password";
   if(typeof b.password!=="string"||b.password.length<14||b.password.length>256)return reply({error:"رمز باید بین ۱۴ تا ۲۵۶ نویسه باشد."},400);
   stage="derive_password";
   const salt=random(16),ph=await passwordKey(b.password,salt);
   stage="save_owner_record";
   const saved=await env.DB.prepare("UPDATE mcp_owner_auth SET password_salt=?,password_hash=?,setup_hash=NULL,created_at=? WHERE id=1 AND password_hash IS NULL AND setup_hash=?").bind(salt,ph,now,row.setup_hash).run();
   if(!saved.meta?.changes)return reply({error:"راه‌اندازی قبلاً انجام شده است."},409);
   return reply({ok:true});
  }catch(e){
   console.error("mcp_setup_failed",stage,e?.name||"Error",String(e));
   return reply({error:"setup_internal_error",stage,reason:e?.name||"Error"},500);
  }
 }
 if(p==="/mcp/auth/login"&&request.method==="POST"){
  const ip=request.headers.get("cf-connecting-ip")||"unknown",ipHash=await hash(ip+env.MCP_TOKEN);
  const attempt=await env.DB.prepare("INSERT INTO mcp_auth_attempts(ip_hash,window_started_at,attempts) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_started_at=CASE WHEN excluded.window_started_at-mcp_auth_attempts.window_started_at>=60 THEN excluded.window_started_at ELSE mcp_auth_attempts.window_started_at END,attempts=CASE WHEN excluded.window_started_at-mcp_auth_attempts.window_started_at>=60 THEN 1 ELSE mcp_auth_attempts.attempts+1 END RETURNING attempts").bind(ipHash,now).first();
  if(attempt&&attempt.attempts>8)return reply({error:"تلاش بیش از حد؛ یک دقیقه دیگر امتحان کنید."},429);
  const b=await parseBody(request),row=await env.DB.prepare("SELECT password_salt,password_hash FROM mcp_owner_auth WHERE id=1").first();
  if(!row?.password_hash||typeof b?.password!=="string"||!sameSecret(await passwordKey(b.password,row.password_salt),row.password_hash))return reply({error:"رمز عبور نادرست است."},401);
  const token=random(32),expires=now+2592000;
  await env.DB.prepare("INSERT INTO mcp_access_tokens(token_hash,created_at,expires_at,revoked_at) VALUES(?,?,?,NULL)").bind(await hash(token),now,expires).run();
  return reply({access_token:token,token_type:"Bearer",expires_in:2592000});
 }
 if(p==="/mcp/auth/revoke"&&request.method==="POST"){
  const token=bearer(request);if(!token)return reply({error:"unauthorized"},401);
  await env.DB.prepare("UPDATE mcp_access_tokens SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(now,await hash(token)).run();
  return reply({ok:true,revoked:true});
 }
 
 if(p==="/agent/pair/init"&&request.method==="POST"){
 const b=await parseBody(request);
 if(!b||typeof b.code!=="string"||!/^[0-9]{8}$/.test(b.code)||typeof b.secret!=="string"||b.secret.length<32||b.secret.length>128)return reply({error:"invalid pairing request"},400);
 const previousDevice=await deviceFromToken(request,env);
 if(previousDevice)await env.DB.prepare("UPDATE devices SET state='stopped' WHERE id=?").bind(previousDevice.id).run();
 await env.DB.prepare("DELETE FROM agent_pair_requests WHERE expires_at<=? OR used_at IS NOT NULL").bind(now).run();
 try{await env.DB.prepare("INSERT INTO agent_pair_requests(code_hash,secret_hash,session_id,created_at,expires_at,used_at) VALUES(?,?,NULL,?,?,NULL)").bind(await hash(b.code),await hash(b.secret),now,now+180).run();}
 catch{return reply({error:"pairing code collision; restart the app to generate another code"},409);}
 return reply({ok:true,expires_in:180});
 }
 if(p==="/agent/pair/complete"&&request.method==="POST"){
 const b=await parseBody(request);
 if(!b||typeof b.code!=="string"||!/^[0-9]{8}$/.test(b.code)||typeof b.secret!=="string")return reply({error:"invalid pairing request"},400);
 const codeHash=await hash(b.code),secretHash=await hash(b.secret);
 const pending=await env.DB.prepare("SELECT session_id FROM agent_pair_requests WHERE code_hash=? AND secret_hash=? AND used_at IS NULL AND expires_at>?").bind(codeHash,secretHash,now).first();
 if(!pending)return reply({error:"pairing request expired or invalid"},410);
 if(!pending.session_id)return reply({paired:false,waiting_for_website:true},202);
 const claimed=await env.DB.prepare("UPDATE agent_pair_requests SET used_at=? WHERE code_hash=? AND secret_hash=? AND session_id=? AND used_at IS NULL AND expires_at>? RETURNING session_id").bind(now,codeHash,secretHash,pending.session_id,now).first();
 if(!claimed)return reply({error:"pairing request already completed"},409);
 const id=random(12),token=random(32);
 await env.DB.prepare("INSERT INTO devices(id,session_id,token_hash,state,paired_at,last_seen,version) VALUES(?,?,?,'running',?,?,?)").bind(id,claimed.session_id,await hash(token),now,now,"2.1.0").run();
 return reply({device_id:id,device_token:token,paired:true});
 }
 if(p==="/agent/pair"&&request.method==="POST"){const b=await parseBody(request);if(!b||typeof b.code!=="string"||!/^\d{8}$/.test(b.code))return reply({error:"invalid pairing code"},400);const codeHash=await hash(b.code),pair=await env.DB.prepare("UPDATE pair_codes SET used_at=? WHERE code_hash=? AND used_at IS NULL AND expires_at>? RETURNING session_id").bind(now,codeHash,now).first();if(!pair)return reply({error:"pairing code expired or already used"},401);const id=random(12),token=random(32);await env.DB.prepare("INSERT INTO devices(id,session_id,token_hash,state,paired_at,last_seen,version) VALUES(?,?,?,'running',?,?,?)").bind(id,pair.session_id,await hash(token),now,now,"2.0.0").run();return reply({device_id:id,device_token:token,paired:true});}
 if(p==="/agent/unpair"&&request.method==="POST"){const d=await deviceFromToken(request,env);if(!d)return reply({error:"unauthorized"},401);await env.DB.prepare("UPDATE devices SET state='stopped' WHERE id=?").bind(d.id).run();return reply({ok:true,unpaired:true});}
 if(p==="/agent/poll"&&request.method==="POST"){const d=await deviceFromToken(request,env);if(d){const info=await parseBody(request)||{},os=typeof info.os==="string"&&["windows","linux"].includes(info.os)?info.os:null,version=typeof info.version==="string"?info.version.slice(0,32):null;await env.DB.prepare("UPDATE devices SET last_seen=?,version=COALESCE(?,version),os=COALESCE(?,os) WHERE id=?").bind(now,version,os,d.id).run();if(d.state!=="running")return reply({job:null,state:d.state});const job=await env.DB.prepare("SELECT id,command,approval_status FROM jobs WHERE status='queued' AND owner_session_id=? AND device_id=? ORDER BY created_at LIMIT 1").bind(d.session_id,d.id).first();if(!job)return reply({job:null,state:"running"});const changed=await env.DB.prepare("UPDATE jobs SET status='running',updated_at=? WHERE id=? AND status='queued' RETURNING id").bind(now,job.id).first();return reply({job:changed?job:null,state:"running"});}
 if(bearer(request)===env.AGENT_TOKEN){await env.DB.prepare("UPDATE agent_state SET last_seen=?,version=? WHERE id=1").bind(now,"legacy-agent").run();const job=await env.DB.prepare("SELECT id,command FROM jobs WHERE status='queued' AND owner_session_id IS NULL ORDER BY created_at LIMIT 1").first();if(!job)return reply({job:null});await env.DB.prepare("UPDATE jobs SET status='running',updated_at=? WHERE id=? AND status='queued'").bind(now,job.id).run();return reply({job});}return reply({error:"unauthorized"},401);}
 if(p==="/agent/approval"&&request.method==="POST"){
 const d=await deviceFromToken(request,env);if(!d||d.state!=="running")return reply({error:"unauthorized"},401);
 const b=await parseBody(request);
 if(!b||typeof b.id!=="string"||!["approve","reject"].includes(b.decision))return reply({error:"bad approval request"},400);
 const row=await env.DB.prepare("SELECT approval_status,approval_source FROM jobs WHERE id=? AND owner_session_id=? AND device_id=? AND device_id=? AND status='running'").bind(b.id,d.session_id,d.id).first();
 if(!row)return reply({error:"job not found"},404);
 const wanted=b.decision==="approve"?"approved":"rejected";
 if(row.approval_status==="pending")await env.DB.prepare("UPDATE jobs SET approval_status=?,approval_source='local',updated_at=? WHERE id=? AND owner_session_id=? AND device_id=? AND approval_status='pending'").bind(wanted,now,b.id,d.session_id,d.id).run();
 const final=await env.DB.prepare("SELECT approval_status,approval_source FROM jobs WHERE id=? AND owner_session_id=?").bind(b.id,d.session_id,d.id).first();
 return reply({ok:true,approval_status:final.approval_status,approval_source:final.approval_source});
 }
 if(p==="/agent/result"&&request.method==="POST"){
 let stage="authenticate";
 try{
  const d=await deviceFromToken(request,env),legacy=!d&&bearer(request)===env.AGENT_TOKEN;
  if(!d&&!legacy)return reply({error:"unauthorized"},401);
  stage="parse_body";
  const b=await parseBody(request);
  if(!b||typeof b.id!=="string"||typeof b.output!=="string")return reply({error:"bad request"},400);
  if(d){
   stage="validate_device_and_job";
   if(d.state!=="running")return reply({error:"device is unpaired"},401);
   const row=await env.DB.prepare("SELECT approval_status,approval_source FROM jobs WHERE id=? AND owner_session_id=? AND device_id=? AND status='running'").bind(b.id,d.session_id,d.id).first();
   if(!row)return reply({error:"job not found"},404);
   const rejected=b.exit_code===125&&row.approval_status==="rejected";
   if(!rejected&&(row.approval_status!=="approved"||!["local","auto"].includes(row.approval_source)))return reply({error:"command requires approval"},403);
  }
  stage="persist_result";
  const saved=await env.DB.prepare("UPDATE jobs SET status=?,output=?,exit_code=?,updated_at=? WHERE id=?").bind(b.exit_code===125?"rejected":"completed",b.output.slice(0,30000),Number.isInteger(b.exit_code)?b.exit_code:-1,now,b.id).run();
  if(!saved.meta?.changes)return reply({error:"job_update_missing"},404);
  if(d){
   stage="prune_history";
   await env.DB.prepare("DELETE FROM jobs WHERE device_id=? AND status IN ('completed','rejected','failed') AND id NOT IN (SELECT id FROM jobs WHERE device_id=? AND status IN ('completed','rejected','failed') ORDER BY created_at DESC LIMIT 50)").bind(d.id,d.id).run();
  }
  return reply({ok:true});
 }catch(e){
  console.error("agent_result_failed",stage,e?.name||"Error",String(e));
  return reply({error:"result_upload_failed",stage,reason:e?.name||"Error"},500);
 }
}

if(p==="/"){const s=await browserSession(request,env,true);return new Response(PAGE,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","content-security-policy":"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'","referrer-policy":"no-referrer","x-content-type-options":"nosniff",...(s.cookie?{"set-cookie":s.cookie}:{})}});}
 if(p.startsWith("/api/")){const s=await browserSession(request,env,false);if(!s)return reply({error:"session expired; reload the page"},401);
 if(p==="/api/devices"&&request.method==="GET"){const devices=await browserDevices(s,env);return reply({devices:devices.map(d=>({...d,online:d.state==="running"&&now-d.last_seen<45}))});}
 if(p==="/api/device-name"&&request.method==="POST"){const b=await parseBody(request),name=typeof b?.name==="string"?b.name.trim().slice(0,40):"";if(!name)return reply({error:"Device name required (1-40 chars)"},400);const d=await browserDevice(s,env,b.device_id);if(!d)return reply({error:"device not found"},404);await env.DB.prepare("UPDATE devices SET name=? WHERE id=? AND session_id=?").bind(name,d.id,s.id).run();return reply({ok:true,id:d.id,name});}
 if(p==="/api/device-delete"&&request.method==="POST"){const b=await parseBody(request),d=await browserDevice(s,env,b?.device_id);if(!d)return reply({error:"device not found"},404);const total=await env.DB.prepare("SELECT COUNT(*) AS count FROM devices WHERE session_id=? AND state!='deleted'").bind(s.id).first();if(Number(total?.count||0)<=1)return reply({error:"آخرین دستگاه نشست قابل حذف نیست."},409);if(d.state==="running"&&now-d.last_seen<45)return reply({error:"این دستگاه هنوز آنلاین است؛ ابتدا Agent آن را متوقف یا قطع کنید."},409);const active=await env.DB.prepare("SELECT COUNT(*) AS count FROM jobs WHERE owner_session_id=? AND device_id=? AND status IN ('queued','running')").bind(s.id,d.id).first();if(Number(active?.count||0)>0)return reply({error:"این دستگاه فرمان در صف یا در حال اجرا دارد؛ پس از پایان فرمان‌ها دوباره تلاش کنید."},409);await env.DB.prepare("UPDATE auto_approval_grants SET revoked_at=?,updated_at=? WHERE session_id=? AND device_id=? AND revoked_at IS NULL").bind(now,now,s.id,d.id).run();const invalidToken=await hash(random(32));const gone=await env.DB.prepare("UPDATE devices SET state='deleted',token_hash=? WHERE id=? AND session_id=? AND state!='deleted'").bind(invalidToken,d.id,s.id).run();if(!gone.meta?.changes)return reply({error:"device not found"},404);return reply({ok:true,removed_device_id:d.id,credential_revoked:true,history_retained:true,audit_preserved:true});}
 if(p==="/api/status"&&request.method==="GET"){const d=await browserDevice(s,env,u.searchParams.get("device_id"));return reply({device:d?{id:d.id,name:d.name}:null,state:d?.state||"stopped",online:!!d&&d.state==="running"&&now-d.last_seen<45,last_seen:d?.last_seen||0});}
 if(p==="/api/pair-code"&&request.method==="POST"){
 const b=await parseBody(request);if(!b||typeof b.code!=="string"||!/^[0-9]{8}$/.test(b.code))return reply({error:"کد باید دقیقاً ۸ رقم باشد."},400);
 const ip=request.headers.get("cf-connecting-ip")||"unknown",ipHash=await hash(ip+env.MCP_TOKEN);
 const attempt=await env.DB.prepare("SELECT window_started_at,attempts FROM agent_pair_attempts WHERE ip_hash=?").bind(ipHash).first();
 if(attempt&&now-attempt.window_started_at<60&&attempt.attempts>=10)return reply({error:"تعداد تلاش‌ها زیاد است؛ یک دقیقه دیگر دوباره امتحان کنید."},429);
 if(attempt&&now-attempt.window_started_at<60)await env.DB.prepare("UPDATE agent_pair_attempts SET attempts=attempts+1 WHERE ip_hash=?").bind(ipHash).run();
 else await env.DB.prepare("INSERT INTO agent_pair_attempts(ip_hash,window_started_at,attempts) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_started_at=excluded.window_started_at,attempts=1").bind(ipHash,now).run();
 const codeHash=await hash(b.code);
const prior=await env.DB.prepare("SELECT session_id FROM agent_pair_requests WHERE code_hash=? AND used_at IS NULL AND expires_at>?").bind(codeHash,now).first();
if(prior?.session_id===s.id)return reply({ok:true,message:"این کد قبلاً برای همین نشست تأیید شده است."});
if(prior?.session_id)return reply({error:"این کد قبلاً در نشست دیگری استفاده شده است."},409);
const paired=await env.DB.prepare("UPDATE agent_pair_requests SET session_id=? WHERE code_hash=? AND session_id IS NULL AND used_at IS NULL AND expires_at>? RETURNING code_hash").bind(s.id,codeHash,now).first();
 if(!paired)return reply({error:"کد نامعتبر است یا منقضی شده است."},401);
 return reply({ok:true,message:"کد تأیید شد؛ برنامه ویندوز اتصال را تکمیل می‌کند."});
 }
 if(p==="/api/auto-approval"&&request.method==="GET"){const d=await browserDevice(s,env,u.searchParams.get("device_id"));if(!d)return reply({active:false,remaining_count:0});const g=await env.DB.prepare("SELECT id,initial_count,remaining_count,created_at,expires_at FROM auto_approval_grants WHERE session_id=? AND device_id=? AND revoked_at IS NULL AND expires_at>? AND remaining_count>0 ORDER BY created_at DESC LIMIT 1").bind(s.id,d.id,now).first();return reply({active:!!g,grant:g||null,remaining_count:g?.remaining_count||0});}
if(p==="/api/auto-approval/enable"&&request.method==="POST"){const b=await parseBody(request),d=await browserDevice(s,env,b?.device_id);if(!d||d.state!=="running"||now-d.last_seen>45)return reply({error:"ابتدا Agent ویندوز را اجرا و آنلاین کنید."},409);const count=Number(b?.count);if(!Number.isInteger(count)||count<1||count>500)return reply({error:"تعداد باید بین ۱ تا ۵۰۰ باشد."},400);await env.DB.prepare("UPDATE auto_approval_grants SET revoked_at=?,updated_at=? WHERE session_id=? AND device_id=? AND revoked_at IS NULL AND remaining_count>0").bind(now,now,s.id,d.id).run();const id=random(16),expires=now+86400;await env.DB.prepare("INSERT INTO auto_approval_grants(id,session_id,device_id,initial_count,remaining_count,created_at,expires_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(id,s.id,d.id,count,count,now,expires,now).run();await env.DB.prepare("INSERT INTO auto_approval_events(id,grant_id,session_id,device_id,event,created_at,details) VALUES(?,?,?,?,?,?,?)").bind(random(16),id,s.id,d.id,"enabled",now,JSON.stringify({count})).run();return reply({ok:true,active:true,remaining_count:count,initial_count:count,expires_at:expires});}
if(p==="/api/auto-approval/revoke"&&request.method==="POST"){const b=await parseBody(request),d=await browserDevice(s,env,b?.device_id);if(!d)return reply({ok:true,revoked:0});const changed=await env.DB.prepare("UPDATE auto_approval_grants SET revoked_at=?,updated_at=? WHERE session_id=? AND device_id=? AND revoked_at IS NULL AND remaining_count>0").bind(now,now,s.id,d.id).run();await env.DB.prepare("UPDATE jobs SET approval_status=?,approval_source=NULL,approval_grant_id=NULL,updated_at=? WHERE owner_session_id=? AND device_id=? AND status=? AND approval_source=?").bind("pending",now,s.id,d.id,"queued","auto").run();await env.DB.prepare("INSERT INTO auto_approval_events(id,session_id,device_id,event,created_at,details) VALUES(?,?,?,?,?,?)").bind(random(16),s.id,d.id,"revoked",now,JSON.stringify({changes:changed.meta?.changes||0})).run();return reply({ok:true,revoked:changed.meta?.changes||0,note:"فرمان‌های در حال اجرا متوقف نمی‌شوند؛ فرمان‌های بعدی نیازمند تأیید دستی هستند."});}
if(p==="/api/jobs"&&request.method==="GET"){const deviceId=u.searchParams.get("device_id");const rows=deviceId?await env.DB.prepare("SELECT id,command,status,output,exit_code,created_at,approval_status,approval_source FROM jobs WHERE owner_session_id=? AND device_id=? ORDER BY created_at DESC LIMIT 50").bind(s.id,deviceId).all():await env.DB.prepare("SELECT id,command,status,output,exit_code,created_at,approval_status,approval_source FROM jobs WHERE owner_session_id=? ORDER BY created_at DESC LIMIT 50").bind(s.id).all();return reply({jobs:rows.results||[]});}
 if((p==="/api/approve"||p==="/api/reject")&&request.method==="POST"){
 const b=await parseBody(request);if(!b||typeof b.id!=="string"||b.id.length>64)return reply({error:"شناسه فرمان نامعتبر است."},400);
 if(p==="/api/approve")return reply({error:"برای امنیت، فرمان باید در PowerShell محلی تأیید شود."},403);
 const decision="rejected",device=await browserDevice(s,env,b.device_id);if(!device)return reply({error:"device not found"},404);
 const changed=await env.DB.prepare("UPDATE jobs SET approval_status=?,approval_source='website',updated_at=? WHERE id=? AND owner_session_id=? AND device_id=? AND status='running' AND approval_status='pending'").bind(decision,now,b.id,s.id,device.id).run();
 if(!changed.meta?.changes){const row=await env.DB.prepare("SELECT approval_status FROM jobs WHERE id=? AND owner_session_id=? AND device_id=?").bind(b.id,s.id,device.id).first();if(!row)return reply({error:"فرمان پیدا نشد."},404);return reply({error:"این فرمان قبلاً تعیین تکلیف شده است.",approval_status:row.approval_status},409);}
 return reply({ok:true,approval_status:decision});
 }
 if(p==="/api/start"&&request.method==="POST"){const b=await parseBody(request),d=await browserDevice(s,env,b?.device_id);if(!d)return reply({error:"no paired device"},404);await env.DB.prepare("UPDATE devices SET state='running' WHERE id=?").bind(d.id).run();return reply({ok:true,state:"running"});}
 if(p==="/api/stop"&&request.method==="POST"){const b=await parseBody(request),d=await browserDevice(s,env,b?.device_id);if(!d)return reply({error:"no paired device"},404);await env.DB.prepare("UPDATE devices SET state='stopped' WHERE id=?").bind(d.id).run();return reply({ok:true,state:"stopped"});}
 if(p==="/api/disconnect"&&request.method==="POST"){const b=await parseBody(request),d=await browserDevice(s,env,b?.device_id);if(!d)return reply({ok:true});await env.DB.prepare("UPDATE auto_approval_grants SET revoked_at=?,updated_at=? WHERE session_id=? AND device_id=? AND revoked_at IS NULL").bind(now,now,s.id,d.id).run();await env.DB.prepare("UPDATE jobs SET status='failed',output='Device disconnected before execution',exit_code=-1,updated_at=? WHERE owner_session_id=? AND device_id=? AND status='queued'").bind(now,s.id,d.id).run();const invalidToken=await hash(random(32));await env.DB.prepare("UPDATE devices SET state='stopped',token_hash=? WHERE id=? AND session_id=?").bind(invalidToken,d.id,s.id).run();return reply({ok:true,device_id:d.id,state:'stopped',credential_revoked:true});}
 return reply({error:"not found"},404);}
 return reply({error:"not found"},404);
}};