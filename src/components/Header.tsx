import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppView = 'home' | 'card' | 'rewards' | 'history' | 'barista' | 'admin';

interface HeaderProps {
  shopName: string;
  isSignedIn: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  authBusy: boolean;
}

export function Header({
  shopName,
  isSignedIn,
  isStaff,
  isAdmin,
  activeView,
  onNavigate,
  onSignIn,
  onSignOut,
  authBusy,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; view: AppView; anchor?: string }[] = isSignedIn
    ? [
        { label: 'Ma carte', view: 'card' },
        { label: 'Récompenses', view: 'rewards' },
        { label: 'Historique', view: 'history' },
        ...(isStaff ? [{ label: 'Comptoir', view: 'barista' as AppView }] : []),
        ...(isAdmin ? [{ label: 'Admin', view: 'admin' as AppView }] : []),
      ]
    : [
        { label: 'Programme', view: 'home', anchor: '#programme' },
        { label: 'Récompenses', view: 'home', anchor: '#recompenses' },
        { label: 'Fonctionnement', view: 'home', anchor: '#fonctionnement' },
        { label: 'Niveaux', view: 'home', anchor: '#niveaux' },
      ];

  const handleItemClick = (item: { view: AppView; anchor?: string }) => {
    setMobileOpen(false);
    onNavigate(item.view);
    if (item.anchor) {
      window.requestAnimationFrame(() => {
        const el = document.querySelector(item.anchor!);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F8F6]/95 backdrop-blur-sm border-b border-[#E5E5E0]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigate(isSignedIn ? 'card' : 'home');
          }}
          className="font-display text-xl font-semibold tracking-tight text-[#161616] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B] rounded-sm"
        >
          {shopName}
        </button>

        {/* Zone 2: Concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5C57]">
          {navItems.map((item) => {
            const isActive = isSignedIn && activeView === item.view;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleItemClick(item)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B] rounded-sm ${
                  isActive
                    ? 'text-[#161616]'
                    : 'hover:text-[#161616]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#1E4D3B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={authBusy}
            onClick={isSignedIn ? onSignOut : onSignIn}
            className={`px-4 py-2 text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B] disabled:opacity-60 ${
              isSignedIn
                ? 'border border-[#D4D4CE] text-[#161616] bg-white hover:bg-[#F0F0EC]'
                : 'bg-[#1E4D3B] text-white hover:bg-[#163A2C]'
            }`}
          >
            {authBusy ? 'Connexion…' : isSignedIn ? 'Déconnexion' : 'Se connecter'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#161616] hover:bg-[#ECECE7] rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E4D3B]"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E5E0] bg-white px-6 py-4 flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = isSignedIn && activeView === item.view;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleItemClick(item)}
                className={`w-full text-left py-2.5 text-sm font-medium border-b border-[#F0F0EC] last:border-b-0 cursor-pointer ${
                  isActive ? 'text-[#1E4D3B] font-semibold' : 'text-[#161616]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
