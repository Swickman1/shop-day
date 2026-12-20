// Shop Day sync from this PC. Same contract as the shop_sync database function: POST /sync { p_code, p_config, p_items, p_force_config }.
// Data lives in data.json beside this file. Only the Shop Day page's origin may call it from a browser.
const http = require("http"), fs = require("fs"), path = require("path");
const FILE = path.join(__dirname, "data.json"), PORT = 8791, ORIGIN = "https://swickman1.github.io";
const db = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { rooms: {} };
let timer = null;
const save = () => { clearTimeout(timer); timer = setTimeout(() => { fs.writeFileSync(FILE + ".tmp", JSON.stringify(db)); fs.renameSync(FILE + ".tmp", FILE); }, 200); };
const empty = o => !o || Object.keys(o).length === 0;
function sync(b) {
  const code = b.p_code;
  if (typeof code !== "string" || code.length < 12 || code.length > 64) throw new Error("bad code");
  if (!db.rooms[code] && Object.keys(db.rooms).length >= 50) throw new Error("full");
  const room = db.rooms[code] || (db.rooms[code] = { config: {}, items: {} });
  if (b.p_config && JSON.stringify(b.p_config).length < 20000 && (b.p_force_config || empty(room.config))) room.config = b.p_config;
  for (const it of Array.isArray(b.p_items) ? b.p_items : []) {
    if (!it || typeof it.id !== "string" || !/^[0-9a-f-]{36}$/.test(it.id) || JSON.stringify(it).length > 4000) continue;
    if (!room.items[it.id] && Object.keys(room.items).length >= 3000) continue;
    room.items[it.id] = it;
  }
  save();
  return { config: room.config, items: Object.values(room.items) };
}
http.createServer((req, res) => {
  const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400", Vary: "Origin" };
  if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
  if (req.method !== "POST" || req.url !== "/sync") { res.writeHead(404, cors); return res.end(); }
  let body = "", dead = false;
  req.on("data", c => { body += c; if (body.length > 300000) { dead = true; res.writeHead(413, cors); res.end(); req.destroy(); } });
  req.on("end", () => {
    if (dead) return;
    try { const out = JSON.stringify(sync(JSON.parse(body))); res.writeHead(200, { ...cors, "Content-Type": "application/json" }); res.end(out); }
    catch (e) { res.writeHead(400, cors); res.end(); }
  });
}).listen(PORT, "127.0.0.1", () => console.log("shop day sync on " + PORT));
