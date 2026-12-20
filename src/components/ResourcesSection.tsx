import { useEffect, useState } from 'react';
import { ArrowRight, Clock, X } from 'lucide-react';
import { RESOURCE_ARTICLES, type ResourceArticle } from '../data/practice';

const CATEGORIES = ['Tout', 'Recettes de saison', 'Digestion', 'Équilibre'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

export function ResourcesSection() {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('Tout');
  const [readingArticle, setReadingArticle] = useState<ResourceArticle | null>(null);

  useEffect(() => {
    if (!readingArticle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReadingArticle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [readingArticle]);

  const visibleArticles =
    activeCategory === 'Tout'
      ? RESOURCE_ARTICLES
      : RESOURCE_ARTICLES.filter((a) => a.category === activeCategory);

  return (
    <section id="ressources" className="section section-sand">
      <div className="container">
        <div className="section-header reveal">
          <span className="eyebrow">Ressources &amp; recettes de saison</span>
          <h2>Des conseils concrets et faciles à appliquer dans votre cuisine</h2>
          <p>
            Des recettes équilibrées sans complication et des repères validés par la science nutritionnelle
            pour vous inspirer au quotidien.
          </p>
        </div>

        <div className="filter-bar" role="group" aria-label="Filtrer les ressources par thématique">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className="filter-pill"
              aria-pressed={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="resources-grid">
          {visibleArticles.map((article) => (
            <article key={article.id} className="resource-card reveal">
              <div className="resource-img-wrap">
                <img
                  src={article.image}
                  alt={article.imageAlt}
                  loading="lazy"
                  decoding="async"
                  width={600}
                  height={450}
                />
              </div>
              <div className="resource-body">
                <div className="resource-meta">
                  <span>{article.seasonTag}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--ink-muted)' }}>
                    <Clock size={13} aria-hidden="true" />
                    {article.readTime}
                  </span>
                </div>
                <h3>{article.title}</h3>
                <p>{article.excerpt}</p>
                <button
                  type="button"
                  className="resource-read-btn"
                  onClick={() => setReadingArticle(article)}
                >
                  Lire la fiche complète
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {readingArticle && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resource-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReadingArticle(null);
          }}
        >
          <div className="modal-dialog">
            <div className="modal-header">
              <div>
                <span className="eyebrow" style={{ marginBottom: 4 }}>
                  {readingArticle.category} · {readingArticle.readTime}
                </span>
                <h2 id="resource-modal-title" style={{ fontSize: '1.6rem' }}>
                  {readingArticle.title}
                </h2>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Fermer l’article"
                onClick={() => setReadingArticle(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <img
              src={readingArticle.image}
              alt={readingArticle.imageAlt}
              style={{ width: '100%', borderRadius: '14px', marginBottom: 20, aspectRatio: '16 / 9', objectFit: 'cover' }}
            />

            {readingArticle.ingredients && (
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: '1.15rem', marginBottom: 10 }}>Ingrédients</h3>
                <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--ink-secondary)', display: 'grid', gap: 6 }}>
                  {readingArticle.ingredients.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {readingArticle.sections.map((sec) => (
              <div key={sec.heading} style={{ marginBottom: 18 }}>
                <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }}>{sec.heading}</h3>
                <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.95rem' }}>{sec.body}</p>
              </div>
            ))}

            <div className="modal-tip-box">
              <strong style={{ display: 'block', color: 'var(--sage-deep)', marginBottom: 4 }}>
                Le repère de votre diététicienne
              </strong>
              {readingArticle.dietitianTip}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
