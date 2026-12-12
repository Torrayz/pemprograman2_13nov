import React from "react";
import Icon from "./Icon";
import { colorIndex, formatDate, readingMinutes } from "../lib/articles";

export function Cover({ article, large = false }) {
  return (
    <div
      className={`cover cover-${colorIndex(article.id)} ${large ? "cover-large" : ""}`}
      aria-hidden="true"
    >
      <div className="cover-top">
        <span>NH / JOURNAL</span>
        <span>EST. 2025</span>
      </div>
      <div className="cover-shapes">
        <i />
        <i />
        <i />
        <i />
      </div>
      <span className="cover-word">
        {
          ["Perspective", "Curiosity", "Everyday", "Inspiration"][
            colorIndex(article.id)
          ]
        }
        <em>.</em>
      </span>
      <div className="cover-bottom">
        <span>A LITTLE SPACE FOR BIG IDEAS</span>
        <span>↗</span>
      </div>
    </div>
  );
}

export default function ArticleCard({
  article,
  saved,
  onSave,
  onRead,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
}) {
  return (
    <article className="article-card">
      <button
        className="cover-button"
        onClick={() => onRead(article)}
        aria-label={`Baca ${article.title}`}
      >
        <Cover article={article} />
      </button>
      <div className="article-meta">
        <span>
          {article.status === "draft" ? (
            <span className="draft-tag">Draf</span>
          ) : (
            formatDate(article.published_at || article.created_at)
          )}
        </span>
        <span>{readingMinutes(article.content)} menit baca</span>
      </div>
      <h3>
        <button onClick={() => onRead(article)}>{article.title}</button>
      </h3>
      <p className="article-excerpt">{article.excerpt}</p>
      <div className="article-footer">
        <span>
          <span className="avatar">
            {article.author.slice(0, 1).toUpperCase()}
          </span>
          {article.author}
        </span>
        <button
          className={`icon-button bookmark ${saved ? "is-saved" : ""}`}
          aria-label={
            saved
              ? `Hapus ${article.title} dari bacaan tersimpan`
              : `Simpan ${article.title}`
          }
          aria-pressed={saved}
          onClick={() => onSave(article.id)}
        >
          <Icon name="bookmark" size={18} />
        </button>
      </div>
      {canEdit && (
        <div className="admin-actions">
          <button onClick={() => onEdit(article)}>
            <Icon name="edit" size={15} /> Edit artikel
          </button>
          {canDelete && (
            <button
              onClick={() => onDelete(article)}
              aria-label={`Hapus ${article.title}`}
            >
              <Icon name="trash" size={15} /> Hapus
            </button>
          )}
        </div>
      )}
    </article>
  );
}
