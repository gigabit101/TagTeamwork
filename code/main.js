// Origin badges only: no edits to relic definitions, gameplay or multiplayer state.
const BADGE = "data-tag-teamwork-origin";
const FOREIGN_BADGE = "data-relic-atlas-origin";
const SHOP = ".product-art[data-shop-item]";
const DETAIL = "[data-relic-card]";
const ICON = ".relic-icon-grid [data-relic-pick], .owned-relic-icons [data-relic], .active-relic-strip [data-relic], .active-curse-strip [data-enemy-relic]";
const TARGETS = [SHOP, DETAIL, ICON].join(", ");

export function isTeamworkRelic(id) {
  return typeof id === "string" && id.startsWith("tag_teamwork_");
}

function directBadge(element) {
  return element.querySelector(":scope > [" + BADGE + "]");
}

function paint(element, own, compact, doc, shop = false) {
  const existing = directBadge(element);
  if (!own) { existing?.remove(); return; }
  const width = element.clientWidth;
  const mode = shop && width < 68 ? "tiny" : compact || (shop && width < 165) ? "compact" : "full";
  const label = mode === "tiny" ? "\u25C6" : mode === "compact" ? "\u25C6 TT" : "\u25C6 Tag Teamwork";
  if (existing?.textContent === label) return;
  const badge = existing || doc.createElement("span");
  badge.setAttribute(BADGE, "");
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", "Tag Teamwork");
  badge.title = "Tag Teamwork";
  badge.textContent = label;
  // Bottom-left leaves price, lock, banish, partner and purchase controls alone.
  badge.style.cssText = "position:absolute;left:4px;bottom:4px;z-index:4;pointer-events:none;display:block;box-sizing:border-box;white-space:nowrap;background:#30271a;color:#ffe4a6;border:1px solid #dcaa55;border-radius:5px;font-weight:700;line-height:1.15;" +
    (mode !== "full" ? "padding:1px 3px;font-size:9px;" : "padding:3px 6px;font-size:11px;") +
    (shop ? "max-width:calc(100% - 36px);overflow:hidden;" : "");
  if (!existing) {
    if (getComputedStyle(element).position === "static") element.style.position = "relative";
    element.append(badge);
  }
}

export function decorateRelics(api, doc = document) {
  // Tag and solo both expose the current run via api.state(), and shop
  // products carry their original shop-array index (not their visual order).
  const shop = api.state()?.run?.shop;
  for (const art of doc.querySelectorAll(SHOP)) {
    const index = art.getAttribute("data-shop-item");
    const item = /^\d+$/.test(index || "") && Array.isArray(shop) ? shop[Number(index)] : null;
    paint(art, item?.kind === "artifact" && isTeamworkRelic(item.id) &&
      !!art.querySelector("img.relic-artwork"), false, doc, true);
  }
  for (const card of doc.querySelectorAll(DETAIL)) {
    const art = card.querySelector(".relic-card-art");
    if (art) paint(art, isTeamworkRelic(card.getAttribute("data-relic-card")), false, doc);
  }
  for (const icon of doc.querySelectorAll(ICON)) {
    const id = icon.getAttribute("data-relic-pick") ?? icon.getAttribute("data-relic") ?? icon.getAttribute("data-enemy-relic");
    paint(icon, isTeamworkRelic(id), true, doc);
  }
}

const SOURCE = "data-relic-atlas-tooltip-source";
const ROUTE_CHIP = ".route-relic-chip[data-relic], .run-relic[data-relic]";
const TIP_ROOT = ".route-relic-hover[role=tooltip]";
const ROUTE_TIP = TIP_ROOT + ":not(.route-pack-hover)";
const SOURCE_SELECTOR = "[" + SOURCE + "]";
const confirmed = new WeakMap();

export function relicSource(api, id) {
  const content = api.content?.();
  if (!id || !Object.hasOwn(content?.artifacts || {}, id)) return null;
  const info = content?.artifactInfo?.[id];
  if (typeof info?.relicAtlasSource === "string" && info.relicAtlasSource.trim()) return info.relicAtlasSource;
  if (!info) return null;
  return info.mod ? "Modded relic (source unavailable)" : "Base game";
}

function fitOriginTooltip(tip, doc) {
  const height = doc.defaultView?.innerHeight;
  const top = Number.parseFloat(tip.style.top);
  if (!height || !Number.isFinite(top) || !tip.offsetHeight) return;
  let rect = tip.getBoundingClientRect();
  const scale = Number.parseFloat(/^scale\(([^)]+)\)$/.exec(tip.style.transform)?.[1]) || 1;
  const zoom = rect.height / (tip.offsetHeight * scale);
  if (!(zoom > 0)) return;
  if (rect.height > height - 16) {
    tip.style.transform = "scale(" + Math.min(scale, (height - 16) / (tip.offsetHeight * zoom)) + ")";
    rect = tip.getBoundingClientRect();
  }
  const overflow = rect.bottom - (height - 8);
  if (overflow > 0) tip.style.top = Math.max(8 / zoom, top - overflow / zoom) + "px";
}

const normalized = value => String(value ?? "").replace(/\s+/g, " ").trim();
const clearLabels = tip => tip.querySelectorAll(SOURCE_SELECTOR).forEach(label => label.remove());
const nativeTitle = heading => normalized([...heading.childNodes]
  .filter(node => !node.matches?.(SOURCE_SELECTOR)).map(node => node.textContent).join(""));

// The native tooltip carries no relic ID. Confirm its displayed content against
// the exact hovered chip, never infer an ID from artwork or the tooltip title alone.
function matchesNativeRelic(api, chip, tip, heading, detail) {
  const id = chip.getAttribute("data-relic");
  const artifacts = api.content?.()?.artifacts;
  const row = artifacts && Object.hasOwn(artifacts, id) ? artifacts[id] : null;
  const title = nativeTitle(heading);
  const name = normalized(row?.[0]);
  if (!id || !name || !title) return false;
  const description = normalized(detail.querySelector("p")?.textContent);
  const expectedDescription = normalized(row?.[2]);
  const others = Object.entries(artifacts).filter(([key]) => key !== id);
  const sameName = others.some(([, value]) => normalized(value?.[0]) === name);
  const conflictingTitle = title !== name && others.some(([, value]) => normalized(value?.[0]) === title);
  const exactDescription = !!expectedDescription && description === expectedDescription;
  const uniqueDescription = exactDescription && !others.some(([, value]) => normalized(value?.[2]) === description);
  const conflictingDescription = !!description && !exactDescription && others.some(([, value]) => normalized(value?.[2]) === description);
  const aria = normalized(chip.getAttribute("aria-label"));
  const translatedName = aria === title || (aria.includes(": ") && aria.slice(aria.indexOf(": ") + 2) === title);
  const prior = confirmed.get(tip);
  // A translation can replace the heading text after native insertion. Keep
  // a confirmed association only while the same detail node and exact ID survive.
  const retained = prior?.valid !== false && prior?.id === id && prior.detail === detail && !conflictingTitle && !conflictingDescription &&
    (prior.heading === heading || prior.description === description);
  const staleDetail = prior?.id !== id && prior?.detail === detail && !exactDescription;
  if (!conflictingTitle && !conflictingDescription && !staleDetail && (
      (title === name && (!sameName || uniqueDescription)) ||
      (!sameName && translatedName) || uniqueDescription || retained
  )) {
    confirmed.set(tip, {id, detail, heading, description, valid:true});
    return true;
  }
  // Keep the last native detail association until that node is replaced. A
  // partially rebuilt heading alone must not reattribute the old description.
  if (prior?.detail === detail) {
    if (prior.id === id && (conflictingTitle || conflictingDescription)) prior.valid = false;
  } else confirmed.delete(tip);
  return false;
}

export function decorateRouteTooltip(api, chip, doc = document) {
  const tips = [...doc.querySelectorAll(TIP_ROOT)];
  const shown = tips.filter(tip => tip.matches(ROUTE_TIP) && !tip.hidden);
  const tip = shown.length === 1 ? shown[0] : null;
  for (const other of tips) if (other !== tip) {
    confirmed.delete(other);
    clearLabels(other);
  }
  if (!tip) return;
  if (!chip?.isConnected || !chip.matches(ROUTE_CHIP)) { clearLabels(tip); return; }
  const heading = tip.querySelector("h3");
  const detail = tip.querySelector(".route-relic-detail");
  if (!heading || !detail || !matchesNativeRelic(api, chip, tip, heading, detail)) {
    clearLabels(tip);
    return;
  }
  const id = chip.getAttribute("data-relic");
  const source = relicSource(api, id);
  if (!source) { clearLabels(tip); return; }
  const existing = heading.querySelector(":scope > " + SOURCE_SELECTOR);
  for (const other of tip.querySelectorAll(SOURCE_SELECTOR)) if (other !== existing) other.remove();
  if (existing?.textContent === source && existing.getAttribute(SOURCE) === id) return;
  const label = existing || doc.createElement("span");
  label.setAttribute(SOURCE, id);
  label.setAttribute("data-no-i18n", "");
  label.textContent = source;
  label.style.cssText = "display:block;margin-top:3px;font-size:11px;line-height:1.25;font-weight:600;overflow-wrap:anywhere;pointer-events:none;color:" +
    (source === "Relic Atlas" ? "#a9ecff" : source === "Tag Teamwork" ? "#f5d77e" : "#9bb5c6") + ";";
  if (!existing) heading.append(label);
  fitOriginTooltip(tip, doc);
}

// Both relic mods own one ref-counted observer/listener per document.
const ORIGIN_LISTENER = Symbol.for("gigabit101.relicTooltipOrigins.v1");
export function installRouteTooltipOrigins(api, doc = document) {
  let shared = doc[ORIGIN_LISTENER];
  if (shared) {
    shared.references++;
    let released = false;
    return () => {
      if (!released) { released = true; shared.release(); }
    };
  }

  let current = null, point = null, seenPointer = false, scheduled = false, disposed = false;
  const mouse = event => !event.pointerType || event.pointerType === "mouse";
  const chipOf = node => node?.closest?.(ROUTE_CHIP) || null;
  const hit = (x, y) => chipOf(doc.elementFromPoint?.(x, y));
  function readPointer(event, node = event.target) {
    if (!mouse(event)) return;
    seenPointer = true;
    current = chipOf(node);
    const x = event.clientX, y = event.clientY;
    // Native gamepad-generated pointer events can target a chip without moving
    // the real mouse. Trust coordinates only if hit-testing confirms the target.
    point = Number.isFinite(x) && Number.isFinite(y) &&
      (event.isTrusted || hit(x, y) === current) ? {x, y} : null;
    schedule();
  }
  const onOver = event => readPointer(event);
  const onMove = event => {
    if (!mouse(event)) return;
    const previous = current;
    const next = chipOf(event.target);
    if (next !== previous || !point) readPointer(event);
    else if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) point = {x:event.clientX, y:event.clientY};
  };
  const onOut = event => {
    if (!mouse(event)) return;
    if (chipOf(event.target) !== chipOf(event.relatedTarget)) {
      if (event.relatedTarget) readPointer(event, event.relatedTarget);
      else clearPointer();
    }
  };
  function clearPointer() { seenPointer = true; current = null; point = null; schedule(); }
  function resolveChip() {
    if (point) return hit(point.x, point.y);
    if (current?.isConnected && current.matches(ROUTE_CHIP)) return current;
    if (!seenPointer) return [...doc.querySelectorAll(":hover")].reverse().map(chipOf).find(Boolean) || null;
    return null;
  }
  function schedule() {
    if (disposed || scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      if (!disposed) decorateRouteTooltip(api, resolveChip(), doc);
    });
  }
  const relevantNode = node => node.nodeType === 1 &&
    (node.matches?.(TIP_ROOT) || node.matches?.(ROUTE_CHIP) || node.querySelector?.(TIP_ROOT + ", " + ROUTE_CHIP));
  const Observer = doc.defaultView?.MutationObserver || globalThis.MutationObserver;
  const observer = Observer ? new Observer(records => {
    // A label write can yield one extra observer pass; painting is idempotent,
    // so there is no mutation loop. Ignore unrelated chat/animation updates.
    if (current && !current.isConnected || records.some(record => {
      const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      return !!target?.closest?.(TIP_ROOT) ||
        record.type === "attributes" && !!chipOf(target) ||
        record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(relevantNode);
    })) schedule();
  }) : null;
  observer?.observe(doc.body || doc.documentElement, {childList:true,subtree:true,characterData:true,
    attributes:true,attributeFilter:["hidden","class","data-relic","aria-label"]});
  const listeners = [["pointerover",onOver],["pointermove",onMove],["pointerout",onOut],
    ["pointerdown",clearPointer],["scroll",clearPointer],["visibilitychange",clearPointer]];
  for (const [type,fn] of listeners) doc.addEventListener(type,fn,true);
  doc.defaultView?.addEventListener("resize",clearPointer,true);
  doc.defaultView?.addEventListener("blur",clearPointer,true);
  shared = {
    references:1,
    release() {
      if (--shared.references !== 0) return;
      disposed = true; current = null; point = null;
      observer?.disconnect();
      for (const [type,fn] of listeners) doc.removeEventListener(type,fn,true);
      doc.defaultView?.removeEventListener("resize",clearPointer,true);
      doc.defaultView?.removeEventListener("blur",clearPointer,true);
      for (const tip of doc.querySelectorAll(TIP_ROOT)) { confirmed.delete(tip); clearLabels(tip); }
      if (doc[ORIGIN_LISTENER] === shared) delete doc[ORIGIN_LISTENER];
    }
  };
  doc[ORIGIN_LISTENER] = shared;
  schedule();
  let released = false;
  return () => {
    if (!released) { released = true; shared.release(); }
  };
}
export default function install(api) {
  installGithubReleaseLink(globalThis.document);
  const stopOrigins = installRouteTooltipOrigins(api);
  // Coalesce relevant changes without repeatedly scanning during unrelated
  // duel animation or chat updates. Own badge mutations are ignored.
  // Observe actual tile width, including changes caused by additional
  // shop slots rather than only window resize.
  const watched = new Set();
  const resize = typeof ResizeObserver === "function" ? new ResizeObserver(() => decorateRelics(api)) : null;
  const apply = () => {
    decorateRelics(api);
    if (!resize) return;
    const next = new Set([...document.querySelectorAll(SHOP)].filter(directBadge));
    for (const tile of watched) if (!next.has(tile)) { resize.unobserve(tile); watched.delete(tile); }
    for (const tile of next) if (!watched.has(tile)) { watched.add(tile); resize.observe(tile); }
  };
  const observer = new MutationObserver(records => {
    if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
      node.nodeType === 1 && !node.hasAttribute(BADGE) && !node.hasAttribute(FOREIGN_BADGE) &&
      (node.matches(TARGETS) || node.querySelector(TARGETS))) ||
      (record.target.nodeType === 1 && record.target.closest(TARGETS) &&
        [...record.addedNodes].some(node => node.nodeType === 1 && !node.hasAttribute(BADGE) && !node.hasAttribute(FOREIGN_BADGE))))) apply();
  });
  observer.observe(document.body, {childList:true, subtree:true});
  addEventListener("pagehide", () => { observer.disconnect(); resize?.disconnect(); watched.clear(); stopOrigins(); }, {once:true});
  apply();
}
/* Mod-menu share link (UI only; no automatic clipboard or network access). */
export function installGithubReleaseLink(doc=globalThis.document) {
  const id="tag-teamwork", repository="https://github.com/gigabit101/TagTeamwork";
  const link=repository.replace(/\/+$/,"")+"/releases/latest";
  const noop=()=>{};
  if(!doc?.body||!doc.querySelectorAll||!doc.createElement)return noop;
  const view=doc.defaultView||globalThis;
  const Observer=view.MutationObserver;
  if(typeof Observer!=="function")return noop;
  const toggleSelector='.mod-manager [data-mod-do="auto-update"][data-mod="'+id+'"]';
  const controlSelector='[data-gigabit-copy-release="'+id+'"]';
  let stopped=false;
  function add(toggle){
    const row=toggle.closest(".mod-update");
    if(!row||row.querySelector(controlSelector))return;
    const group=doc.createElement("span");
    group.setAttribute("data-gigabit-copy-release",id);
    group.setAttribute("data-no-i18n","");
    group.style.cssText="display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px;max-width:100%;margin-inline-start:6px;vertical-align:middle";
    const button=doc.createElement("button");
    button.type="button";
    button.textContent="Copy GitHub link";
    button.title=link;
    button.setAttribute("aria-label","Copy GitHub link for "+"Tag Teamwork");
    button.style.cssText="max-width:100%;white-space:normal;overflow-wrap:anywhere";
    const status=doc.createElement("span");
    status.className="mod-update-note";
    status.setAttribute("role","status");
    status.hidden=true;
    const manual=doc.createElement("input");
    manual.type="text";
    manual.readOnly=true;
    manual.value=link;
    manual.hidden=true;
    manual.setAttribute("aria-label","GitHub release link");
    manual.style.cssText="flex:1 0 100%;max-width:100%;min-width:0;box-sizing:border-box";
    manual.addEventListener("click",()=>manual.select());
    button.addEventListener("click",async event=>{
      event.preventDefault();
      event.stopPropagation();
      manual.hidden=true;
      status.hidden=true;
      try {
        await view.navigator.clipboard.writeText(link);
        if(stopped||!group.isConnected)return;
        status.textContent="Copied!";
      } catch {
        if(stopped||!group.isConnected)return;
        status.textContent="Copy this link:";
        manual.hidden=false;
        manual.focus();
        manual.select();
      }
      status.hidden=false;
    });
    group.append(button,status,manual);
    toggle.after(group);
  }
  function inspect(node){
    if(stopped||!node||!node.querySelectorAll)return;
    if(node.matches?.(toggleSelector))add(node);
    for(const toggle of node.querySelectorAll(toggleSelector))add(toggle);
  }
  const observer=new Observer(records=>{
    for(const record of records){
      // Native menu rerenders replace the row or button. Ignore unrelated
      // game mutations and never scan the full duel/shop on each update.
      if(record.target.nodeType===1&&record.target.closest?.(".mod-update")){
        inspect(record.target.closest(".mod-update"));
      }
      for(const node of record.addedNodes)if(node.nodeType===1)inspect(node);
    }
  });
  const host=doc.getElementById?.("modal")||doc.body;
  observer.observe(host,{childList:true,subtree:true});
  inspect(host);
  function cleanup(){
    if(stopped)return;
    stopped=true;
    observer.disconnect();
    view.removeEventListener?.("pagehide",cleanup);
    for(const node of doc.querySelectorAll(controlSelector))node.remove();
  }
  view.addEventListener?.("pagehide",cleanup,{once:true});
  return cleanup;
}
