import React, { useEffect, useMemo, useRef, useState } from "react";
import Dialog from "./Dialog";
import Icon from "./Icon";
import {
  EMPTY_ARTICLE,
  LIMITS,
  readingMinutes,
  validateArticle,
  wordCount,
} from "../lib/articles";

export default function ArticleEditor({
  article,
  author,
  onClose,
  onSave,
  busy,
}) {
  const initial = useMemo(
    () =>
      article
        ? Object.fromEntries(
            Object.keys(EMPTY_ARTICLE).map((key) => [key, article[key] || ""]),
          )
        : { ...EMPTY_ARTICLE, author },
    [article, author],
  );
  const [form, setForm] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [discard, setDiscard] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const firstField = useRef(null);

  useEffect(() => {
    firstField.current?.focus();
  }, []);
  useEffect(() => {
    const preventLoss = (event) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", preventLoss);
    return () => window.removeEventListener("beforeunload", preventLoss);
  }, [dirty]);

  const close = () => {
    if (!busy) dirty ? setDiscard(true) : onClose();
  };
  async function submit(event) {
    event.preventDefault();
    const result = validateArticle(form);
    if (result.error) {
      setError(result.error);
      setPreview(false);
      return;
    }
    setError("");
    const failure = await onSave(result.data, article);
    if (failure) setError(failure);
  }

  return (
    <>
      <Dialog
        label={article ? "Edit artikel" : "Tulis artikel baru"}
        onClose={close}
        closeDisabled={busy}
        className="editor-dialog"
      >
        <div className="dialog-heading">
          <p className="eyebrow">THE WRITING ROOM</p>
          <h2>{article ? "Sempurnakan ceritamu." : "Sebuah cerita baru."}</h2>
          <p>Mulai dengan satu ide. Beri ia ruang untuk tumbuh.</p>
        </div>
        <div className="editor-tabs" role="group" aria-label="Tampilan editor">
          <button
            className={!preview ? "active" : ""}
            aria-pressed={!preview}
            onClick={() => setPreview(false)}
          >
            <Icon name="edit" size={16} /> Tulis
          </button>
          <button
            className={preview ? "active" : ""}
            aria-pressed={preview}
            onClick={() => setPreview(true)}
          >
            <Icon name="eye" size={16} /> Pratinjau
          </button>
          <span>
            {wordCount(form.content)} kata · {readingMinutes(form.content)}{" "}
            menit baca
          </span>
        </div>
        <form onSubmit={submit} noValidate>
          <div hidden={preview} className="editor-fields">
            <label>
              Judul artikel{" "}
              <span>
                {form.title.length}/{LIMITS.title}
              </span>
              <input
                ref={firstField}
                required
                minLength={3}
                maxLength={LIMITS.title}
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                placeholder="Judul yang mengundang rasa ingin tahu"
              />
            </label>
            <div className="form-row">
              <label>
                Nama penulis
                <input
                  required
                  maxLength={LIMITS.author}
                  value={form.author}
                  onChange={(event) =>
                    setForm({ ...form, author: event.target.value })
                  }
                  autoComplete="name"
                />
              </label>
              <label>
                Status publikasi
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                >
                  <option value="draft">Draf — belum dipublikasikan</option>
                  <option value="published">
                    Terbit — dapat dibaca publik
                  </option>
                </select>
              </label>
            </div>
            <label>
              Ringkasan{" "}
              <span>
                {form.excerpt.length}/{LIMITS.excerpt}
              </span>
              <textarea
                required
                maxLength={LIMITS.excerpt}
                rows={3}
                value={form.excerpt}
                onChange={(event) =>
                  setForm({ ...form, excerpt: event.target.value })
                }
                placeholder="Satu atau dua kalimat tentang cerita ini."
              />
            </label>
            <label>
              Isi artikel{" "}
              <span>
                {form.content.length.toLocaleString("id-ID")}/
                {LIMITS.content.toLocaleString("id-ID")}
              </span>
              <textarea
                required
                maxLength={LIMITS.content}
                className="body-editor"
                rows={10}
                value={form.content}
                onChange={(event) =>
                  setForm({ ...form, content: event.target.value })
                }
                placeholder="Tuliskan gagasanmu di sini. Pisahkan paragraf dengan satu baris kosong."
              />
            </label>
          </div>
          {preview && (
            <div className="editor-preview">
              <span className="eyebrow">
                PRATINJAU · {form.status === "draft" ? "DRAF" : "TERBIT"}
              </span>
              <h2>{form.title || "Judul ceritamu"}</h2>
              <p className="reader-author">Oleh {form.author || "Penulis"}</p>
              <p className="reader-excerpt">
                {form.excerpt || "Ringkasan artikel akan muncul di sini."}
              </p>
              <div className="article-body">
                {(form.content || "Isi ceritamu akan muncul di sini.")
                  .split(/\n\s*\n/)
                  .map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
              </div>
            </div>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="editor-bottom">
            <span>
              <i className={`status-dot ${dirty ? "unsaved" : ""}`} />
              {dirty ? "Ada perubahan belum disimpan" : "Siap untuk menulis"}
            </span>
            <div>
              <button
                type="button"
                className="button button-quiet"
                disabled={busy}
                onClick={close}
              >
                Batal
              </button>
              <button
                type="submit"
                className="button button-primary"
                disabled={busy}
              >
                <Icon name="check" size={17} />
                {busy
                  ? "Menyimpan…"
                  : form.status === "published"
                    ? "Simpan & terbitkan"
                    : "Simpan draf"}
              </button>
            </div>
          </div>
        </form>
      </Dialog>
      {discard && (
        <Dialog
          label="Buang perubahan?"
          className="confirm-dialog"
          onClose={() => setDiscard(false)}
        >
          <p className="eyebrow">PERUBAHAN BELUM DISIMPAN</p>
          <h2>Tinggalkan draf ini?</h2>
          <p>Perubahan sejak terakhir disimpan akan hilang.</p>
          <div className="dialog-actions">
            <button
              className="button button-quiet"
              onClick={() => setDiscard(false)}
            >
              Lanjut menulis
            </button>
            <button className="button button-danger" onClick={onClose}>
              Buang perubahan
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
