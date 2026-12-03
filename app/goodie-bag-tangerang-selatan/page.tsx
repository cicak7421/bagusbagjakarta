import { LandingPage, landingMetadata } from '@/components/landing-page';

// Isi halaman: lib/landing-pages.ts
export const revalidate = 300;
const PATH = '/goodie-bag-tangerang-selatan';
export const generateMetadata = () => landingMetadata(PATH);
export default function Page() { return <LandingPage path={PATH} />; }
