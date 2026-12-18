import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '@/components/ui';

/** Site search. Sends people to /shop?q=... and keeps the box in step with the address. */
export default function SearchForm() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const current = pathname === '/shop' ? (params.get('q') ?? '') : '';
  const [query, setQuery] = useState(current);

  useEffect(() => setQuery(current), [current]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    if (q) navigate(`/shop?q=${encodeURIComponent(q)}`);
  };

  return (
    <form className="search" role="search" onSubmit={onSubmit}>
      <input
        type="search"
        className="search__input"
        aria-label="Search parts"
        placeholder="Part name or number"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button type="submit" className="search__submit" aria-label="Search">
        <Icon name="search" size={20} />
      </button>
    </form>
  );
}
