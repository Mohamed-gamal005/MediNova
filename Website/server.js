const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const DB_FILE = path.join(__dirname, "database.txt");
const DEFAULT_DB = {
  admin: { username: "admin", password: "admin", name: "Administrator" },
  currentUser: null,
  users: [],
  specialties: [],
  appointments: [],
  reviews: []
};
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function setHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  res.setHeader("Cache-Control", "no-store");
}

http.createServer((req, res) => {
  setHeaders(res);
  if (req.method === "OPTIONS") return res.writeHead(204).end();

  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  if (urlPath === "/db" && req.method === "GET") {
    let data = JSON.stringify(DEFAULT_DB, null, 2);
    try {
      const raw = fs.readFileSync(DB_FILE, "utf8").trim();
      if (raw) data = raw;
    } catch {}
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(data);
  }

  if (urlPath === "/db" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}");
        fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2) + "\n", "utf8");
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end('{"ok":true}');
      } catch {
        res.writeHead(400).end('{"error":"Invalid JSON"}');
      }
    });
    return;
  }

  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(__dirname, rel);
  if (!filePath.startsWith(__dirname) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return res.writeHead(404).end("Not Found");
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, () => console.log(`MediNova running at http://localhost:${PORT}`));
