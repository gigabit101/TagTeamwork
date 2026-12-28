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

export default function install(api) {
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
  addEventListener("pagehide", () => { observer.disconnect(); resize?.disconnect(); watched.clear(); }, {once:true});
  apply();
}
