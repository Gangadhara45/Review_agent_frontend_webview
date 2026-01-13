import { ReactNode, useState } from 'react';
import Header from './Header';
import LeftOverlayMenu from './LeftOverlayMenu';

interface AppShellProps {
  children: ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <Header onHamburgerClick={() => setIsMenuOpen(true)} />
      <LeftOverlayMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <main className="pt-16">
        {children}
      </main>
    </div>
  );
}
