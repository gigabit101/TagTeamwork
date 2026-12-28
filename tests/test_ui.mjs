import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../code/main.js",import.meta.url),"utf8");
const {isTeamworkRelic,decorateRelics}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
const rows=JSON.parse(readFileSync(new URL("../relics.json",import.meta.url),"utf8")).add;
assert.equal(rows.length,29);
assert(rows.every(r=>isTeamworkRelic(r.key)));
for(const id of [null,123,"ring_of_defense","spare_tire","trade_quill","relic_atlas_quick_attack","dimensional_vault","curse:tag_teamwork_combined_strength"]) assert(!isTeamworkRelic(id));
globalThis.getComputedStyle=()=>({position:"relative"});
class Element {
  constructor(attrs={},art=false){this.attrs=attrs;this.art=art;this.style={};this.badges=[];this.clientWidth=292;}
  getAttribute(key){return this.attrs[key]??null;}
  setAttribute(k,v){this.attrs[k]=v;}
  querySelector(selector){
    if(selector.startsWith(":scope"))return this.badges.find(b=>b.getAttribute(selector.includes("data-relic-atlas-tooltip-source")?"data-relic-atlas-tooltip-source":"data-tag-teamwork-origin")!==null)||null;
    if(selector==="img.relic-artwork")return this.art?this:null;
    if(selector===".relic-card-art")return this.art?this.art:null;
    return null;
  }
  append(badge){this.badges.push(badge);badge.remove=()=>{this.badges=this.badges.filter(b=>b!==badge);};}
}
const tile=(i,art=true)=>new Element({"data-shop-item":String(i)},art);
const atlas=tile(5), vanilla=tile(0), fused=tile(3), legacy=tile(1), wrongKind=tile(2), noArt=tile(4,false);
const cardArt=new Element(), baseArt=new Element();
const card=new Element({"data-relic-card":rows[0].key},cardArt), baseCard=new Element({"data-relic-card":"ring_of_defense"},baseArt);
const owned=new Element({"data-relic-pick":rows.find(r=>r.fused_from).key}), other=new Element({"data-relic":"relic_atlas_quick_attack"});
const doc={querySelectorAll(selector){if(selector.startsWith(".product-art"))return [atlas,vanilla,fused,legacy,wrongKind,noArt];if(selector==="[data-relic-card]")return[card,baseCard];return[owned,other];},createElement:()=>new Element()};
let shop=[
 {kind:"artifact",id:"ring_of_defense"},
 {kind:"artifact",id:rows[1].key},
 {kind:"single",id:rows[0].key},
 {kind:"artifact",id:rows.find(r=>r.fused_from).key},
 {kind:"artifact",id:rows[0].key},
 {kind:"artifact",id:rows[0].key},
];
const api={state:()=>({run:{shop}})};
decorateRelics(api,doc);decorateRelics(api,doc);
for(const el of [atlas,fused,legacy,cardArt,owned])assert.equal(el.badges.length,1);
for(const el of [vanilla,wrongKind,noArt,baseArt,other])assert.equal(el.badges.length,0);
assert.equal(atlas.badges[0].textContent,"\u25C6 Tag Teamwork");
assert.equal(owned.badges[0].textContent,"\u25C6 TT");
assert.match(atlas.badges[0].style.cssText,/pointer-events:none/);
// The same card can shrink when another relic expands the shop.
for(const [width,label] of [[165,"\u25C6 Tag Teamwork"],[164,"\u25C6 TT"],[78,"\u25C6 TT"],[67,"\u25C6"],[292,"\u25C6 Tag Teamwork"]]){
 atlas.clientWidth=width;decorateRelics(api,doc);assert.equal(atlas.badges.length,1);assert.equal(atlas.badges[0].textContent,label);
 assert.match(atlas.badges[0].style.cssText,/pointer-events:none/);
}
// A reroll can reuse shop indices: remove old badges and apply new ones.
shop[5]={kind:"artifact",id:"spare_tire"};shop[0]={kind:"artifact",id:rows[0].key};
decorateRelics(api,doc);
assert.equal(atlas.badges.length,0);assert.equal(vanilla.badges.length,1);
shop=null;decorateRelics(api,doc);assert.equal(vanilla.badges.length,0);
// A separately installed Relic Atlas badge must never be removed or reused.
const foreign=new Element({"data-relic-atlas-origin":""});foreign.textContent="Relic Atlas";vanilla.append(foreign);
decorateRelics(api,doc);assert.deepEqual(vanilla.badges,[foreign]);
shop=[{kind:"artifact",id:rows[0].key}];decorateRelics(api,doc);
assert.equal(vanilla.badges.length,2);assert.equal(foreign.textContent,"Relic Atlas");
shop=null;decorateRelics(api,doc);assert.deepEqual(vanilla.badges,[foreign]);
console.log("PASS: 29 relic IDs, fused/base relics, exact shop indices, ledger, unrelated relics, reroll, idempotence");

const {relicSource,decorateRouteTooltip,installRouteTooltipOrigins}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
const sourceContent={artifacts:{ra:[],tt:[],modded:[],vanilla:[],unknown:[]},artifactInfo:{
 ra:{mod:true,relicAtlasSource:"Relic Atlas"},tt:{mod:true,relicAtlasSource:"Tag Teamwork"},
 modded:{mod:true,relicAtlasSource:"Other <Mod>"},vanilla:{effect:"x"},unknown:{mod:true}}};
const sourceApi={content:()=>sourceContent};
assert.equal(relicSource(sourceApi,"tt"),"Tag Teamwork");
assert.equal(relicSource(sourceApi,"modded"),"Other <Mod>");
assert.equal(relicSource(sourceApi,"vanilla"),"Base game");
assert.equal(relicSource(sourceApi,"unknown"),"Modded relic (source unavailable)");
assert.equal(relicSource(sourceApi,"missing"),null);
const heading=new Element(),detail=new Element();
const chip=new Element({"data-relic":"ra"});chip.matches=()=>true;chip.isConnected=true;
const ttChip=new Element({"data-relic":"tt"});ttChip.matches=()=>true;ttChip.isConnected=true;
const tip={hidden:false,style:{top:"10px"},offsetHeight:0,querySelector(s){return s==="h3"?heading:s===".route-relic-detail"?detail:null;}};
let activeTip=tip,listener;
const routeDoc={querySelector:()=>activeTip,createElement:()=>new Element(),
 addEventListener(type,fn,capture){assert.equal(type,"pointerover");assert(capture);listener=fn;},
 removeEventListener(type,fn,capture){assert.equal(listener,fn);assert(capture);listener=null;}};
decorateRouteTooltip(sourceApi,chip,routeDoc);decorateRouteTooltip(sourceApi,chip,routeDoc);
assert.equal(heading.badges.length,1);assert.equal(heading.badges[0].textContent,"Relic Atlas");
decorateRouteTooltip(sourceApi,ttChip,routeDoc);
assert.equal(heading.badges.length,1);assert.equal(heading.badges[0].textContent,"Tag Teamwork");
tip.hidden=true;decorateRouteTooltip(sourceApi,chip,routeDoc);assert.equal(heading.badges[0].textContent,"Tag Teamwork");
tip.hidden=false;activeTip=null;decorateRouteTooltip(sourceApi,chip,routeDoc);assert.equal(heading.badges[0].textContent,"Tag Teamwork");
activeTip=tip;
const stop=installRouteTooltipOrigins(sourceApi,routeDoc);
listener({pointerType:"mouse",target:{closest:()=>chip}});
listener({pointerType:"mouse",target:{closest:()=>ttChip}});
await Promise.resolve();assert.equal(heading.badges[0].textContent,"Tag Teamwork");
listener({pointerType:"touch",target:{closest:()=>chip}});await Promise.resolve();assert.equal(heading.badges[0].textContent,"Tag Teamwork");
listener({pointerType:"mouse",target:{closest:()=>chip}});await Promise.resolve();assert.equal(heading.badges[0].textContent,"Relic Atlas");
stop();assert.equal(listener,null);
console.log("PASS: actual source metadata, other mod, vanilla, unknown, reused/hidden tooltip, pack exclusion, rapid pointer switch, touch and cleanup");

const first=installRouteTooltipOrigins(sourceApi,routeDoc);
const registered=listener;
const second=installRouteTooltipOrigins(sourceApi,routeDoc);
assert.equal(listener,registered);
first();first();assert.equal(listener,registered);
listener({pointerType:"mouse",target:{closest:()=>ttChip}});
await Promise.resolve();assert.equal(heading.badges[0].textContent,"Tag Teamwork");
second();second();assert.equal(listener,null);
console.log("PASS: single shared tooltip listener, reference-counted cleanup");
