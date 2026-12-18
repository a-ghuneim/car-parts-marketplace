import { AnimatePresence, m } from 'motion/react';
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import PartGlyph from '@/components/illustrations/PartGlyph';
import { Button, DataState } from '@/components/ui';
import { useCategories } from '@/context/CategoriesContext';
import { easeOut } from '@/lib/motion';
import { categoryUrl } from '@/services/catalog';
import type { Category } from '@/types/api';

/** Browse by category. Each category is a drawer in a tool cabinet. */
export default function PartsCabinet() {
  const categories = useCategories();

  return (
    <section className="container cabinet-section">
      <div className="cabinet-section__intro">
        <h2>Pull open a drawer</h2>
        <p className="lead">Parts are sorted by where they sit on the car. Open a drawer, then pick up the part you need.</p>
        <Button as={Link} to="/categories" variant="secondary">See all categories</Button>
      </div>

      <DataState
        state={categories}
        onRetry={categories.reload}
        skeleton={<CabinetSkeleton />}
        isEmpty={(list) => list.length === 0}
        empty="There are no categories yet."
      >
        {(list) => <Cabinet categories={list} />}
      </DataState>
    </section>
  );
}

/** One drawer is open at a time, starting with the first */
function Cabinet({ categories }: { categories: Category[] }) {
  const [openId, setOpenId] = useState(categories[0]?.id ?? null);

  return (
    <ul className="cabinet">
      {categories.map((category) => (
        <Drawer
          key={category.id}
          category={category}
          open={category.id === openId}
          onToggle={() => setOpenId((id) => (id === category.id ? null : category.id))}
        />
      ))}
    </ul>
  );
}

interface DrawerProps {
  category: Category;
  open: boolean;
  onToggle: () => void;
}

function Drawer({ category, open, onToggle }: DrawerProps) {
  const trayId = `drawer-${category.id}`;
  return (
    <li className="drawer">
      <h3 className="drawer__heading">
        <button type="button" className="drawer__front" aria-expanded={open} aria-controls={trayId} onClick={onToggle}>
          <span className="drawer__label">{category.name}</span>
          <span className="drawer__handle" aria-hidden="true" />
        </button>
      </h3>

      {/* The tray sits above the front, so opening pushes the front towards you */}
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            id={trayId}
            className="drawer__tray"
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.5, ease: easeOut }}
          >
            {category.subcategories.length > 0 ? (
              <ul className="drawer__foam">
                {category.subcategories.map((sub) => (
                  <li key={sub.id}>
                    <Link to={categoryUrl(category.slug, sub.slug)} className="foam-part">
                      <span className="foam-part__cutout">
                        <PartGlyph name={sub.icon} />
                        <PartGlyph name={sub.icon} className="foam-part__metal" />
                      </span>
                      {sub.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="drawer__empty">
                This drawer has no sections yet. <Link to={categoryUrl(category.slug)}>See everything in {category.name}</Link>
              </p>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function CabinetSkeleton() {
  return (
    <div className="cabinet">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="drawer drawer--loading" style={{ '--i': i } as CSSProperties} />
      ))}
    </div>
  );
}
