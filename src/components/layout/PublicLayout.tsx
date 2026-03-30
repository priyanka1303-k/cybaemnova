import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import LeadChatbot from '@/components/chatbot/LeadChatbot';
import { motion, AnimatePresence } from 'framer-motion';
import LanguageSelector from '@/components/i18n/LanguageSelector';
import { useTranslation } from 'react-i18next';

const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const NAV_LINKS = [
    { labelKey: 'nav.home', path: '/' },
    { labelKey: 'nav.product', path: '/product' },
    { labelKey: 'nav.features', path: '/features' },
    { labelKey: 'nav.pricing', path: '/pricing' },
    { labelKey: 'nav.about', path: '/about' },
    { labelKey: 'nav.contact', path: '/contact' },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Glassmorphism Navbar */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled ? 'py-2' : 'py-3'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto mx-4 sm:mx-6 lg:mx-auto rounded-2xl transition-all duration-500 ${
            scrolled
              ? 'shadow-lg shadow-black/5'
              : ''
          }`}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '14px',
            margin: '0 16px',
          }}
        >
          <div className="flex h-14 items-center justify-between px-5">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <Logo variant="icon" iconSize="w-8 h-8" />
              <span className="font-bold text-lg tracking-tight text-foreground group-hover:text-primary transition-colors">
                Cybaem Nova
              </span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="relative px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300"
                    style={
                      isActive
                        ? {
                            background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                            color: 'white',
                            boxShadow: '0 4px 15px rgba(124, 58, 237, 0.4)',
                          }
                        : {}
                    }
                  >
                    <span
                      className={
                        isActive
                          ? ''
                          : 'text-muted-foreground hover:text-foreground transition-colors'
                      }
                    >
                      {t(link.labelKey)}
                    </span>
                    {!isActive && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-primary rounded-full transition-all duration-300 group-hover:w-4" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right actions */}
            <div className="hidden md:flex items-center gap-2.5">
              <LanguageSelector compact />
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-white/10 rounded-xl transition-all duration-300"
              >
                <Link to="/auth">{t('auth.login')}</Link>
              </Button>
              <Button
                size="sm"
                asChild
                className="rounded-xl bg-white text-slate-900 hover:bg-white/90 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 font-semibold text-sm px-5"
              >
                <Link to="/register">{t('auth.startFreeTrial')}</Link>
              </Button>
            </div>

            {/* Mobile toggle */}
            <button
              className="md:hidden p-2 rounded-xl hover:bg-white/10 transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? (
                <X className="h-5 w-5 text-foreground" />
              ) : (
                <Menu className="h-5 w-5 text-foreground" />
              )}
            </button>
          </div>

          {/* Mobile menu */}
          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden md:hidden"
              >
                <div className="px-4 pb-4 pt-2 space-y-1 border-t border-white/10">
                  {NAV_LINKS.map((link) => {
                    const isActive = location.pathname === link.path;
                    return (
                      <Link
                        key={link.path}
                        to={link.path}
                        onClick={() => setMobileOpen(false)}
                        className="block px-4 py-2.5 text-sm font-medium rounded-xl transition-all duration-300"
                        style={
                          isActive
                            ? {
                                background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                                color: 'white',
                                boxShadow: '0 4px 15px rgba(124, 58, 237, 0.4)',
                              }
                            : {}
                        }
                      >
                        <span className={isActive ? '' : 'text-muted-foreground'}>
                          {t(link.labelKey)}
                        </span>
                      </Link>
                    );
                  })}
                  <div className="flex gap-2 pt-3 border-t border-white/10">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 rounded-xl border-white/20 hover:bg-white/10"
                      asChild
                    >
                      <Link to="/auth" onClick={() => setMobileOpen(false)}>
                        {t('auth.login')}
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 rounded-xl bg-white text-slate-900 hover:bg-white/90 font-semibold shadow-md"
                      asChild
                    >
                      <Link to="/register" onClick={() => setMobileOpen(false)}>
                        {t('auth.freeTrial')}
                      </Link>
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Spacer for fixed navbar */}
      <div className="h-20" />

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <Logo variant="icon" iconSize="w-8 h-8" />
                <span className="font-bold">Cybaem Nova</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t('footer.tagline')}
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">{t('footer.product')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/product" className="hover:text-foreground transition-colors">{t('nav.overview')}</Link></li>
                <li><Link to="/features" className="hover:text-foreground transition-colors">{t('nav.features')}</Link></li>
                <li><Link to="/pricing" className="hover:text-foreground transition-colors">{t('nav.pricing')}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">{t('footer.company')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/about" className="hover:text-foreground transition-colors">{t('footer.aboutUs')}</Link></li>
                <li><Link to="/contact" className="hover:text-foreground transition-colors">{t('nav.contact')}</Link></li>
                <li><Link to="/contact" className="hover:text-foreground transition-colors">{t('nav.bookDemo')}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">{t('footer.legal')}</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/privacy-policy" className="hover:text-foreground transition-colors">{t('footer.privacyPolicy')}</Link></li>
                <li><Link to="/terms-of-service" className="hover:text-foreground transition-colors">{t('footer.termsOfService')}</Link></li>
                <li><Link to="/cookie-policy" className="hover:text-foreground transition-colors">{t('footer.cookiePolicy')}</Link></li>
                <li><Link to="/refund-policy" className="hover:text-foreground transition-colors">{t('footer.refundPolicy')}</Link></li>
              </ul>
              <p className="text-sm text-muted-foreground mt-4">
                contact@cybaemtech.com
              </p>
            </div>
          </div>

          <div className="border-t mt-8 pt-6 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} Cybaem Nova. {t('footer.allRightsReserved')}
          </div>
        </div>
      </footer>
      <LeadChatbot />
    </div>
  );
};

export default PublicLayout;