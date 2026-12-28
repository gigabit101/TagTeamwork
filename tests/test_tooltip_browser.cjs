const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const own = path.resolve(__dirname, "../code/main.js");
const peer = process.argv[2] ? path.resolve(process.argv[2]) : own;
const paths = [
  process.env.BROWSER_PATH,
  process.platform === "win32" && path.join(process.env["ProgramFiles(x86)"] || "C:/Program Files (x86)", "Microsoft/Edge/Application/msedge.exe"),
  process.platform === "win32" && path.join(process.env.ProgramFiles || "C:/Program Files", "Google/Chrome/Application/chrome.exe"),
  "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/usr/bin/microsoft-edge",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].filter(Boolean);
const browser = paths.find(p => fs.existsSync(p));
if (!browser) throw new Error("Chromium/Edge not found; set BROWSER_PATH to a Chromium executable.");

async function browserTest(A, B) {
  const rows = {
    ra:["Squatter's Tax",120,"Ojama tokens generate coins."],
    tt:["Shared Plans",100,"Help your partner."],
    base:["Soul Fusion",95,"Native card."],
    other:["Other Relic",80,"External source."],
    dupA:["Same Name",80,"Same text."],
    dupB:["Same Name",80,"Same text."]
  };
  const content = {artifacts:rows,artifactInfo:{
    ra:{mod:true,relicAtlasSource:"Relic Atlas"},tt:{mod:true,relicAtlasSource:"Tag Teamwork"},
    base:{},other:{mod:true,relicAtlasSource:"AIO Collection"},
    dupA:{mod:true,relicAtlasSource:"Relic Atlas"},dupB:{mod:true,relicAtlasSource:"Tag Teamwork"}
  }};
  const api = {content:()=>content};
  const SOURCE = "[data-relic-atlas-tooltip-source]";
  const chipSelector=".route-relic-chip[data-relic],.run-relic[data-relic],.encounter-pack[data-pack]";
  let tip=null, shown=null, delayed=0, events=0;
  const ok=(condition,message)=>{if(!condition)throw new Error(message);events++;};
  const wait=(ms=0)=>new Promise(resolve=>setTimeout(resolve,ms));
  async function waitUntil(predicate){for(let n=0;n<80;n++){if(predicate())return;await wait(15)}}
  const get=id=>document.getElementById(id);
  const source=()=>tip?.querySelector(SOURCE)?.textContent??null;
  const clearTip=()=>{if(tip)tip.remove();tip=null;shown=null;};
  const draw=(chip,id=chip?.dataset.relic)=>{
    if(!chip){if(tip)tip.hidden=true;shown=null;return}
    if(!tip){tip=document.createElement("div");tip.className="route-relic-hover";tip.setAttribute("role","tooltip");document.body.append(tip)}
    shown=chip;
    tip.classList.toggle("route-pack-hover",!id);
    tip.innerHTML=id?"<h3></h3><div class='route-relic-detail'><p></p></div>":"<h3>Pack</h3><div class='route-pack-detail'>Native pack</div>";
    if(id){tip.querySelector("h3").textContent=rows[id][0];tip.querySelector("p").textContent=rows[id][2]}
    tip.hidden=false;tip.style.transform="";tip.style.top=innerHeight-tip.offsetHeight-8+"px";
  };
  // Native-like route hover uses one node, synchronous innerHTML and a
  // shown===chip early return. delayed mode models a late render/translation.
  document.addEventListener("pointerover",event=>{
    if(event.pointerType&&event.pointerType!=="mouse")return;
    const chip=event.target.closest(chipSelector);
    if(!chip){draw(null);return}
    if(shown===chip)return;
    const id=chip.dataset.relic;
    if(delayed){const ms=delayed;delayed=0;setTimeout(()=>draw(chip,id),ms)}
    else draw(chip,id);
  });
  function pointer(id,type="pointerover"){
    const el=get(id),r=el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:"mouse",clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
  }
  async function check(id,expected){
    pointer(id);await wait(10);
    ok(source()===expected,id+": expected "+expected+", got "+source());
    if(expected){
      ok(tip.querySelectorAll(SOURCE).length===1,"duplicate source");
      ok(tip.getBoundingClientRect().bottom<=innerHeight-7,"source clipped");
    }
  }
  async function run(first,second) {
    clearTip();
    const reusable=get("reuse");
    reusable.dataset.relic="ra";reusable.setAttribute("aria-label","Shop relic: "+rows.ra[0]);
    const stop1=first.installRouteTooltipOrigins(api),stop2=second.installRouteTooltipOrigins(api);
    delayed=35;pointer("ra");await wait(5);
    ok(source()===null,"early pointer fabricated source");
    await waitUntil(()=>tip && source()==="Relic Atlas");ok(source()==="Relic Atlas","late tooltip inserted without new pointer event: source="+source()+" tip="+tip?.innerHTML+" hit="+document.elementFromPoint(get("ra").getBoundingClientRect().left+get("ra").getBoundingClientRect().width/2,get("ra").getBoundingClientRect().top+get("ra").getBoundingClientRect().height/2)?.id);
    ok(tip.getBoundingClientRect().bottom<=innerHeight-7,"late label clipped");
    // Native replacement of tooltip HTML after the initial pointerover.
    draw(get("ra"));await wait(10);
    ok(source()==="Relic Atlas","innerHTML rebuild lost source");
    tip.querySelector("h3").textContent="Impuesto del ocupante";
    tip.querySelector("p").textContent="Texto traducido";
    await wait(10);
    ok(source()==="Relic Atlas","native translation lost confirmed exact source");
    // Native rebuild for a conflicting title must never inherit the old ID.
    tip.querySelector("h3").textContent=rows.tt[0];
    await wait(10);ok(source()===null,"conflicting title attributed to old chip");
    draw(get("ra"));await wait(10);ok(source()==="Relic Atlas","correct content did not restore label");
    tip.hidden=true;await wait(10);ok(source()===null,"hidden tip retained source");
    tip.hidden=false;await wait(10);ok(source()==="Relic Atlas","reopened same chip missing source");
    // Delayed stale native content arrives after pointer has changed.
    delayed=30;pointer("base");pointer("tt");await wait(10);
    ok(source()==="Tag Teamwork","rapid switch did not show current source");
    await waitUntil(()=>tip?.querySelector("h3")?.textContent===rows.base[0]);await wait();ok(source()===null,"stale delayed native content mislabeled");
    draw(get("tt"));await wait(10);ok(source()==="Tag Teamwork","later correct native content did not recover");
    await check("other","AIO Collection");
    await check("base","Base game");
    await check("pack",null);
    await check("dupA",null);
    await check("dupB",null);
    // Recycled DOM node/native shown===chip optimization.
    await check("reuse","Relic Atlas");
    reusable.dataset.relic="tt";reusable.setAttribute("aria-label","Shop relic: "+rows.tt[0]);
    await wait(10);ok(source()===null,"reused data ID mislabeled stale content");
    tip.querySelector("h3").textContent=rows.tt[0];await wait(10);
    ok(source()===null,"partial heading rebuild attributed stale description");
    tip.querySelector("p").textContent=rows.tt[2];await wait(10);
    ok(source()==="Tag Teamwork","completed in-place rebuild did not restore");
    const replaced=reusable.cloneNode(true);
    replaced.dataset.relic="other";replaced.setAttribute("aria-label","Shop relic: "+rows.other[0]);
    reusable.replaceWith(replaced);
    draw(replaced);await wait(10);
    ok(source()==="AIO Collection","pointer hit test did not recover replaced chip");
    // Native may create a replacement tip without another pointerover.
    clearTip();draw(replaced);await wait(10);
    ok(source()==="AIO Collection","replaced tooltip node not observed");
    // No observer feedback loop from our own span writes.
    let changes=0;const watcher=new MutationObserver(records=>changes+=records.length);
    watcher.observe(tip,{childList:true,subtree:true,characterData:true});
    tip.querySelector(SOURCE).remove();await wait(25);
    ok(source()==="AIO Collection"&&changes<=4,"source mutation loop or missed repair");
    watcher.disconnect();
    stop1();stop1();await check("tt","Tag Teamwork");
    stop2();stop2();ok(source()===null,"last cleanup left source");
    await check("ra",null);
    const reset=get("reuse");reset.dataset.relic="ra";reset.setAttribute("aria-label","Shop relic: "+rows.ra[0]);
  }
  try {
    await run(A,B);
    await run(B,A);
    document.body.dataset.result="PASS";
    document.body.dataset.checks=String(events);
  }catch(error){document.body.dataset.result="FAIL: "+error.message}
}
const uri = f=>"data:text/javascript;base64,"+Buffer.from(fs.readFileSync(f),"utf8").toString("base64");
const style = "body{font:14px sans-serif;background:#123;color:white}.route-relic-hover{position:fixed;width:280px;padding:10px 12px 12px;border:1px solid #aaa;border-radius:10px;box-sizing:border-box;background:#0a1622;pointer-events:none;transform-origin:0 0}.route-relic-hover h3{text-align:center;margin:0 0 8px;font-size:16px}.route-relic-detail p{margin:8px 0}.route-relic-hover[hidden]{display:none}button{margin:4px;padding:8px}";
const chips = [["ra","ra","Squatter's Tax"],["tt","tt","Shared Plans"],["base","base","Soul Fusion"],["other","other","Other Relic"],["dupA","dupA","Same Name"],["dupB","dupB","Same Name"],["reuse","ra","Squatter's Tax"]].map(([id,key,name])=>'<button id="'+id+'" class="route-relic-chip" data-relic="'+key+'" aria-label="Shop relic: '+name+'">'+name+'</button>').join("");
const html = '<!DOCTYPE html><html><meta charset="utf-8"><style>'+style+'</style><body>'+chips+'<button id="pack" class="encounter-pack" data-pack="p">Pack</button><script type="module">const A=await import('+JSON.stringify(uri(own))+'),B=await import('+JSON.stringify(uri(peer)) +');await ('+browserTest.toString()+')(A,B);</script></body></html>';
const root = path.resolve(os.tmpdir());
const tmp = fs.mkdtempSync(path.join(root,"relic-tooltip-test-"));
const tempFile = path.join(tmp,"index.html");
try {
  fs.writeFileSync(tempFile,html,"utf8");
  const result = spawnSync(browser,["--headless","--disable-gpu","--no-first-run","--no-default-browser-check",
    "--disable-extensions","--disable-background-networking","--no-sandbox",
    "--user-data-dir="+path.join(tmp,"profile"),"--virtual-time-budget=10000","--dump-dom",
    require("node:url").pathToFileURL(tempFile).href],{encoding:"utf8",timeout:45000,maxBuffer:8*1024*1024});
  if (result.error) throw result.error;
  const match=result.stdout?.match(/<body[^>]*data-result="([^"]+)"[^>]*>/);
  if (result.status!==0||!match||match[1]!=="PASS")throw new Error(match?.[1]||"Browser test failed: "+result.stderr);
  const checks=result.stdout.match(/data-checks="(\d+)"/)?.[1];
  console.log("PASS: browser tooltip races, exact identity, cleanup, both mod load orders ("+checks+" checks)");
} finally {
  const resolved=path.resolve(tmp);
  if(path.dirname(resolved)===root && path.basename(resolved).startsWith("relic-tooltip-test-"))
    fs.rmSync(resolved,{recursive:true,force:true});
}
