
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{spawnSync}=require("node:child_process"),{pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"..");
const code=fs.readFileSync(path.join(root,"code/main.js"),"utf8");
const mod=JSON.parse(fs.readFileSync(path.join(root,"mod.json"),"utf8"));
const test=`
const mod=${JSON.stringify({id:mod.id,name:mod.name,url:mod.updateUrl+"/releases/latest"})};
const assert=(v,m)=>{if(!v)throw Error(m)};
const tick=()=>new Promise(r=>setTimeout(r,40));
let copied=[],reject=false;
Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async(url)=>{if(reject)throw Error("No clipboard");copied.push(url)}}});
const row=(id)=>{const p=document.createElement("p");p.className="mod-update";const b=document.createElement("button");b.dataset.modDo="auto-update";b.dataset.mod=id;b.textContent="Update automatically: Off";p.append(b);return p};
const sel='[data-gigabit-copy-release="'+mod.id+'"]';
const manager=document.createElement("section");manager.className="mod-manager";
let own=row(mod.id);const other=row("foreign-mod"),outside=row(mod.id);manager.append(other,own);document.body.append(outside);
let stop;
try {
 stop=installGithubReleaseLink(document);
 assert(!document.querySelector(sel),"button outside native mod manager");
 document.querySelector("#modal").append(manager);await tick();
 const group=()=>own.querySelector(sel),button=()=>group().querySelector("button"),status=()=>group().querySelector("[role=status]"),input=()=>group().querySelector("input");
 assert(group()&&button().textContent==="Copy GitHub link","missing own link");
 assert(button().title===mod.url&&button().getAttribute("aria-label").includes(mod.name),"wrong link or label");
 assert(!other.querySelector(sel)&&!outside.querySelector(sel),"foreign row patched");
 assert(own.querySelectorAll(sel).length===1&&own.querySelector('[data-mod-do=auto-update]').nextElementSibling===group(),"wrong placement or duplicate");
 assert(input().hidden&&status().hidden,"fallback exposed prematurely");
 button().click();await tick();
 assert(copied.length===1&&copied[0]===mod.url&&status().textContent==="Copied!"&&!status().hidden,"clipboard copy failed");
 reject=true;button().click();await tick();
 assert(!input().hidden&&input().readOnly&&input().value===mod.url,"clipboard denial fallback missing");
 assert(document.activeElement===input()&&input().selectionStart===0&&input().selectionEnd===mod.url.length,"fallback not focused and selected");
 reject=false;button().click();await tick();assert(input().hidden&&copied.length===2,"success did not reset fallback");
 // Native rebuild and repeated mutations should never duplicate buttons.
 const replacement=row(mod.id);own.replaceWith(replacement);own=replacement;await tick();
 assert(group()&&own.querySelectorAll(sel).length===1&&input().hidden,"row rebuild failed");
 group().remove();await tick();assert(own.querySelectorAll(sel).length===1,"removed button did not restore");
 const native=own.querySelector('[data-mod-do=auto-update]');native.click();await tick();assert(copied.length===2,"native auto-update caused clipboard access");
 stop();await tick();assert(!document.querySelector(sel),"cleanup failed");
 own.append(document.createElement("span"));await tick();assert(!document.querySelector(sel),"observer still active after cleanup");
 document.body.dataset.result="PASS";
}catch(e){document.body.dataset.result="FAIL: "+e.stack}
`;
const browser=[process.env.BROWSER_PATH,process.platform==="win32"&&path.join(process.env["ProgramFiles(x86)"]||"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe"),"/usr/bin/google-chrome","/usr/bin/chromium","/usr/bin/chromium-browser"].filter(Boolean).find(f=>fs.existsSync(f));
if(!browser)throw Error("Chromium not installed; set BROWSER_PATH");
const tempRoot=path.resolve(os.tmpdir()),dir=fs.mkdtempSync(path.join(tempRoot,"rd-release-link-")),html=path.join(dir,"test.html");
try{
 fs.writeFileSync(html,'<!doctype html><html><meta charset="utf-8"><body><div id="modal"></div><script type="module">'+code+"\n"+test+"</script></body></html>");
 const result=spawnSync(browser,["--headless","--disable-gpu","--no-first-run","--disable-extensions","--disable-background-networking","--no-sandbox","--user-data-dir="+path.join(dir,"profile"),"--virtual-time-budget=5000","--dump-dom",pathToFileURL(html).href],{encoding:"utf8",timeout:45000,maxBuffer:8*1024*1024});
 const status=result.stdout?.match(/<body[^>]*data-result="([^"]+)"/)?.[1];
 if(result.error||result.status!==0||status!=="PASS")throw Error(status||result.error||result.stderr);
 console.log("PASS "+mod.name+": own-row GitHub URL, success and manual fallback, no clipboard until click, rebuild and cleanup");
}finally{
 const resolved=path.resolve(dir);if(path.dirname(resolved)===tempRoot&&path.basename(resolved).startsWith("rd-release-link-"))fs.rmSync(resolved,{recursive:true,force:true});
}
