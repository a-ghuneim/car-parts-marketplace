import { usePageTitle } from '@/hooks/usePageTitle';

interface PlaceholderProps {
  title: string;
  note?: string;
}

/** Stand-in for pages other tasks will build. */
export default function Placeholder({ title, note = 'This page will be built in a later task.' }: PlaceholderProps) {
  usePageTitle(title);
  return (
    <div className="container page stack">
      <h1>{title}</h1>
      <p className="lead">{note}</p>
    </div>
  );
}
