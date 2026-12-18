import { usePageTitle } from '@/hooks/usePageTitle';
import Hero from './Hero';
import PartsCabinet from './PartsCabinet';
import SellSection from './SellSection';
import './home.css';

export default function Home() {
  usePageTitle('Car parts marketplace');
  return (
    <>
      <Hero />
      <PartsCabinet />
      <SellSection />
    </>
  );
}
