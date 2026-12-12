const $ = s => document.querySelector(s);
const rupiah = n => "Rp " + n.toLocaleString("id-ID");
const form = $("#form"), hariInput = form.hari, bar = $("#bar");

for (let i = 1; i <= 7; i++) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = i;
  b.setAttribute("aria-label", i + " hari");
  b.onclick = () => { hariInput.value = i; update(); };
  bar.append(b);
}

const hari = () => Math.min(30, Math.max(1, parseInt(hariInput.value, 10) || 1));
const fmt = d => d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function waktuSelesai() {
  if (!form.tanggal.value || !form.jam.value) return null;
  const d = new Date(form.tanggal.value + "T" + form.jam.value);
  d.setDate(d.getDate() + hari());
  return d;
}

function update() {
  const n = hari(), total = rupiah(n * CONFIG.hargaPer24Jam), end = waktuSelesai();
  $("#price").textContent = $("#total").textContent = total;
  $("#priceNote").textContent = `untuk ${n} hari (${n * 24} jam)`;
  $("#selesai").textContent = end ? `${fmt(end)}, ${form.jam.value}` : "-";
  [...bar.children].forEach((b, i) => {
    b.classList.toggle("on", i < n);
    b.setAttribute("aria-pressed", i === n - 1);
  });
}

// tanggal minimal = hari ini (waktu lokal)
const now = new Date();
form.tanggal.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

form.addEventListener("input", update);
hariInput.addEventListener("change", () => { hariInput.value = hari(); update(); });

form.addEventListener("submit", e => {
  e.preventDefault();
  const err = $("#error");
  err.hidden = true;
  const nomor = CONFIG.whatsapp.replace(/\D/g, "");
  if (!nomor) {
    err.textContent = "Nomor WhatsApp belum diatur. Pemilik: isi nomor di file config.js.";
    err.hidden = false;
    return;
  }
  const f = new FormData(form), n = hari();
  const pesan = [
    "Halo Ryuga PlayStation, saya mau sewa PS4.",
    "",
    "Nama: " + f.get("nama"),
    "Mulai: " + fmt(new Date(f.get("tanggal") + "T00:00")) + ", " + f.get("jam"),
    "Lama sewa: " + n + " hari",
    "Selesai: " + $("#selesai").textContent,
    "Alamat: " + f.get("alamat"),
    "Catatan: " + (f.get("catatan") || "-"),
    "Total: " + rupiah(n * CONFIG.hargaPer24Jam),
    "",
    "Apakah unitnya tersedia?"
  ].join("\n");
  window.open(`https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`, "_blank", "noopener");
});

// sprite piksel
const SPRITES = {
  bug:  { c: "#f7a823", m: ["#......#", ".#....#.", "..####..", ".#o##o#.", "########", "..####..", ".#.##.#.", "#......#"] },
  ufo:  { c: "#1f8a8a", m: ["...##...", "..#oo#..", "..####..", ".######.", "##o##o##", "########", ".#....#.", "........"] },
  ship: { c: "#8d99ae", m: ["...##...", "...##...", "..#oo#..", "..####..", ".######.", "###oo###", "##.##.##", "...##..."] },
  pad:  { c: "#2b2523", m: ["........", ".######.", "##o####.", "#ooo#o##", "##o##.##", "###..###", "##....##", "........"] }
};
document.querySelectorAll("[data-sprite]").forEach(el => {
  const s = SPRITES[el.dataset.sprite];
  for (let k = 0; k < 3; k++) {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = c.height = 8;
    s.m.forEach((row, j) => [...row].forEach((p, i) => {
      if (p === ".") return;
      x.fillStyle = p === "o" ? "#e0262f" : s.c;
      x.fillRect(i, j, 1, 1);
    }));
    el.append(c);
  }
});

addEventListener("scroll", () => {
  $("#score").textContent = String(Math.round(scrollY * 3)).padStart(4, "0");
}, { passive: true });

update();

// musik latar: berputar terus, bisa dimatikan
(() => {
  const bgm = $("#bgm"), btn = $("#musik"), teks = $("#musikTeks"), KEY = "ryuga-musik";
  let mau = true;
  try { mau = localStorage.getItem(KEY) !== "off"; } catch (e) {}
  bgm.volume = 0.4;

  const tampil = () => {
    const on = !bgm.paused;
    btn.setAttribute("aria-pressed", on);
    btn.setAttribute("aria-label", on ? "Matikan musik" : "Nyalakan musik");
    teks.textContent = on ? "MUSIK: ON" : "MUSIK: OFF";
  };
  bgm.addEventListener("play", tampil);
  bgm.addEventListener("pause", tampil);

  const GESTURES = ["pointerup", "click", "keydown", "touchend"];
  const lepas = () => GESTURES.forEach(g => removeEventListener(g, mulaiDariInteraksi, true));
  function mulaiDariInteraksi(e) {
    if (btn.contains(e.target)) return;      // tombol musik punya logikanya sendiri
    if (mau) bgm.play().then(lepas).catch(() => {});
  }

  // coba langsung putar; kalau diblokir browser, mulai saat pengunjung pertama kali berinteraksi
  if (mau) {
    bgm.play().catch(() => GESTURES.forEach(g => addEventListener(g, mulaiDariInteraksi, true)));
  }

  btn.addEventListener("click", () => {
    if (bgm.paused) {
      mau = true;
      bgm.play().catch(() => {});
    } else {
      mau = false;
      bgm.pause();
    }
    try { localStorage.setItem(KEY, mau ? "on" : "off"); } catch (e) {}
  });

  // jeda saat tab disembunyikan, lanjut saat kembali (jika pengunjung belum mematikannya)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) bgm.pause();
    else if (mau) bgm.play().catch(() => {});
  });
  tampil();
})();

// layar loading: kunci scroll selama 2 detik + transisi, lalu bersihkan
(() => {
  const root = document.documentElement, loader = $("#loader");
  if (!loader) return;
  root.classList.add("loading");
  setTimeout(() => { root.classList.remove("loading"); loader.remove(); }, 2800);
})();
