// Jalankan: node server.js  lalu buka http://localhost:3000
const http = require("http"), fs = require("fs"), path = require("path");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  const file = path.join(__dirname, path.normalize(url === "/" ? "/index.html" : url));
  const type = TYPES[path.extname(file)];
  fs.readFile(file, (err, data) => {
    if (err || !type || url === "/server.js") { res.writeHead(404); return res.end("404"); }
    // dukung Range request (dibutuhkan Safari/iOS untuk memutar audio)
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
    if (m && (m[1] || m[2])) {
      const size = data.length;
      let start = m[1] ? parseInt(m[1], 10) : size - parseInt(m[2], 10);
      let end = m[1] && m[2] ? parseInt(m[2], 10) : size - 1;
      end = Math.min(end, size - 1);
      if (start > end || start < 0) { res.writeHead(416, { "Content-Range": `bytes */${size}` }); return res.end(); }
      res.writeHead(206, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
      return res.end(data.subarray(start, end + 1));
    }
    res.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": data.length });
    res.end(data);
  });
}).listen(PORT, "127.0.0.1", () => console.log(`Buka http://localhost:${PORT}`));
