import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { supabase } from "./supabase";
import Dialog from "./components/Dialog";
import Icon from "./components/Icon";
import ArticleCard, { Cover } from "./components/ArticleCard";
import ArticleEditor from "./components/ArticleEditor";
import LoginDialog from "./components/LoginDialog";
import { DEMO_ARTICLES } from "./data/demo";
import {
  createPayload,
  filterArticles,
  formatDate,
  readingMinutes,
  readStoredArticles,
  slugify,
} from "./lib/articles";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/dm-serif-display/latin-400-italic.css";
import "./style.css";

const DEMO_KEY = "newshub:demo:articles:v2";
const isDemo =
  !supabase || new URLSearchParams(window.location.search).get("demo") === "1";
const SAVED_KEY = `newshub:bookmarks:${isDemo ? "demo" : "live"}:v2`;

function loadDemo() {
  try {
    return readStoredArticles(window.localStorage, DEMO_KEY, DEMO_ARTICLES);
  } catch {
    return {
      articles: DEMO_ARTICLES,
      warning:
        "Penyimpanan browser tidak tersedia. Perubahan demo mungkin tidak dapat disimpan.",
    };
  }
}

function loadBookmarks() {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    return Array.isArray(value)
      ? value.filter((id) => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function App() {
  const [initialDemo] = useState(loadDemo);
  const [articles, setArticles] = useState(isDemo ? initialDemo.articles : []);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [view, setView] = useState("journal");
  const [demoEditing, setDemoEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [saved, setSaved] = useState(loadBookmarks);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(undefined);
  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetError, setResetError] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [loading, setLoading] = useState(!isDemo);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState(isDemo ? initialDemo.warning : "");
  const [pageSize, setPageSize] = useState(6);
  const canEdit = isDemo
    ? demoEditing
    : ["owner", "admin", "editor"].includes(role);
  const canDelete = isDemo ? demoEditing : ["owner", "admin"].includes(role);
  const studio = view === "studio" && canEdit;
  const published = useMemo(
    () => articles.filter((article) => article.status === "published"),
    [articles],
  );
  const featured = filterArticles(published)[0];

  const refresh = useCallback(async () => {
    if (isDemo) return;
    setLoading(true);
    setLoadError("");
    try {
      const result = await supabase
        .from("newshub_articles")
        .select("*")
        .order("created_at", { ascending: false });
      if (result.error) throw result.error;
      setArticles(result.data || []);
    } catch {
      setLoadError(
        "Artikel belum bisa dimuat. Periksa koneksi, lalu coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setUser(data.session?.user || null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (!session) {
        setRole(null);
        setEditing(undefined);
        setSelected(null);
        setView("journal");
        setFilter("all");
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    setRole(null);
    refresh();
    if (user)
      supabase
        .from("app_memberships")
        .select("role")
        .eq("app_key", "NEWSHUB")
        .eq("user_id", user.id)
        .maybeSingle()
        .then(({ data, error }) => {
          if (!active) return;
          setRole(data?.role || null);
          if (error)
            setNotice(
              "Hak akses editor belum dapat diperiksa. Coba masuk kembali.",
            );
        });
    return () => {
      active = false;
    };
  }, [user?.id, refresh]);

  useEffect(() => {
    setPageSize(6);
  }, [query, filter, sort, view]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    function readHash() {
      if (!window.location.hash.startsWith("#artikel/")) return;
      try {
        const id = decodeURIComponent(window.location.hash.slice(9));
        const article = articles.find(
          (item) => item.id === id && (item.status === "published" || canEdit),
        );
        if (article) setSelected(article);
      } catch {
        /* Ignore malformed shared links. */
      }
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [articles, canEdit]);

  const items = useMemo(
    () =>
      filterArticles(articles, {
        query,
        status: filter,
        saved,
        sort,
        canEdit: studio,
      }),
    [articles, query, filter, saved, sort, studio],
  );
  const savedCount = articles.filter(
    (article) =>
      saved.includes(article.id) && (studio || article.status === "published"),
  ).length;

  function openReader(article) {
    setSelected(article);
    window.history.replaceState(
      null,
      "",
      `#artikel/${encodeURIComponent(article.id)}`,
    );
  }
  function closeReader() {
    setSelected(null);
    if (window.location.hash.startsWith("#artikel/"))
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}#articles`,
      );
  }
  function browse(nextView = "journal", nextFilter = "all") {
    setView(nextView);
    setFilter(nextFilter);
    setQuery("");
    document
      .getElementById("articles")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function enterStudio() {
    if (isDemo) {
      setDemoEditing(true);
      browse("studio");
    } else if (canEdit) browse("studio");
    else if (user)
      setNotice(
        "Akun ini belum memiliki akses editor. Hubungi pengelola untuk mendapatkan izin.",
      );
    else setLoginOpen(true);
  }
  function startEditor(article = null) {
    closeReader();
    setEditing(article);
  }
  function updateDemo(nextArticles) {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(nextArticles));
      setArticles(nextArticles);
      return null;
    } catch {
      return "Browser tidak dapat menyimpan perubahan. Kosongkan ruang penyimpanan atau izinkan penyimpanan situs, lalu coba lagi.";
    }
  }
  function toggleSave(id) {
    const next = saved.includes(id)
      ? saved.filter((value) => value !== id)
      : [...saved, id];
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      setSaved(next);
      setNotice(
        saved.includes(id)
          ? "Dihapus dari bacaan tersimpan."
          : "Ditambahkan ke bacaan tersimpan.",
      );
    } catch {
      setNotice(
        "Bacaan belum dapat disimpan. Penyimpanan browser tidak tersedia.",
      );
    }
  }
  async function saveArticle(form, existing) {
    if (!canEdit) return "Akses editor diperlukan untuk menyimpan artikel.";
    setBusy(true);
    try {
      const payload = createPayload(form, existing);
      if (isDemo) {
        const next = existing
          ? articles.map((article) =>
              article.id === existing.id ? { ...article, ...payload } : article,
            )
          : [
              {
                ...payload,
                id: crypto.randomUUID(),
                slug: `${slugify(form.title)}-${Date.now().toString(36)}`,
                created_at: new Date().toISOString(),
              },
              ...articles,
            ];
        const error = updateDemo(next);
        if (error) return error;
      } else {
        if (!user) return "Sesi berakhir. Silakan masuk kembali.";
        const result = existing
          ? await supabase
              .from("newshub_articles")
              .update(payload)
              .eq("id", existing.id)
              .select()
              .single()
          : await supabase
              .from("newshub_articles")
              .insert({
                ...payload,
                slug: `${slugify(form.title)}-${Date.now().toString(36)}`,
                author_id: user.id,
              })
              .select()
              .single();
        if (result.error) throw result.error;
        setArticles((current) =>
          existing
            ? current.map((article) =>
                article.id === existing.id ? result.data : article,
              )
            : [result.data, ...current],
        );
      }
      setEditing(undefined);
      setNotice(
        form.status === "published"
          ? "Artikel berhasil diterbitkan."
          : "Draf berhasil disimpan.",
      );
      return null;
    } catch {
      return "Artikel belum tersimpan. Periksa koneksi dan izin editor, lalu coba lagi. Drafmu tetap ada di sini.";
    } finally {
      setBusy(false);
    }
  }
  async function deleteArticle() {
    if (!canDelete || !deleting) return;
    setDeleteError("");
    setBusy(true);
    try {
      if (isDemo) {
        const error = updateDemo(
          articles.filter((article) => article.id !== deleting.id),
        );
        if (error) throw new Error(error);
      } else {
        const { error } = await supabase
          .from("newshub_articles")
          .delete()
          .eq("id", deleting.id)
          .select("id")
          .single();
        if (error) throw error;
        setArticles((current) =>
          current.filter((article) => article.id !== deleting.id),
        );
      }
      if (selected?.id === deleting.id) closeReader();
      setDeleting(null);
      setNotice("Artikel sudah dihapus.");
    } catch {
      setDeleteError(
        "Artikel belum dapat dihapus. Periksa koneksi, penyimpanan, atau izin akunmu.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function signIn(email, password) {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error)
        return "Belum bisa masuk. Periksa email dan kata sandi, lalu coba lagi.";
      setLoginOpen(false);
      setNotice("Berhasil masuk. Hak akses editorial sedang diperiksa.");
      return null;
    } catch {
      return "Tidak dapat menghubungi layanan akun. Coba lagi setelah koneksi pulih.";
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    if (isDemo) {
      setDemoEditing(false);
      setView("journal");
      setFilter("all");
      return;
    }
    const { error } = await supabase.auth.signOut();
    setNotice(
      error
        ? "Belum bisa keluar. Periksa koneksi dan coba lagi."
        : "Kamu sudah keluar dari studio.",
    );
  }
  async function shareArticle(article) {
    const url = new URL(window.location.href);
    url.hash = `artikel/${encodeURIComponent(article.id)}`;
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice(
        isDemo
          ? "Tautan disalin. Artikel demo yang kamu buat hanya tersedia di browser ini."
          : "Tautan artikel disalin.",
      );
    } catch {
      setNotice(
        "Salin tautan artikel dari bilah alamat browser untuk membagikannya.",
      );
    }
  }

  return (
    <>
      <a href="#main" className="skip-link">
        Lewati ke konten
      </a>
      {isDemo && (
        <div className="demo-bar">
          <div className="wrap">
            <span>
              <i />
              Ruang demo{" "}
              <span className="demo-description">
                · Artikel contoh. Perubahan tersimpan di browser ini.
              </span>
            </span>
            <button onClick={enterStudio}>
              Coba studio <Icon name="northeast" size={13} />
            </button>
          </div>
        </div>
      )}
      <header className="site-header">
        <div className="wrap header-inner">
          <a
            href={window.location.pathname + window.location.search}
            className="brand"
            aria-label="NewsHub beranda"
          >
            <span className="brand-mark">n.</span>
            <span>
              NewsHub
              <span className="brand-subtitle">AN INDEPENDENT JOURNAL</span>
            </span>
          </a>
          <nav className="main-nav" aria-label="Navigasi utama">
            <button
              className={
                view === "journal" && filter !== "saved" ? "active" : ""
              }
              onClick={() => browse()}
            >
              Jurnal
            </button>
            <button
              className={filter === "saved" ? "active" : ""}
              onClick={() => browse("journal", "saved")}
            >
              Tersimpan<span>{savedCount}</span>
            </button>
            <a href="#about">Tentang</a>
          </nav>
          <div className="header-actions">
            {(user || demoEditing) && (
              <button
                className="icon-button logout-button"
                aria-label="Keluar dari studio"
                title="Keluar dari studio"
                onClick={signOut}
              >
                <Icon name="logout" size={18} />
              </button>
            )}
            <button
              className="button button-dark button-sm"
              onClick={enterStudio}
            >
              Studio editorial <Icon name="northeast" size={15} />
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="wrap hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow">
              <span className="thin-line" />A SPACE FOR CURIOUS MINDS
            </div>
            <h1 id="hero-title">
              Ide yang tumbuh.
              <br />
              Cerita yang <em>tinggal.</em>
            </h1>
            <p>
              Sedikit rasa ingin tahu. Sudut pandang baru.
              <br className="desktop-break" /> Tulisan-tulisan yang memberi
              ruang untuk berpikir.
            </p>
            <button className="button button-primary" onClick={() => browse()}>
              Temukan bacaanmu <Icon name="arrow" size={18} />
            </button>
            <div className="hero-footnote">
              <span className="little-asterisk">
                <Icon name="asterisk" />
              </span>
              <span>Dibaca pelan, dipikirkan dalam.</span>
              <span className="hero-issue">VOL. 01 / 2026</span>
            </div>
          </div>
          {featured ? (
            <article className="featured">
              <button
                className="featured-art"
                aria-label={`Baca pilihan redaksi: ${featured.title}`}
                onClick={() => openReader(featured)}
              >
                <Cover article={featured} large />
                <span className="featured-badge">
                  <Icon name="book" size={14} /> PILIHAN TERBARU
                </span>
              </button>
              <div className="featured-info">
                <div>
                  <p className="eyebrow">
                    THE FEATURED STORY{" "}
                    <span>— {readingMinutes(featured.content)} MENIT BACA</span>
                  </p>
                  <h2>
                    <button onClick={() => openReader(featured)}>
                      {featured.title}
                    </button>
                  </h2>
                </div>
                <button
                  className="round-arrow"
                  aria-label={`Baca ${featured.title}`}
                  onClick={() => openReader(featured)}
                >
                  <Icon name="northeast" />
                </button>
              </div>
            </article>
          ) : (
            <div className="hero-placeholder">
              <span className="eyebrow">A NEW CHAPTER</span>
              <span className="placeholder-serif">
                Every story
                <br />
                starts with
                <br />
                <em>an idea.</em>
              </span>
              <span>NEWSHUB JOURNAL / 2026</span>
            </div>
          )}
        </section>
        <div className="journal-band" aria-hidden="true">
          <div className="wrap">
            <span>Perspektif baru</span>
            <i>
              <Icon name="asterisk" />
            </i>
            <span>Ide sehari-hari</span>
            <i>
              <Icon name="asterisk" />
            </i>
            <span>Cerita bermakna</span>
            <i>
              <Icon name="asterisk" />
            </i>
            <span>Selalu ingin tahu</span>
          </div>
        </div>

        <section
          className="wrap journal-section"
          id="articles"
          aria-labelledby="journal-title"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">
                {studio ? "YOUR EDITORIAL WORKSPACE" : "FRESH FROM THE JOURNAL"}
              </p>
              <h2 id="journal-title">
                {studio
                  ? "Di balik cerita."
                  : filter === "saved"
                    ? "Untuk dibaca nanti."
                    : "Bacaan untuk hari ini."}
                <span className="heading-dot">
                  <Icon name="asterisk" />
                </span>
              </h2>
              <p>
                {studio
                  ? "Tulis, rapikan, dan publikasikan ide dari satu tempat."
                  : filter === "saved"
                    ? "Pilihanmu, tersimpan di browser ini."
                    : "Ambil jeda. Temukan sesuatu yang menarik."}
              </p>
            </div>
            {studio ? (
              <button
                className="button button-primary"
                onClick={() => startEditor()}
              >
                <Icon name="plus" size={18} />
                Tulis artikel
              </button>
            ) : (
              <span className="section-count">
                {published.length.toString().padStart(2, "0")}{" "}
                <span>ARTIKEL TERBIT</span>
              </span>
            )}
          </div>
          {studio && (
            <div className="studio-overview">
              <div>
                <Icon name="book" />
                <strong>{published.length}</strong>
                <span>Artikel terbit</span>
              </div>
              <div>
                <Icon name="edit" />
                <strong>
                  {
                    articles.filter((article) => article.status === "draft")
                      .length
                  }
                </strong>
                <span>Draf dalam proses</span>
              </div>
              <div className="studio-identity">
                <span className="avatar">
                  {isDemo
                    ? "D"
                    : (user?.email || "N").slice(0, 1).toUpperCase()}
                </span>
                <span>
                  <strong>{isDemo ? "Studio demo" : user?.email}</strong>
                  <small>
                    {isDemo
                      ? "Perubahan hanya di browser ini"
                      : `Akses ${role}`}
                  </small>
                </span>
                {isDemo && (
                  <button
                    className="text-button"
                    onClick={() => {
                      setResetError("");
                      setResetOpen(true);
                    }}
                  >
                    Reset demo
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="journal-toolbar">
            <div
              className="filter-tabs"
              role="group"
              aria-label="Filter artikel"
            >
              {[
                ["all", studio ? "Semua artikel" : "Semua bacaan"],
                ...(studio
                  ? [
                      ["published", "Terbit"],
                      ["draft", "Draf"],
                    ]
                  : []),
                ["saved", "Tersimpan"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={filter === value ? "active" : ""}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {value === "saved" && <Icon name="bookmark" size={15} />}
                  {label}
                  {value === "saved" && <span>{savedCount}</span>}
                </button>
              ))}
            </div>
            <div className="search-sort">
              <div className="search-field">
                <Icon name="search" size={17} />
                <input
                  type="search"
                  aria-label="Cari artikel"
                  placeholder="Cari sesuatu yang menarik…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <select
                aria-label="Urutkan artikel"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="newest">Terbaru</option>
                <option value="oldest">Terlama</option>
                <option value="title">Judul A–Z</option>
              </select>
            </div>
          </div>
          {query && (
            <p className="search-summary" role="status">
              {items.length} artikel untuk “{query}”{" "}
              <button className="text-button" onClick={() => setQuery("")}>
                Hapus pencarian
              </button>
            </p>
          )}
          {loading ? (
            <div
              className="article-grid"
              aria-busy="true"
              aria-label="Memuat artikel"
            >
              {[0, 1, 2].map((index) => (
                <div className="skeleton-card" key={index}>
                  <div />
                  <span />
                  <span />
                  <span />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="empty-state" role="alert">
              <span className="empty-icon">
                <Icon name="info" size={26} />
              </span>
              <h3>Sejenak, ada kendala.</h3>
              <p>{loadError}</p>
              <div>
                <button className="button button-primary" onClick={refresh}>
                  <Icon name="refresh" size={17} />
                  Coba lagi
                </button>
                <a href="?demo=1" className="button button-quiet">
                  Jelajahi demo
                </a>
              </div>
            </div>
          ) : items.length ? (
            <>
              <div className="article-grid">
                {items.slice(0, pageSize).map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    saved={saved.includes(article.id)}
                    onSave={toggleSave}
                    onRead={openReader}
                    onEdit={startEditor}
                    onDelete={(article) => {
                      setDeleteError("");
                      setDeleting(article);
                    }}
                    canEdit={studio}
                    canDelete={studio && canDelete}
                  />
                ))}
              </div>
              <div className="list-footer">
                <span>
                  Menampilkan {Math.min(pageSize, items.length)} dari{" "}
                  {items.length} artikel
                </span>
                {items.length > pageSize ? (
                  <button
                    className="button button-outline"
                    onClick={() => setPageSize((current) => current + 6)}
                  >
                    Baca lebih banyak <Icon name="plus" size={16} />
                  </button>
                ) : (
                  <span className="end-mark">
                    YOU'RE ALL CAUGHT UP{" "}
                    <span>
                      <Icon name="asterisk" />
                    </span>
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">
                <Icon
                  name={filter === "saved" ? "bookmark" : "book"}
                  size={26}
                />
              </span>
              <h3>
                {query
                  ? "Belum menemukan yang dicari."
                  : filter === "saved"
                    ? "Simpan cerita yang menarik."
                    : filter === "draft"
                      ? "Ruang untuk ide berikutnya."
                      : "Cerita pertama segera hadir."}
              </h3>
              <p>
                {query
                  ? "Coba judul, nama penulis, atau kata kunci yang berbeda."
                  : filter === "saved"
                    ? "Tekan ikon penanda pada artikel. Bacaan pilihanmu akan ada di sini."
                    : studio
                      ? "Mulai dari satu paragraf. Kamu bisa menyimpannya sebagai draf."
                      : "Artikel akan muncul di sini setelah diterbitkan oleh redaksi."}
              </p>
              {query || filter === "saved" ? (
                <button
                  className="button button-outline"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  Lihat semua artikel <Icon name="arrow" size={17} />
                </button>
              ) : (
                studio && (
                  <button
                    className="button button-primary"
                    onClick={() => startEditor()}
                  >
                    <Icon name="plus" size={17} />
                    Tulis artikel pertama
                  </button>
                )
              )}
            </div>
          )}
        </section>
        <section className="about-section" id="about">
          <div className="wrap about-grid">
            <div>
              <p className="eyebrow">A NOTE FROM NEWSHUB</p>
              <h2>
                Hal baik dimulai dari
                <br />
                <em>rasa ingin tahu.</em>
              </h2>
            </div>
            <div>
              <p>
                Kami percaya setiap ide layak mendapat ruang. NewsHub adalah
                tempat untuk mengeksplorasi pemikiran, merangkai cerita, dan
                membagikan sudut pandang.
              </p>
              <p>
                Kenali sebuah gagasan lewat tulisan. Atau mulai ceritamu sendiri
                di studio editorial.
              </p>
              <button className="about-link" onClick={enterStudio}>
                Masuk ke ruang menulis <Icon name="northeast" size={20} />
              </button>
            </div>
            <span className="about-asterisk" aria-hidden="true">
              <Icon name="asterisk" />
            </span>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="wrap footer-main">
          <a
            className="brand"
            href={window.location.pathname + window.location.search}
          >
            <span className="brand-mark">n.</span>
            <span>
              NewsHub
              <span className="brand-subtitle">GOOD IDEAS DESERVE A HOME.</span>
            </span>
          </a>
          <div>
            <button onClick={() => browse()}>Jurnal</button>
            <button onClick={() => browse("journal", "saved")}>
              Tersimpan
            </button>
            <a
              href="https://github.com/Torrayz/pemprograman2_13nov"
              target="_blank"
              rel="noreferrer"
            >
              GitHub <Icon name="northeast" size={13} />
            </a>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>
            © {new Date().getFullYear()} NewsHub · Dibuat oleh Tri Puji Antoro
          </span>
          <span>Made with intention. Read with curiosity.</span>
        </div>
      </footer>

      {notice && (
        <div className="toast" role="status">
          <Icon name="info" size={18} />
          <span>{notice}</span>
          <button
            className="icon-button"
            aria-label="Tutup pemberitahuan"
            onClick={() => setNotice("")}
          >
            <Icon name="close" size={17} />
          </button>
        </div>
      )}
      {selected && (selected.status === "published" || canEdit) && (
        <Dialog
          label={selected.title}
          className="reader-dialog"
          onClose={closeReader}
        >
          <div className="reader-top">
            <span className="eyebrow">NEWSHUB / THE JOURNAL</span>
            <span>
              {selected.status === "draft"
                ? "DRAF"
                : formatDate(selected.published_at || selected.created_at)}
            </span>
          </div>
          <h2>{selected.title}</h2>
          <div className="reader-byline">
            <span className="avatar">
              {selected.author.slice(0, 1).toUpperCase()}
            </span>
            <span>
              {selected.author}
              <small>{readingMinutes(selected.content)} menit baca</small>
            </span>
            <div>
              <button
                className={`icon-button ${saved.includes(selected.id) ? "is-saved" : ""}`}
                aria-label="Simpan artikel"
                aria-pressed={saved.includes(selected.id)}
                onClick={() => toggleSave(selected.id)}
              >
                <Icon name="bookmark" />
              </button>
              <button
                className="icon-button"
                aria-label="Salin tautan artikel"
                onClick={() => shareArticle(selected)}
              >
                <Icon name="share" />
              </button>
            </div>
          </div>
          <Cover article={selected} />
          <p className="reader-excerpt">{selected.excerpt}</p>
          <div className="article-body">
            {selected.content.split(/\n\s*\n/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          <div className="reader-end">
            <span>
              TERIMA KASIH SUDAH MEMBACA{" "}
              <span>
                <Icon name="asterisk" />
              </span>
            </span>
            {canEdit ? (
              <button
                className="button button-outline"
                onClick={() => startEditor(selected)}
              >
                <Icon name="edit" size={16} />
                Edit artikel
              </button>
            ) : (
              <button className="button button-outline" onClick={closeReader}>
                Kembali ke jurnal <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
        </Dialog>
      )}
      {loginOpen && !isDemo && (
        <LoginDialog
          onClose={() => setLoginOpen(false)}
          onSignIn={signIn}
          busy={busy}
        />
      )}
      {editing !== undefined && canEdit && (
        <ArticleEditor
          article={editing}
          author={isDemo ? "Penulis NewsHub" : user?.user_metadata?.name || ""}
          onClose={() => setEditing(undefined)}
          onSave={saveArticle}
          busy={busy}
        />
      )}
      {deleting && (
        <Dialog
          label="Hapus artikel"
          className="confirm-dialog"
          closeDisabled={busy}
          onClose={() => setDeleting(null)}
        >
          <span className="empty-icon">
            <Icon name="trash" size={23} />
          </span>
          <p className="eyebrow">KONFIRMASI PENGHAPUSAN</p>
          <h2>Hapus cerita ini?</h2>
          <p>
            “{deleting.title}” akan dihapus. Tindakan ini tidak dapat
            dibatalkan.
          </p>
          {deleteError && (
            <p className="form-error" role="alert">
              {deleteError}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="button button-quiet"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              Pertahankan
            </button>
            <button
              className="button button-danger"
              disabled={busy}
              onClick={deleteArticle}
            >
              {busy ? "Menghapus…" : "Hapus artikel"}
            </button>
          </div>
        </Dialog>
      )}
      {resetOpen && (
        <Dialog
          label="Reset ruang demo"
          className="confirm-dialog"
          onClose={() => setResetOpen(false)}
        >
          <p className="eyebrow">MULAI DARI AWAL</p>
          <h2>Kembalikan artikel contoh?</h2>
          <p>
            Semua perubahan dan artikel yang kamu buat dalam ruang demo ini akan
            dihapus. Artikel asli di layanan NewsHub tetap aman.
          </p>
          {resetError && (
            <p className="form-error" role="alert">
              {resetError}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="button button-quiet"
              onClick={() => setResetOpen(false)}
            >
              Batal
            </button>
            <button
              className="button button-danger"
              onClick={() => {
                const error = updateDemo(DEMO_ARTICLES);
                if (error) setResetError(error);
                else {
                  setResetOpen(false);
                  setNotice("Ruang demo dikembalikan ke artikel contoh.");
                }
              }}
            >
              Reset demo
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
