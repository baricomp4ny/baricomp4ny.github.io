/* Portofolio — Muhammad Fikri Bari
   Tanpa framework. Semua fitur bersifat tambahan: tanpa JavaScript halaman tetap terbaca. */
(function () {
  "use strict";

  /* Isi website dibaca dari data/*.json (diubah lewat Pages CMS, lihat .pages.yml).
     - Teks di index.html tetap jadi cadangan jika file gagal dimuat atau JavaScript mati.
     - Penanda waktu (?v=...) membuat perubahan langsung terlihat: GitHub Pages menyuruh
       browser menyimpan file selama 10 menit.
     - Semua isi harus sudah ada sebelum efek scroll, cahaya kursor, dan tombol dipasang. */
  var root = document.documentElement;
  var CONTACTS = { // jenis kontak → label dan ikon (#i-...)
    email: ["Email", "mail"], github: ["GitHub", "github"], whatsapp: ["WhatsApp", "chat"],
    instagram: ["Instagram", "instagram"], linkedin: ["LinkedIn", "linkedin"],
    lokasi: ["Lokasi", "pin"], website: ["Website", "arrow"]
  };

  loadData(["utama", "profile", "projects", "pengalaman", "pendidikan", "skill", "proses", "kontak"], function (d) {
    // Kesalahan isi di satu bagian tidak boleh mematikan bagian lain
    [
      [renderMain, d.utama], [renderProfile, d.profile], [renderExperience, d.pengalaman], [renderEducation, d.pendidikan],
      [renderSkills, d.skill], [renderProcess, d.proses], [renderContact, d.kontak]
    ].forEach(function (job) {
      if (!job[1]) return;
      try { job[0](job[1]); } catch (e) { console.error(e); }
    });
    renderProjects(d.projects);
    initPhoto();
    initCv();
    initCopy();
    bindCardGlow();
    if (root.classList.contains("motion")) initScrollEffects();
  });

  // Muat semua file data; done() dipanggil setelah semuanya selesai (yang gagal bernilai null)
  function loadData(names, done) {
    var out = {}, left = names.length, stamp = Date.now();
    names.forEach(function (name) {
      fetch("data/" + name + ".json?v=" + stamp)
        .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
        .catch(function (e) { console.warn("data/" + name + ".json tidak terbaca", e); return null; })
        .then(function (json) { out[name] = json; if (--left === 0) done(out); });
    });
  }

  function $(sel) { return document.querySelector(sel); }
  function rows(v) { return Array.isArray(v) ? v.filter(Boolean) : []; }
  function setText(node, text) { if (node && text) node.textContent = text; }
  function icon(name, cls) {
    var wrap = el("span");
    wrap.innerHTML = '<svg class="icon" aria-hidden="true"><use/></svg>';
    var svg = wrap.firstChild;
    if (cls) svg.classList.add(cls);
    svg.firstChild.setAttribute("href", "#i-" + name);
    return svg;
  }
  function isWebLink(v) { return /^https?:\/\/\S+$/i.test(v || ""); }

  /* Bagian utama: nama, peran, deskripsi, lokasi, foto, CV, kutipan */
  function renderMain(d) {
    var lines = (d.nama || "").split(/\r?\n/).map(function (t) { return t.trim(); }).filter(Boolean);
    var name = $(".hero__name");
    if (name && lines.length) {
      name.textContent = "";
      lines.forEach(function (line, i) {
        if (i) name.appendChild(el("br"));
        name.appendChild(document.createTextNode(line));
      });
      setText($("[data-name]"), lines.join(" "));
    }
    setText($(".hero__role"), d.peran);
    setText($(".hero__desc"), d.deskripsi);
    setText($("[data-location]"), d.lokasi);
    setText($(".quote blockquote p"), d.kutipan);
    setText($(".signature"), d.tanda_tangan);

    // Foto bawaan punya dua format (webp + png). Foto lain cukup satu file.
    var img = $(".hero__img");
    if (img) {
      if (lines.length) img.alt = "Foto " + lines.join(" ");
      if (d.foto && !/^\/?assets\/foto\.(webp|png)$/.test(d.foto)) {
        var source = img.parentElement.querySelector("source");
        if (source) source.remove();
        img.src = d.foto;
      }
    }
    if (d.cv) document.querySelectorAll("[data-cv]").forEach(function (a) { a.setAttribute("href", d.cv); });
  }

  /* Tagline + statistik di hero (maks. 3) */
  function renderProfile(p) {
    setText($(".hero__tagline"), p.tagline);
    var list = $(".stats");
    var stats = rows(p.stats).filter(function (s) { return s.value; }).slice(0, 3);
    if (!list || !stats.length) return;
    list.textContent = "";
    stats.forEach(function (s) {
      var li = el("li");
      li.appendChild(el("span", "stats__num", s.value));
      var label = el("span", "stats__label", s.label || "");
      if (s.note) {
        label.appendChild(document.createTextNode(" "));
        label.appendChild(el("span", "stats__sub", s.note));
      }
      li.appendChild(label);
      list.appendChild(li);
    });
  }

  function renderExperience(d) {
    setText($("#pengalaman .section__lead"), d.pengantar);
    fillOrgs($("[data-jobs]"), d.pengalaman, "h3");
    fillTimeline($("[data-activities]"), d.kegiatan);
  }

  function renderEducation(d) {
    setText($("#pendidikan .section__lead"), d.pengantar);
    fillTimeline($("#pendidikan .timeline"), d.pendidikan);
    fillOrgs($("[data-orgs]"), d.organisasi, "h4");
  }

  // Daftar bergaris: { periode, nama, keterangan }
  function fillTimeline(list, data) {
    var items = rows(data);
    if (!list || !items.length) return;
    list.textContent = "";
    items.forEach(function (s) {
      var li = el("li");
      if (s.periode) li.appendChild(el("p", "timeline__date", s.periode));
      li.appendChild(el("h4", "timeline__title", s.nama || ""));
      if (s.keterangan) li.appendChild(el("p", "timeline__text", s.keterangan));
      list.appendChild(li);
    });
  }

  // Kartu jabatan (magang, organisasi): { periode, jabatan, nama, tugas[] }
  function fillOrgs(box, data, heading) {
    var items = rows(data);
    if (!box || !items.length) return;
    box.textContent = "";
    items.forEach(function (o) {
      var card = el("article", "org");
      if (o.periode) card.appendChild(el("p", "timeline__date", o.periode));
      card.appendChild(el(heading, "org__title", o.jabatan || ""));
      if (o.nama) card.appendChild(el("p", "org__meta", o.nama));
      var tasks = rows(o.tugas);
      if (tasks.length) {
        var ul = el("ul", "org__list");
        tasks.forEach(function (t) { ul.appendChild(el("li", null, t)); });
        card.appendChild(ul);
      }
      box.appendChild(card);
    });
  }

  function renderSkills(d) {
    fillChips($("[data-hard]"), rows(d.hard).map(function (s) {
      var li = el("li", "chip" + (s.unggulan ? " chip--red" : ""), s.nama || "");
      if (s.catatan) {
        li.appendChild(document.createTextNode(" "));
        li.appendChild(el("small", null, s.catatan));
      }
      return li;
    }));
    fillChips($("[data-soft]"), rows(d.soft).map(function (t) { return el("li", "chip", t); }));
  }
  function fillChips(list, items) {
    if (!list || !items.length) return;
    list.textContent = "";
    items.forEach(function (li) { list.appendChild(li); });
  }

  function renderProcess(d) {
    var list = $(".process"), steps = rows(d.langkah);
    if (!list || steps.length < 2) return;
    list.textContent = "";
    list.style.setProperty("--steps", steps.length); // jumlah kolom di desktop
    steps.forEach(function (s, i) {
      var li = el("li", "step");
      var ic = el("span", "step__icon");
      ic.appendChild(icon(s.ikon || "spark"));
      li.appendChild(ic);
      var body = el("div", "step__body");
      body.appendChild(el("p", "step__num", String(i + 1).padStart(2, "0")));
      body.appendChild(el("h3", "step__title", s.judul || ""));
      body.appendChild(el("p", "step__text", s.teks || ""));
      li.appendChild(body);
      list.appendChild(li);
    });
  }

  function renderContact(d) {
    setText($(".contact__intro"), d.pengantar);
    var list = $(".contact-list");
    var items = rows(d.kontak).filter(function (k) { return k.teks && CONTACTS[k.jenis]; });
    if (!list || !items.length) return;
    list.textContent = "";
    items.forEach(function (k) { list.appendChild(contactItem(k)); });
  }

  function contactItem(k) {
    var info = CONTACTS[k.jenis], isMail = k.jenis === "email", linked = !isMail && isWebLink(k.link);
    var li = el("li");
    var box = linked ? el("a", "contact-item") : li; // tanpa link: <li> sendiri yang jadi kartunya
    if (linked) {
      box.href = k.link;
      box.target = "_blank";
      box.rel = "noopener";
      li.appendChild(box);
    } else {
      li.className = "contact-item" + (isMail ? " contact-item--email" : "");
    }
    var ic = el("span", "contact-item__icon");
    ic.appendChild(icon(info[1]));
    box.appendChild(ic);
    var text = el("span", "contact-item__text");
    text.appendChild(el("span", "contact-item__label", info[0]));
    var value = el(isMail ? "a" : "span", "contact-item__value", k.teks);
    if (isMail) value.href = "mailto:" + k.teks;
    text.appendChild(value);
    box.appendChild(text);
    if (linked) box.appendChild(icon("arrow", "contact-item__go"));
    if (isMail) {
      var btn = el("button", "copy-btn");
      btn.type = "button";
      btn.setAttribute("data-copy", k.teks);
      btn.setAttribute("aria-label", "Salin alamat email");
      btn.appendChild(icon("copy"));
      var label = el("span", null, "Salin");
      label.setAttribute("data-copy-label", "");
      btn.appendChild(label);
      box.appendChild(btn);
    }
    return li;
  }

  function renderProjects(data) {
    var wrap = document.querySelector("[data-projects]");
    if (!wrap) return;
    var list = rows(data);
    wrap.textContent = "";
    if (!list.length) {
      wrap.appendChild(el("p", "projects__empty", data ? "Proyek segera ditambahkan." : "Daftar proyek gagal dimuat. Coba muat ulang halaman."));
      return;
    }
    list.forEach(function (p, i) { wrap.appendChild(projectCard(p, i)); });
  }

  function projectCard(p, i) {
    var card = el("article", "project");

    var media = el("div", "project__media");
    media.setAttribute("aria-hidden", "true");
    media.appendChild(el("span", "project__num", String(i + 1).padStart(2, "0")));
    if (p.image) {
      var img = el("img");
      img.src = p.image;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () { img.remove(); });
      media.appendChild(img);
    }
    card.appendChild(media);

    var body = el("div", "project__body");
    var top = el("div", "project__top");
    if (p.type) top.appendChild(el("p", "project__type", p.type));
    if (p.period) top.appendChild(el("p", "project__date", p.period));
    body.appendChild(top);
    body.appendChild(el("h3", "project__title", p.title || "Tanpa judul"));
    if (p.description) body.appendChild(el("p", "project__desc", p.description));
    if (p.role) {
      var role = el("p", "project__role");
      role.appendChild(el("strong", null, "Peran:"));
      role.appendChild(document.createTextNode(" " + p.role));
      body.appendChild(role);
    }
    var tech = Array.isArray(p.tech) ? p.tech.filter(Boolean) : [];
    if (tech.length) {
      var chips = el("ul", "chips");
      chips.setAttribute("aria-label", "Teknologi");
      tech.forEach(function (t) { chips.appendChild(el("li", "chip", t)); });
      body.appendChild(chips);
    }

    // Link hanya dipasang jika alamatnya http(s) yang valid. Tanpa link: tampilkan status
    // (mis. "Sudah digunakan") jika diisi, selain itu "Demo segera".
    var foot = el("div", "project__foot");
    var hasLink = isWebLink(p.link);
    if (p.status) foot.appendChild(el("span", "live", p.status));
    if (hasLink) {
      var a = el("a", "project__link", "Lihat proyek ");
      a.href = p.link;
      a.target = "_blank";
      a.rel = "noopener";
      a.insertAdjacentHTML("beforeend", '<svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg>');
      foot.appendChild(a);
    } else if (!p.status) {
      foot.appendChild(el("span", "soon", "Demo segera"));
    }
    body.appendChild(foot);
    card.appendChild(body);
    return card;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* Tahun otomatis di footer */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* Foto: siluet placeholder tampil sampai assets/foto.png berhasil dimuat.
     Jika file belum ada, <img> dibuang agar tidak muncul ikon gambar rusak. */
  function initPhoto() {
    var photo = document.querySelector(".hero__photo");
    var img = photo && photo.querySelector(".hero__img");
    if (img) {
      var onLoad = function () { photo.classList.add("has-photo"); };
      var onError = function () { img.remove(); };
      if (img.complete) {
        img.naturalWidth > 0 ? onLoad() : onError();
      } else {
        img.addEventListener("load", onLoad, { once: true });
        img.addEventListener("error", onError, { once: true });
      }
    }
  }

  /* CV: kalau assets/cv.pdf belum diunggah ke GitHub Pages, tombol diganti
     menjadi "CV segera" (abu-abu) supaya tidak ada link mati.
     Hanya dicek saat dibuka lewat http(s); saat dibuka langsung dari file, dilewati. */
  function initCv() {
    var cvLinks = document.querySelectorAll("[data-cv]");
    if (cvLinks.length && /^https?:$/.test(location.protocol) && window.fetch) {
      fetch(cvLinks[0].getAttribute("href"), { method: "HEAD", cache: "no-store" })
        .then(function (res) {
          var type = res.headers.get("content-type") || "";
          if (!res.ok || type.indexOf("pdf") === -1) disableCv();
        })
        .catch(function () { /* jaringan bermasalah: biarkan tombol apa adanya */ });
    }
    function disableCv() {
      cvLinks.forEach(function (a) {
        a.removeAttribute("href");
        a.removeAttribute("download");
        a.classList.add("is-disabled");
        a.setAttribute("aria-disabled", "true");
        var label = a.querySelector("[data-cv-label]");
        if (label) label.textContent = "CV segera";
      });
    }
  }

  /* Tombol "Salin" email */
  function initCopy() {
    var status = document.querySelector("[data-copy-status]");
    document.querySelectorAll("[data-copy]").forEach(function (btn) {
      var label = btn.querySelector("[data-copy-label]");
      var timer;
      btn.addEventListener("click", function () {
        copyText(btn.getAttribute("data-copy")).then(function (ok) {
          if (label) label.textContent = ok ? "Tersalin!" : "Gagal";
          btn.classList.toggle("is-copied", ok);
          if (status) status.textContent = ok ? "Alamat email disalin." : "Gagal menyalin, silakan salin manual.";
          clearTimeout(timer);
          timer = setTimeout(function () {
            if (label) label.textContent = "Salin";
            btn.classList.remove("is-copied");
          }, 2000);
        });
      });
    });
  }

  /* Kartu proyek: posisi kursor untuk efek cahaya */
  function bindCardGlow() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll(".project").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* Efek scroll — hanya jika <html> punya kelas "motion" (lihat <head>) */

  function initScrollEffects() {
    /* 1. Elemen muncul saat masuk layar */
    var revealSel = [
      ".section__head > :not(.section__title)", ".project", ".block-title",
      ".timeline li", ".org", ".chips--lg .chip", ".step", ".quote",
      "#kontak .eyebrow", ".contact__intro", ".contact-list > li"
    ].join(",");
    document.querySelectorAll(revealSel).forEach(function (el) { el.setAttribute("data-reveal", ""); });
    document.querySelectorAll(".section__title, .contact__title").forEach(function (el) {
      el.setAttribute("data-reveal", "wipe");
    });

    var items = document.querySelectorAll("[data-reveal]");
    items.forEach(function (el) { // urutan dalam satu kelompok → jeda bertahap
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) {
        return c.hasAttribute("data-reveal");
      });
      el.style.setProperty("--i", Math.min(sibs.indexOf(el), 8));
    });

    // Judul "wipe" terpotong penuh oleh clip-path sehingga dianggap tak terlihat,
    // jadi yang dipantau adalah pembungkusnya.
    var targetFor = new Map();
    items.forEach(function (el) {
      var watch = el.getAttribute("data-reveal") === "wipe" ? el.parentElement : el;
      targetFor.set(watch, (targetFor.get(watch) || []).concat(el));
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          targetFor.get(entry.target).forEach(function (el) { el.classList.add("is-visible"); });
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    targetFor.forEach(function (_, watch) { io.observe(watch); });

    /* 2. Efek yang mengikuti posisi scroll */
    var bar = document.querySelector(".scroll-progress");
    var hero = document.querySelector(".hero");
    var process = document.querySelector(".process");
    var steps = process ? Array.prototype.slice.call(process.querySelectorAll(".step")) : [];
    var wide = window.matchMedia("(min-width: 900px)");
    if (bar) bar.classList.add("is-on");
    if (process) process.classList.add("is-tracking");

    var ticking = false;
    function requestUpdate() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    function update() {
      ticking = false;
      var vh = window.innerHeight;
      var y = window.scrollY;
      var max = root.scrollHeight - vh;

      if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
      if (hero && y < vh * 1.5) hero.style.setProperty("--py", (y * 0.35).toFixed(1) + "px");

      if (process && steps.length) {
        var p, active = [];
        if (wide.matches) {
          // Desktop (horizontal): garis terisi saat bagian ini naik dari 85% ke 40% tinggi layar
          var rect = process.getBoundingClientRect();
          p = clamp((vh * 0.85 - rect.top) / (vh * 0.45));
          steps.forEach(function (s, i) { active.push(p > 0 && p >= i / (steps.length - 1) - 0.01); });
        } else {
          // HP (vertikal): garis mengikuti titik di 60% tinggi layar
          var marker = vh * 0.6;
          var centers = steps.map(function (s) {
            var r = s.querySelector(".step__icon").getBoundingClientRect();
            return r.top + r.height / 2;
          });
          var first = centers[0], last = centers[centers.length - 1];
          p = clamp((marker - first) / (last - first));
          centers.forEach(function (c) { active.push(c <= marker); });
        }
        process.style.setProperty("--p", p.toFixed(3));
        var current = active.lastIndexOf(true);
        steps.forEach(function (s, i) {
          s.classList.toggle("is-active", active[i]);
          s.classList.toggle("is-current", i === current);
        });
      }
    }

    function clamp(v) { return Math.max(0, Math.min(1, v)); }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
})();
