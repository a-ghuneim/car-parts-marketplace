import { m } from "motion/react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import PartGlyph from "@/components/illustrations/PartGlyph";
import { DataState, Skeleton } from "@/components/ui";
import { useCategories } from "@/context/CategoriesContext";
import { easeOut } from "@/lib/motion";
import { categoryUrl } from "@/services/catalog";

/** Panel that drops out of the navbar with every category and its subcategories. */
export default function CategoryMenu() {
  const categories = useCategories();

  return (
    <m.div
      id="category-menu"
      className="category-menu on-surface"
      initial={{ clipPath: "inset(0 0 100% 0)" }}
      animate={{ clipPath: "inset(0 0 0% 0)" }}
      exit={{
        clipPath: "inset(0 0 100% 0)",
        transition: { duration: 0.2, ease: easeOut },
      }}
      transition={{ duration: 0.42, ease: easeOut }}
    >
      <div className="container category-menu__body">
        <DataState
          state={categories}
          onRetry={categories.reload}
          skeleton={<MenuSkeleton />}
          isEmpty={(list) => list.length === 0}
          empty="There are no categories yet."
        >
          {(list) => (
            <div className="category-menu__grid">
              {list.map((category, index) => (
                <section key={category.id} className="category-menu__group" style={{ '--i': index } as CSSProperties}>
                  {/* The icon is the largest target, so it opens the category together with its name. */}
                  <Link to={categoryUrl(category.slug)} className="category-menu__link">
                    <span className="category-menu__glyph"><PartGlyph name={category.icon} /></span>
                    <h2>{category.name}</h2>
                  </Link>
                  {category.subcategories.length > 0 && (
                    <ul>
                      {category.subcategories.map((sub) => (
                        <li key={sub.id}><Link to={categoryUrl(category.slug, sub.slug)}>{sub.name}</Link></li>
                      ))}
                    </ul>
                  )}
                <section
                  key={category.id}
                  className="category-menu__group"
                  style={{ "--i": index } as CSSProperties}
                >
                  <Link
                    className="category-menu__glyph"
                    to={categoryUrl(category.slug)}
                    aria-label={`Browse ${category.name}`}
                  >
                    <PartGlyph name={category.icon} />
                  </Link>
                  <h2>
                    <Link to={categoryUrl(category.slug)}>{category.name}</Link>
                  </h2>
                  <ul>
                    {category.subcategories.map((sub) => (
                      <li key={sub.id}>
                        <Link to={categoryUrl(category.slug, sub.slug)}>
                          {sub.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </DataState>
      </div>
    </m.div>
  );
}

function MenuSkeleton() {
  return (
    <div className="category-menu__grid">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="stack">
          <Skeleton width={52} height={52} />
          <Skeleton width="70%" height={20} />
          <Skeleton width="85%" />
          <Skeleton width="60%" />
        </div>
      ))}
    </div>
  );
}
