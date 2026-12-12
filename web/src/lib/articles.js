export const LIMITS = { title: 180, author: 100, excerpt: 500, content: 30000 };
export const EMPTY_ARTICLE = {
  title: "",
  author: "",
  excerpt: "",
  content: "",
  status: "draft",
};

export function wordCount(value = "") {
  return String(value).trim().split(/\s+/u).filter(Boolean).length;
}

export function readingMinutes(value = "") {
  return Math.max(1, Math.ceil(wordCount(value) / 200));
}

export function slugify(value = "") {
  return (
    String(value)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 75) || "artikel"
  );
}

export function validateArticle(form) {
  const data = {};
  const labels = {
    title: "Judul",
    author: "Nama penulis",
    excerpt: "Ringkasan",
    content: "Isi artikel",
  };
  for (const [field, limit] of Object.entries(LIMITS)) {
    data[field] = String(form[field] ?? "").trim();
    if (!data[field]) return { error: `${labels[field]} wajib diisi.` };
    if (data[field].length > limit)
      return {
        error: `${labels[field]} maksimal ${limit.toLocaleString("id-ID")} karakter.`,
      };
  }
  if (data.title.length < 3) return { error: "Judul setidaknya 3 karakter." };
  if (!["draft", "published"].includes(form.status))
    return { error: "Status artikel tidak valid." };
  return { data: { ...data, status: form.status } };
}

export function dateValue(article) {
  return Date.parse(article.published_at || article.created_at) || 0;
}

export function filterArticles(
  articles,
  {
    query = "",
    status = "all",
    saved = [],
    sort = "newest",
    canEdit = false,
  } = {},
) {
  const terms = query
    .trim()
    .toLocaleLowerCase("id-ID")
    .split(/\s+/)
    .filter(Boolean);
  return articles
    .filter((article) => {
      if (!canEdit && article.status !== "published") return false;
      if (status === "saved" && !saved.includes(article.id)) return false;
      if (["published", "draft"].includes(status) && article.status !== status)
        return false;
      const haystack = [
        article.title,
        article.author,
        article.excerpt,
        article.content,
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID");
      return terms.every((term) => haystack.includes(term));
    })
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title, "id-ID")
        : sort === "oldest"
          ? dateValue(a) - dateValue(b)
          : dateValue(b) - dateValue(a),
    );
}

export function formatDate(value) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "Tanpa tanggal"
    : parsed.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

export function colorIndex(id = "") {
  return (
    [...String(id)].reduce(
      (sum, character) => sum + character.charCodeAt(0),
      0,
    ) % 4
  );
}

export function isArticle(value) {
  return Boolean(
    value &&
      typeof value.id === "string" &&
      ["draft", "published"].includes(value.status) &&
      ["title", "author", "excerpt", "content"].every(
        (key) =>
          typeof value[key] === "string" && value[key].length <= LIMITS[key],
      ),
  );
}

export function readStoredArticles(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { articles: fallback, warning: "" };
    const data = JSON.parse(raw);
    if (!Array.isArray(data) || !data.every(isArticle))
      throw new Error("Invalid stored articles");
    return { articles: data, warning: "" };
  } catch {
    return {
      articles: fallback,
      warning:
        "Data demo di browser tidak dapat dibaca. Artikel contoh ditampilkan kembali.",
    };
  }
}

export function createPayload(form, existing, now = new Date().toISOString()) {
  return {
    ...form,
    published_at:
      form.status === "published" ? existing?.published_at || now : null,
  };
}
