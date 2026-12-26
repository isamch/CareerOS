import { Providers } from './Providers';
import { LandingPage } from '@/components/landing/LandingPage';
import { RootRedirect } from '@/components/landing/RootRedirect';

export default function RootPage() {
  return (
    <Providers blockUntilReady={false}>
      <RootRedirect />
      <LandingPage />
    </Providers>
  );
}
