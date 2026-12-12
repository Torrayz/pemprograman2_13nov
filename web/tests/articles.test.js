import test from "node:test";
import assert from "node:assert/strict";
import {
  createPayload,
  filterArticles,
  isArticle,
  readingMinutes,
  readStoredArticles,
  slugify,
  validateArticle,
  wordCount,
} from "../src/lib/articles.js";
import { DEMO_ARTICLES } from "../src/data/demo.js";

test("readers never receive drafts through any filter, including saved", () => {
  const saved = DEMO_ARTICLES.map((article) => article.id);
  for (const status of ["all", "published", "draft", "saved"]) {
    assert.ok(
      filterArticles(DEMO_ARTICLES, { status, saved }).every(
        (article) => article.status === "published",
      ),
    );
  }
  assert.equal(
    filterArticles(DEMO_ARTICLES, { status: "draft", canEdit: true }).length,
    1,
  );
});

test("multiword search matches title, author, excerpt and content without case sensitivity", () => {
  assert.equal(
    filterArticles(DEMO_ARTICLES, { query: " RUANG   digital " })[0].id,
    "demo-design",
  );
  assert.equal(
    filterArticles(DEMO_ARTICLES, { query: "notifikasi keputusan" }).length,
    1,
  );
  assert.equal(
    filterArticles(DEMO_ARTICLES, { query: "tidak-ada-hasil" }).length,
    0,
  );
});

test("saved filtering and each sort are deterministic and do not mutate data", () => {
  const originalOrder = DEMO_ARTICLES.map((article) => article.id);
  assert.equal(
    filterArticles(DEMO_ARTICLES, { status: "saved", saved: ["demo-code"] })[0]
      .id,
    "demo-code",
  );
  assert.equal(filterArticles(DEMO_ARTICLES)[0].id, "demo-design");
  assert.equal(
    filterArticles(DEMO_ARTICLES, { sort: "oldest" })[0].id,
    "demo-story",
  );
  assert.equal(
    filterArticles(DEMO_ARTICLES, { sort: "title" })[0].id,
    "demo-notes",
  );
  assert.deepEqual(
    DEMO_ARTICLES.map((article) => article.id),
    originalOrder,
  );
});

test("validation trims all fields and rejects empty, oversized, or unexpected status", () => {
  const form = {
    title: "  A title  ",
    author: "  Writer ",
    excerpt: "Summary ",
    content: "Article content ",
    status: "draft",
  };
  assert.deepEqual(validateArticle(form).data, {
    title: "A title",
    author: "Writer",
    excerpt: "Summary",
    content: "Article content",
    status: "draft",
  });
  assert.ok(validateArticle({ ...form, title: "  " }).error);
  assert.ok(validateArticle({ ...form, content: "x".repeat(30001) }).error);
  assert.ok(validateArticle({ ...form, status: "hidden" }).error);
  assert.ok(validateArticle({ ...form, title: "a" }).error);
});

test("publication date is assigned once, preserved on editing, cleared for draft", () => {
  const now = "2026-12-12T10:00:00.000Z";
  assert.equal(
    createPayload({ status: "published" }, null, now).published_at,
    now,
  );
  assert.equal(
    createPayload({ status: "published" }, { published_at: "2026-01-01" }, now)
      .published_at,
    "2026-01-01",
  );
  assert.equal(
    createPayload({ status: "draft" }, { published_at: now }, now).published_at,
    null,
  );
});

test("local demo preserves intentional empty data and recovers corrupt or blocked storage", () => {
  assert.deepEqual(
    readStoredArticles({ getItem: () => "[]" }, "demo", DEMO_ARTICLES).articles,
    [],
  );
  assert.deepEqual(
    readStoredArticles({ getItem: () => null }, "demo", DEMO_ARTICLES).articles,
    DEMO_ARTICLES,
  );
  for (const raw of ["invalid json", "{}", '[{"id":"wrong"}]']) {
    const result = readStoredArticles(
      { getItem: () => raw },
      "demo",
      DEMO_ARTICLES,
    );
    assert.ok(result.warning);
    assert.deepEqual(result.articles, DEMO_ARTICLES);
  }
  assert.ok(
    readStoredArticles(
      {
        getItem() {
          throw new Error("denied");
        },
      },
      "demo",
      DEMO_ARTICLES,
    ).warning,
  );
});

test("sample articles are valid; Unicode slugs and read time have safe fallbacks", () => {
  assert.ok(DEMO_ARTICLES.every(isArticle));
  assert.equal(slugify(" Café & Ruang! "), "cafe-ruang");
  assert.equal(slugify("✨"), "artikel");
  assert.equal(wordCount(" satu\n dua   tiga "), 3);
  assert.equal(readingMinutes(""), 1);
  assert.equal(readingMinutes("word ".repeat(201)), 2);
});
