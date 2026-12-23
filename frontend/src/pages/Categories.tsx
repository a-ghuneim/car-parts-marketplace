import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import PartGlyph from '@/components/illustrations/PartGlyph';
import { DataState, Skeleton } from '@/components/ui';
import { useCategories } from '@/context/CategoriesContext';
import { usePageTitle } from '@/hooks/usePageTitle';
import { categoryUrl } from '@/services/catalog';
import './categories.css';

/** Every active category, each linking to the shop filtered to it. */
export default function Categories() {
  usePageTitle('Categories');
  const categories = useCategories();

  return (
    <section className="container page stack stack--lg">
      <h1>Categories</h1>
      <DataState
        state={categories}
        onRetry={categories.reload}
        skeleton={<CategoriesSkeleton />}
        isEmpty={(list) => list.length === 0}
        empty="There are no categories yet."
      >
        {(list) => (
          <ul className="categories">
            {list.map((category, index) => (
              <li key={category.id} style={{ '--i': index } as CSSProperties}>
                <Link to={categoryUrl(category.slug)} className="categories__card">
                  <span className="categories__glyph"><PartGlyph name={category.icon} /></span>
                  <span className="categories__name">{category.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </section>
  );
}

function CategoriesSkeleton() {
  return (
    <div className="categories">
      {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} height="var(--category-card-height)" />)}
    </div>
  );
}
