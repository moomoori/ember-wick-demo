// Ember & Wick demo data: seeded sample orders + orders placed on the demo store (localStorage).
// Shared by index.html (store), sheet.html (orders sheet) and dashboard.html.
(function () {
  const PRODUCTS = {
    cedar: { name: "Cedar Hearth", price: 28, cost: 7.4, wax: "#c98b5a", notes: "Cedarwood · smoked vanilla · amber" },
    fig:   { name: "Fig & Smoke",  price: 32, cost: 8.1, wax: "#7b4a5e", notes: "Black fig · tobacco leaf · oud" },
    sea:   { name: "Sea Salt Linen", price: 26, cost: 6.9, wax: "#9fb7b1", notes: "Sea salt · white tea · clean cotton" },
    trio:  { name: "Trio Gift Set", price: 69, cost: 22.4, wax: "#d9a441", notes: "All three scents · gift box", save: 17 },
  };
  const FREE_SHIP = 60, SHIP_FEE = 5.95, FULFIL = 6.8; // fulfilment = box + postage paid by the shop
  const fee = t => +(t * 0.029 + 0.3).toFixed(2);      // card processing
  const KEY = "ew_demo_orders";

  // deterministic random so every visitor sees the same sample data
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const FIRST = ["Emma","Liam","Olivia","Noah","Ava","Mia","Lucas","Sophia","Ethan","Chloe","Grace","Leo","Zoe","Henry","Ella","Jack","Nora","Owen","Ruby","Max"];
  const CITY = ["Austin, TX","Portland, OR","Denver, CO","Brooklyn, NY","Seattle, WA","Chicago, IL","Nashville, TN","San Diego, CA","Boston, MA","Toronto, ON"];
  const HOURS = [8,9,10,11,12,12,13,13,14,15,16,17,18,19,20,20,21,21,21,22,23];
  const dayKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  function totals(items) {
    const subtotal = items.reduce((a, i) => a + PRODUCTS[i.sku].price * i.qty, 0);
    const shipping = subtotal >= FREE_SHIP ? 0 : SHIP_FEE, total = +(subtotal + shipping).toFixed(2);
    const cogs = +items.reduce((a, i) => a + PRODUCTS[i.sku].cost * i.qty, 0).toFixed(2);
    return { subtotal, shipping, total, cogs, fulfil: FULFIL, fee: fee(total) };
  }

  function seeded() {
    const r = rng(20261212), out = [], today = new Date(); today.setHours(0, 0, 0, 0);
    let n = 1040;
    for (let back = 13; back >= 0; back--) {
      const d = new Date(today); d.setDate(d.getDate() - back);
      const weekend = d.getDay() === 0 || d.getDay() === 6;
      const count = Math.round(9 + r() * 6 + (weekend ? 4 : 0));
      for (let k = 0; k < count; k++) {
        const roll = r(), items = [];
        if (roll < 0.36) items.push({ sku: "trio", qty: 1 });
        else if (roll < 0.62) { const a = ["cedar","fig","sea"][Math.floor(r() * 3)]; let b; do b = ["cedar","fig","sea"][Math.floor(r() * 3)]; while (b === a); items.push({ sku: a, qty: 1 }, { sku: b, qty: 1 }); }
        else items.push({ sku: ["cedar","fig","sea","cedar"][Math.floor(r() * 4)], qty: r() < 0.15 ? 2 : 1 });
        const t = new Date(d); t.setHours(HOURS[Math.floor(r() * HOURS.length)], Math.floor(r() * 60));
        if (back === 0 && t > new Date()) continue; // no future orders today
        out.push({ id: "EW-" + (n++), ts: +t, name: FIRST[Math.floor(r() * FIRST.length)] + " " + "ABCDEFGHJKLMNPRSTW"[Math.floor(r() * 18)] + ".", city: CITY[Math.floor(r() * CITY.length)], items, ...totals(items), source: "sample" });
      }
    }
    return out;
  }
  // ad spend per day (sample), same for everyone
  function adSpend(key) { const r = rng(+key.replace(/-/g, "")); return Math.round(95 + r() * 60); }

  const mine = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  function all() {
    const list = seeded().concat(mine()).sort((a, b) => b.ts - a.ts);
    // spread each day's ad spend over that day's orders so every row has a profit
    const perDay = {};
    for (const o of list) (perDay[dayKey(new Date(o.ts))] ||= []).push(o);
    for (const [k, os] of Object.entries(perDay)) { const a = +(adSpend(k) / os.length).toFixed(2); os.forEach(o => { o.ad = a; o.profit = +(o.total - o.cogs - o.fulfil - o.fee - o.ad).toFixed(2); }); }
    return list;
  }
  function addOrder(cart, customer) {
    const items = Object.entries(cart).filter(([, q]) => q > 0).map(([sku, qty]) => ({ sku, qty }));
    if (!items.length) throw new Error("empty cart");
    const list = mine(), o = { id: "EW-" + (2001 + list.length), ts: Date.now(), name: customer.name, city: customer.city, items, ...totals(items), source: "store" };
    list.push(o); localStorage.setItem(KEY, JSON.stringify(list)); return o;
  }
  const reset = () => localStorage.removeItem(KEY);
  const money = (v, d = 2) => (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const itemsText = o => o.items.map(i => (i.qty > 1 ? i.qty + "× " : "") + PRODUCTS[i.sku].name).join(", ");

  window.EW = { PRODUCTS, FREE_SHIP, SHIP_FEE, totals, all, addOrder, reset, adSpend, dayKey, money, itemsText };

  // self-check: totals and free-shipping rule
  const t = totals([{ sku: "cedar", qty: 1 }, { sku: "fig", qty: 1 }]);
  console.assert(t.subtotal === 60 && t.shipping === 0 && t.total === 60, "free shipping at $60");
  console.assert(totals([{ sku: "sea", qty: 1 }]).total === 31.95, "shipping fee under $60");
})();

// candle jar illustration, shared
window.candle = function (wax, label, cls = "") {
  const id = "g" + Math.random().toString(36).slice(2, 7);
  return `<svg class="${cls}" viewBox="0 0 120 150" aria-hidden="true"><defs>
  <linearGradient id="${id}j" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".18" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient>
  <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wax}" stop-opacity=".85"/><stop offset="1" stop-color="${wax}"/></linearGradient>
  <radialGradient id="${id}f" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#fff6c9"/><stop offset=".45" stop-color="#ffc24a"/><stop offset="1" stop-color="#f2711c" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="60" cy="146" rx="44" ry="4" fill="#000" opacity=".12"/>
  <g class="flame"><ellipse cx="60" cy="24" rx="16" ry="20" fill="url(#${id}f)" opacity=".5"/><path d="M60 8c6 9 8 15 8 20a8 8 0 0 1-16 0c0-5 3-11 8-20Z" fill="url(#${id}f)"/><path d="M60 20c2 4 3 6 3 8a3 3 0 0 1-6 0c0-2 1-4 3-8Z" fill="#fffbe8"/></g>
  <path d="M60 36v8" stroke="#2b211b" stroke-width="2" stroke-linecap="round"/>
  <rect x="18" y="40" width="84" height="104" rx="14" fill="${wax}" opacity=".18"/>
  <path d="M20 58h80v72a12 12 0 0 1-12 12H32a12 12 0 0 1-12-12Z" fill="url(#${id}w)"/>
  <ellipse cx="60" cy="58" rx="40" ry="6" fill="${wax}" style="filter:brightness(1.12)"/>
  <rect x="18" y="40" width="84" height="104" rx="14" fill="url(#${id}j)" stroke="#fff" stroke-opacity=".6"/>
  <rect x="30" y="84" width="60" height="36" rx="5" fill="#fbf7f1"/>
  <text x="60" y="100" text-anchor="middle" font-family="Fraunces,serif" font-size="9.5" font-weight="600" fill="#231a14">${label}</text>
  <text x="60" y="112" text-anchor="middle" font-family="Inter,sans-serif" font-size="5.6" letter-spacing="1.2" fill="#7a6a5d">EMBER &amp; WICK</text>
  </svg>`;
};
