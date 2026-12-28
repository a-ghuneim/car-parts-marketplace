import { usePageTitle } from '@/hooks/usePageTitle';

interface PlaceholderProps {
  title: string;
  note?: string;
}

/** Stand-in for pages other tasks will build. */
export default function Placeholder({ title, note = 'This page is coming soon.' }: PlaceholderProps) {
  usePageTitle(title);
  return (
    <div className="container page stack stack--lg">
      <h1>{title}</h1>
      <div className="panel form-panel"><p>{note}</p></div>
    </div>
  );
}
