import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  Globe,
  Phone,
  MessageCircle,
  Mail,
  MapPin,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';
import { LiveChatWidget } from './LiveChatWidget';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang, setLang, settings, isDemoMode, toasts, dismissToast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isAdminDashboard = location.pathname.startsWith('/admin/dashboard');

  useEffect(() => {
    setMobileOpen(false);
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname, location.hash]);

  const isHi = lang === 'hi';
  const siteName = isHi ? settings.siteNameHi : settings.siteNameEn;

  const handleAboutClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMobileOpen(false);
    if (location.pathname === '/') {
      document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/');
      window.setTimeout(() => {
        document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
      }, 160);
    }
  };

  const navItems: { to: string; label: string; isAbout?: boolean }[] = [
    { to: '/', label: 'Home' },
    { to: '/#about', label: isHi ? 'हमारे बारे में' : 'About', isAbout: true },
    { to: '/register', label: isHi ? 'कन्या विवाह' : 'Kanya Vivah' },
    { to: '/gallery', label: isHi ? 'फोटो गैलरी' : 'Gallery' },
    { to: '/contact', label: isHi ? 'संपर्क करें' : 'Contact' },
  ];

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${settings.siteNameEn} Bikaner Rajasthan`
  )}`;

  const ToastStack = (
    <div className="no-print fixed bottom-24 right-4 sm:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg shadow-xl border text-sm animate-gentle-fade ${
            toast.type === 'success'
              ? 'bg-[#F0F7F2] border-[#9EC8AC] text-[#174A2B]'
              : toast.type === 'error'
              ? 'bg-[#FDF2F2] border-[#E8B4B8] text-[#4B101B]'
              : 'bg-[#FFFDF7] border-[#D6B36A] text-[#380A12]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#B89346]" />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="opacity-60 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );

  // Full-viewport SaaS shell for protected Admin Dashboard (untouched)
  if (isAdminDashboard) {
    return (
      <div className="min-h-screen bg-[#F4EBDD]/40 text-[#261316]">
        {children}
        {ToastStack}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-[#261316]">
      {/* Slim dark maroon utility strip (non-sticky) */}
      <div className="no-print bg-[#360911] text-[#F4EBDD] text-[11px] sm:text-xs border-b border-[#D6B36A]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between gap-4">
          <p className="truncate text-[#D6B36A] tracking-wider">
            {isHi ? '॥ जय माँ काली · बीकानेर, राजस्थान ॥' : 'Jai Maa Kali · Bikaner, Rajasthan'}
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <Link
              to="/status"
              className="hidden sm:inline text-[#F4EBDD]/85 hover:text-[#D6B36A] transition-colors whitespace-nowrap shrink-0"
            >
              {isHi ? 'आवेदन स्थिति' : 'Check Status'}
            </Link>
            <span className="hidden sm:inline text-[#D6B36A]/40" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setLang(isHi ? 'en' : 'hi')}
              className="inline-flex items-center gap-1.5 text-[#F4EBDD] hover:text-[#D6B36A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5 text-[#D6B36A]" />
              <span>{isHi ? 'English' : 'हिंदी'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. ROYAL STICKY HEADER — Deep Royal Maroon (#4B101B), ~85px desktop height */}
      <header className="no-print sticky top-0 z-40 bg-[#4B101B] border-b border-[#D6B36A]/60 shadow-[0_6px_28px_rgba(32,5,10,0.3)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] lg:h-[85px] flex items-center justify-between gap-4 lg:gap-8">
          {/* Left: Golden temple-inspired logo + Golden Hindi website name */}
          <Link
            to="/"
            className="flex items-center gap-3 sm:gap-3.5 shrink-0 group focus-visible:outline-2 focus-visible:outline-[#D6B36A] rounded"
          >
            <BrandMark logoUrl={settings.logoUrl} size={46} variant="royal" className="lg:w-[52px] lg:h-[52px]" />
            <div className="min-w-0">
              <span className="block font-display text-base sm:text-lg lg:text-[22px] font-bold text-[#D6B36A] group-hover:text-[#E8C984] transition-colors whitespace-nowrap leading-tight tracking-tight">
                {isHi ? 'श्री काली नदी धाम बीकानेर' : 'Kali Nadi Dhaam Bikaner'}
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-[#F4EBDD]/70 font-medium whitespace-nowrap mt-0.5">
                {isHi ? 'पावन धार्मिक एवं समाज सेवा ट्रस्ट' : 'Sacred Spiritual & Social Trust'}
              </span>
            </div>
          </Link>

          {/* Right: Refined Navigation + Premium Golden Button */}
          <div className="flex items-center gap-5 xl:gap-7 shrink-0">
            <nav className="hidden lg:flex items-center gap-6 xl:gap-7 text-sm font-medium text-[#FFFDF7]/90">
              {navItems.map((item) =>
                item.isAbout ? (
                  <a
                    key={item.to}
                    href={`${import.meta.env.BASE_URL}#about`}
                    onClick={handleAboutClick}
                    className="relative py-2 whitespace-nowrap shrink-0 hover:text-[#D6B36A] transition-colors after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-[#D6B36A] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200"
                  >
                    {item.label}
                  </a>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `relative py-2 whitespace-nowrap shrink-0 transition-colors after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-[#D6B36A] after:transition-transform after:duration-200 ${
                        isActive
                          ? 'text-[#D6B36A] font-semibold after:scale-x-100'
                          : 'hover:text-[#D6B36A] after:scale-x-0 hover:after:scale-x-100'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                )
              )}
            </nav>

            <Link
              to="/register"
              className="hidden sm:inline-flex items-center justify-center px-5 lg:px-6 py-2.5 lg:py-3 text-xs sm:text-sm font-semibold text-[#4B101B] bg-[#D6B36A] hover:bg-[#E4C580] rounded-md shadow-[0_4px_16px_rgba(214,179,106,0.28)] transition-all duration-200 whitespace-nowrap shrink-0 border border-[#F0D594]/70"
            >
              {isHi ? 'पंजीकरण करें' : 'Register'}
            </Link>

            {/* Mobile Hamburger Menu: Maroon background + Gold icon */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md bg-[#3B0B14] border border-[#D6B36A]/50 text-[#D6B36A] hover:bg-[#5E1624] transition-colors cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Maroon Navigation Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#D6B36A]/35 bg-[#3B0B14] px-5 py-5 space-y-1 shadow-2xl animate-gentle-fade">
            {navItems.map((item) =>
              item.isAbout ? (
                <a
                  key={item.to}
                  href={`${import.meta.env.BASE_URL}#about`}
                  onClick={handleAboutClick}
                  className="block px-3.5 py-3 rounded-md text-sm font-medium text-[#FFFDF7] hover:bg-[#4B101B] hover:text-[#D6B36A] transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `block px-3.5 py-3 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#4B101B] text-[#D6B36A] font-semibold border border-[#D6B36A]/35'
                        : 'text-[#FFFDF7] hover:bg-[#4B101B] hover:text-[#D6B36A]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
            <NavLink
              to="/status"
              className={({ isActive }) =>
                `block px-3.5 py-3 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#4B101B] text-[#D6B36A] font-semibold'
                    : 'text-[#FFFDF7]/90 hover:bg-[#4B101B] hover:text-[#D6B36A]'
                }`
              }
            >
              {isHi ? 'आवेदन स्थिति जांचें' : 'Check Registration Status'}
            </NavLink>

            <div className="pt-4 mt-2 border-t border-[#D6B36A]/25 space-y-2.5">
              <Link
                to="/register"
                className="block w-full text-center py-3 px-4 bg-[#D6B36A] hover:bg-[#E4C580] text-[#4B101B] text-sm font-bold rounded-md transition-colors"
              >
                {isHi ? 'पंजीकरण करें' : 'Register Now'}
              </Link>
              <button
                type="button"
                onClick={() => setLang(isHi ? 'en' : 'hi')}
                className="w-full py-2.5 px-3 text-xs font-medium text-[#D6B36A] border border-[#D6B36A]/40 bg-[#4B101B] rounded-md cursor-pointer"
              >
                {isHi ? 'Switch to English' : 'हिंदी में देखें'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Transparent notice only when Firebase config is missing */}
      {isDemoMode && (
        <div className="no-print bg-[#F4EBDD] border-b border-[#D6B36A] px-4 py-2 text-center text-xs text-[#4B101B]">
          {isHi
            ? 'डेमो मोड: Firebase कॉन्फ़िगरेशन उपलब्ध नहीं है। डेमो पंजीकरण स्थायी रूप से सुरक्षित नहीं होते।'
            : 'Demo Mode: Firebase configuration is missing. Demo submissions are not permanently saved.'}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* 7. LUXURIOUS DARK MAROON FOOTER WITH GOLD TYPOGRAPHY */}
      <footer className="no-print bg-[#360911] text-[#F4EBDD] border-t border-[#D6B36A]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-9">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
            {/* Logo & Organization Identity */}
            <div className="md:col-span-5 space-y-5">
              <div className="flex items-center gap-3.5">
                <BrandMark logoUrl={settings.logoUrl} size={52} variant="royal" />
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#D6B36A]">
                    {siteName}
                  </h2>
                  <p className="text-xs text-[#F4EBDD]/75 tracking-wide mt-0.5">
                    {isHi ? 'आस्था • सेवा • समर्पण • मानवता' : settings.subtitleEn}
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#F4EBDD]/75 leading-relaxed max-w-md">
                {isHi ? settings.addressHi : settings.addressEn}
              </p>

              {/* Social Media & Direct Links */}
              <div className="flex items-center gap-3 pt-1">
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="WhatsApp"
                  className="w-9 h-9 rounded-full border border-[#D6B36A]/60 text-[#D6B36A] hover:bg-[#D6B36A] hover:text-[#360911] flex items-center justify-center transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a
                  href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                  aria-label="Phone"
                  className="w-9 h-9 rounded-full border border-[#D6B36A]/60 text-[#D6B36A] hover:bg-[#D6B36A] hover:text-[#360911] flex items-center justify-center transition-colors"
                >
                  <Phone className="w-4 h-4" />
                </a>
                <a
                  href={`mailto:${settings.email}`}
                  aria-label="Email"
                  className="w-9 h-9 rounded-full border border-[#D6B36A]/60 text-[#D6B36A] hover:bg-[#D6B36A] hover:text-[#360911] flex items-center justify-center transition-colors"
                >
                  <Mail className="w-4 h-4" />
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Google Maps"
                  className="w-9 h-9 rounded-full border border-[#D6B36A]/60 text-[#D6B36A] hover:bg-[#D6B36A] hover:text-[#360911] flex items-center justify-center transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Navigation Links */}
            <div className="md:col-span-3 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D6B36A]">
                {isHi ? 'त्वरित लिंक' : 'Navigation'}
              </h3>
              <ul className="space-y-2.5 text-sm text-[#F4EBDD]/80">
                <li>
                  <Link to="/" className="hover:text-[#D6B36A] transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <a href={`${import.meta.env.BASE_URL}#about`} onClick={handleAboutClick} className="hover:text-[#D6B36A] transition-colors">
                    {isHi ? 'हमारे बारे में' : 'About Us'}
                  </a>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#D6B36A] transition-colors">
                    {isHi ? 'कन्या विवाह' : 'Kanya Vivah'}
                  </Link>
                </li>
                <li>
                  <Link to="/status" className="hover:text-[#D6B36A] transition-colors">
                    {isHi ? 'आवेदन स्थिति' : 'Check Status'}
                  </Link>
                </li>
                <li>
                  <Link to="/gallery" className="hover:text-[#D6B36A] transition-colors">
                    {isHi ? 'फोटो गैलरी' : 'Photo Gallery'}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#D6B36A] transition-colors">
                    {isHi ? 'संपर्क करें' : 'Contact Us'}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Details */}
            <div className="md:col-span-4 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D6B36A]">
                {isHi ? 'संपर्क सूत्र' : 'Contact Details'}
              </h3>
              <div className="space-y-2.5 text-sm text-[#F4EBDD]/80">
                <p>
                  <span className="text-[#D6B36A]/90">{isHi ? 'दूरभाष: ' : 'Phone: '}</span>
                  <a
                    href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                    className="tabular-nums hover:text-[#D6B36A] transition-colors"
                  >
                    {settings.contactPhone}
                  </a>
                </p>
                <p>
                  <span className="text-[#D6B36A]/90">{isHi ? 'व्हाट्सएप: ' : 'WhatsApp: '}</span>
                  <a
                    href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="tabular-nums hover:text-[#D6B36A] transition-colors"
                  >
                    +{settings.whatsappNumber.replace(/\D/g, '')}
                  </a>
                </p>
                <p>
                  <span className="text-[#D6B36A]/90">{isHi ? 'ईमेल: ' : 'Email: '}</span>
                  <a
                    href={`mailto:${settings.email}`}
                    className="hover:text-[#D6B36A] transition-colors break-all"
                  >
                    {settings.email}
                  </a>
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setLang(isHi ? 'en' : 'hi')}
                  className="text-xs text-[#D6B36A] border-b border-[#D6B36A]/50 pb-0.5 hover:text-[#FFFDF7] hover:border-[#FFFDF7] transition-colors cursor-pointer"
                >
                  {isHi ? 'Read this website in English' : 'यह वेबसाइट हिंदी में पढ़ें'}
                </button>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <div className="mt-14 pt-6 border-t border-[#D6B36A]/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#F4EBDD]/60">
            <p>
              © {new Date().getFullYear()} {siteName}.{' '}
              {isHi ? 'सर्वाधिकार सुरक्षित।' : 'All rights reserved.'}
            </p>
            <p className="text-center sm:text-right">
              {isHi
                ? 'पंजीकरण रसीद अंतिम चयन या विवाह स्वीकृति की गारंटी नहीं है।'
                : 'Registration receipt does not guarantee marriage approval or selection.'}
            </p>
          </div>

          {/* Absolute Bottom Discreet Link: "Admin Login" */}
          <div className="mt-5 pt-4 border-t border-[#F4EBDD]/10 text-center">
            <Link
              to="/admin/login"
              className="text-[11px] tracking-[0.1em] text-[#D6B36A]/55 hover:text-[#D6B36A] transition-colors whitespace-nowrap"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </footer>

      {/* Floating Live Chat on public website pages only */}
      {!location.pathname.startsWith('/admin') && <LiveChatWidget />}

      {ToastStack}
    </div>
  );
};
