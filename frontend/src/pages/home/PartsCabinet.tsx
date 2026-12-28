import { AnimatePresence, m } from 'motion/react';
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import PartGlyph from '@/components/illustrations/PartGlyph';
import { Button, DataState, Icon } from '@/components/ui';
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
        <h2>Browse by category</h2>
        <p className="lead">Find parts by where they fit on the car.</p>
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

/** Only categories with subcategories need an expandable drawer. */
function Cabinet({ categories }: { categories: Category[] }) {
  const [openId, setOpenId] = useState(categories.find((category) => category.subcategories.length > 0)?.id ?? null);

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

  if (category.subcategories.length === 0) {
    return (
      <li className="drawer">
        <h3 className="drawer__heading">
          <Link to={categoryUrl(category.slug)} className="drawer__front drawer__front--link">
            <span className="drawer__label">{category.name}</span>
            <Icon name="chevronDown" className="drawer__arrow" aria-hidden="true" />
          </Link>
        </h3>
      </li>
    );
  }

  return (
    <li className="drawer">
      <h3 className="drawer__heading">
        <button type="button" className="drawer__front" aria-expanded={open} aria-controls={trayId} onClick={onToggle}>
          <span className="drawer__label">{category.name}</span>
          <span className="drawer__handle" aria-hidden="true" />
        </button>
      </h3>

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
