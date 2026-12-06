import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { 
  Phone, MapPin, Calculator, Menu, X, Settings, Headphones, 
  Image as ImageIcon, ArrowLeft, ShieldCheck, Wrench, 
  Send, BookOpen, Briefcase, Mail
} from 'lucide-react';

// ================= BRAND ICONS =================
const Instagram = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="20" height="20" x="2" y="2" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
);
const Linkedin = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" /></svg>
);
const Youtube = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>
);

export default function PublicLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isMenuOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
  }, [isMenuOpen]);

  return (
    <div className="mardin-app" dir="rtl">
      <style>{`
        @import url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css');
        
        :root {
          --c-yellow: #FBCD0B; --c-yellow-dark: #d6ad00; --c-dark: #1c1f22;
          --c-dark-2: #25282B; --c-dark-3: #2d3135; --c-offwhite: #F2F0EB;
          --c-titanium: #858B90; --c-slate: #344653; --c-white: #ffffff;
          --c-border: #e2e0db; --radius-sm: 10px; --radius: 18px; --radius-lg: 28px;
          --shadow-sm: 0 2px 6px rgba(28, 31, 34, 0.04);
          --shadow-md: 0 8px 24px rgba(28, 31, 34, 0.08);
          --shadow-lg: 0 16px 40px rgba(28, 31, 34, 0.12);
          --shadow-xl: 0 24px 60px rgba(28, 31, 34, 0.18);
          --shadow-yellow: 0 8px 24px rgba(251, 205, 11, 0.35);
          --transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .mardin-app { font-family: 'Vazirmatn', sans-serif; background: var(--c-offwhite); color: var(--c-dark-2); line-height: 1.7; overflow-x: hidden; position: relative; min-height: 100vh; display: flex; flex-direction: column; }
        .mardin-app * { box-sizing: border-box; margin: 0; padding: 0; }
        .mardin-app a { text-decoration: none; color: inherit; }
        .mardin-app button { cursor: pointer; border: none; font-family: inherit; }
        .mardin-app ul { list-style: none; }
        .m-container { width: 100%; max-width: 1280px; margin: 0 auto; padding: 0 24px; }
        .m-main { flex: 1; }

        /* Top Bar */
        .m-top-bar { background: var(--c-dark); color: var(--c-titanium); font-size: 12px; padding: 10px 0; border-bottom: 1px solid var(--c-dark-3); }
        .m-top-bar-content { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
        .m-top-bar-links { display: flex; gap: 16px; align-items: center; }
        .m-top-bar-links span { color: var(--c-dark-3); }
        .m-top-bar-info { display: flex; gap: 20px; align-items: center; }
        .m-top-bar-info span { display: flex; align-items: center; gap: 8px; }

        /* Navbar */
        .m-navbar { background: rgba(242, 240, 235, 0.95); backdrop-filter: blur(12px); box-shadow: var(--shadow-sm); position: sticky; top: 0; z-index: 100; border-bottom: 1px solid var(--c-border); }
        .m-navbar-content { display: flex; justify-content: space-between; align-items: center; padding: 18px 0; }
        .m-logo-box { display: flex; align-items: center; gap: 10px; z-index: 102; }
        .m-logo-text { font-size: 26px; font-weight: 900; letter-spacing: -1px; display: flex; align-items: center; gap: 6px; color: var(--c-dark); }
        .m-logo-badge { width: 34px; height: 34px; background: var(--c-yellow); border-radius: 10px 0 10px 0; display: flex; align-items: center; justify-content: center; color: var(--c-dark); font-size: 16px; font-weight: 900; }
        .m-logo-sub { font-size: 10px; color: var(--c-titanium); display: block; margin-top: 2px; font-weight: 600; }
        .m-nav-links { display: flex; gap: 28px; font-size: 14px; font-weight: 600; color: var(--c-titanium); }
        .m-nav-links a { position: relative; padding: 6px 0; transition: var(--transition); }
        .m-nav-links a::after { content: ''; position: absolute; bottom: 0; right: 0; width: 0; height: 2px; background: var(--c-yellow); transition: width 0.3s ease; }
        .m-nav-links a:hover, .m-nav-links a.active { color: var(--c-dark); }
        .m-nav-links a:hover::after, .m-nav-links a.active::after { width: 100%; }
        
        .m-btn-primary { background: var(--c-yellow); color: var(--c-dark); padding: 12px 24px; border-radius: 9999px; font-weight: 800; font-size: 14px; display: flex; align-items: center; gap: 8px; transition: var(--transition); box-shadow: var(--shadow-yellow); }
        .m-btn-primary:hover { background: var(--c-yellow-dark); transform: translateY(-2px); }
        
        .m-mobile-toggle { display: none; background: none; color: var(--c-dark); z-index: 102; }
        
        /* Mobile Menu */
        .m-mobile-menu-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 100; opacity: 0; transition: opacity 0.3s ease; backdrop-filter: blur(4px); }
        .m-mobile-menu-overlay.m-open { display: block; opacity: 1; }
        .m-mobile-menu { display: flex; position: fixed; top: 0; right: -100%; width: 280px; height: 100vh; background: var(--c-white); z-index: 101; flex-direction: column; padding: 80px 20px 24px; box-shadow: -10px 0 30px rgba(0,0,0,0.1); transition: right 0.4s ease; gap: 8px; }
        .m-mobile-menu.m-open { right: 0; }
        .m-mobile-menu a { padding: 14px 16px; color: var(--c-dark); font-weight: 700; font-size: 15px; border-radius: var(--radius-sm); display: flex; justify-content: space-between; border-bottom: 1px solid var(--c-border); }
        .m-mobile-menu a:hover, .m-mobile-menu a.active { background: var(--c-offwhite); border-bottom-color: transparent; }
        .m-mobile-menu .m-btn-primary { margin-top: 24px; justify-content: center; }

        /* Footer */
        .m-footer { background: var(--c-dark); color: var(--c-offwhite); padding-top: 80px; padding-bottom: 32px; border-top: 4px solid var(--c-yellow); position: relative; overflow: hidden; }
        .m-footer-grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1fr; gap: 48px; margin-bottom: 56px; position: relative; z-index: 1; }
        .m-footer-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 24px; }
        .m-footer-logo .m-logo-text { font-size: 30px; color: var(--c-offwhite); }
        .m-footer-logo .m-logo-badge { width: 30px; height: 30px; border-radius: 10px 0 10px 0; }
        .m-footer p { font-size: 14px; color: var(--c-titanium); line-height: 1.9; }
        .m-footer h4 { font-size: 16px; font-weight: 800; margin-bottom: 24px; color: var(--c-yellow); }
        .m-footer ul { display: flex; flex-direction: column; gap: 14px; }
        .m-footer ul a { font-size: 14px; color: var(--c-titanium); transition: var(--transition); display: flex; align-items: center; gap: 6px; }
        .m-footer ul a:hover { color: var(--c-yellow); padding-right: 6px; }
        .m-footer-contact li { display: flex; align-items: flex-start; gap: 12px; font-size: 14px; color: var(--c-titanium); margin-bottom: 12px; }
        .m-footer-contact svg { color: var(--c-yellow); flex-shrink: 0; margin-top: 4px; }
        .m-socials { display: flex; gap: 12px; }
        .m-social-btn { width: 44px; height: 44px; border-radius: 12px; background: var(--c-dark-2); display: flex; align-items: center; justify-content: center; transition: var(--transition); color: var(--c-offwhite); }
        .m-social-btn:hover { background: var(--c-yellow); color: var(--c-dark); transform: translateY(-4px); }
        .m-footer-bottom { text-align: center; font-size: 13px; color: var(--c-titanium); padding-top: 32px; border-top: 1px solid var(--c-dark-3); }

        @media (max-width: 900px) {
          .m-nav-links, .m-navbar .m-btn-primary { display: none; }
          .m-mobile-toggle { display: block; }
        }
        @media (max-width: 768px) {
          .m-top-bar { display: none; }
          .m-navbar-content { padding: 12px 0; }
          .m-logo-text { font-size: 22px; }
          .m-logo-badge { width: 28px; height: 28px; font-size: 14px; }
          .m-logo-sub { display: none; }
          .m-footer { padding-top: 40px; }
          .m-footer-grid { grid-template-columns: 1fr; gap: 24px; margin-bottom: 24px; }
        }
      `}</style>

      {/* Top Bar */}
      <div className="m-top-bar">
        <div className="m-container m-top-bar-content">
          <div className="m-top-bar-info">
            <span><Phone size={14} /> 021-12345678</span>
            <span><MapPin size={14} /> تهران، خیابان صنعت، پلاک ۱۲۳</span>
          </div>
          <div className="m-top-bar-links">
            <Link to="/blog">اخبار و مقالات</Link><span>|</span>
            <Link to="/about">فرصت‌های شغلی</Link><span>|</span>
            <Link to="/contact">تماس با ما</Link>
          </div>
        </div>
      </div>

      {/* Navbar */}
      <nav className="m-navbar">
        <div className="m-container m-navbar-content">
          <Link to="/" className="m-logo-box">
            <div className="m-logo-text">MARDIN<div className="m-logo-badge">M</div></div>
            <span className="m-logo-sub">کرکره برقی و تجهیزات مرتبط</span>
          </Link>
          <div className="m-nav-links">
            <Link to="/" className={location.pathname === '/' ? 'active' : ''}>صفحه اصلی</Link>
            <Link to="/products" className={location.pathname === '/products' ? 'active' : ''}>محصولات</Link>
            <Link to="/services" className={location.pathname === '/services' ? 'active' : ''}>خدمات</Link>
            <Link to="/portfolio" className={location.pathname === '/portfolio' ? 'active' : ''}>نمونه‌کارها</Link>
            <Link to="/about" className={location.pathname === '/about' ? 'active' : ''}>درباره ما</Link>
            <Link to="/contact" className={location.pathname === '/contact' ? 'active' : ''}>تماس با ما</Link>
          </div>
          <Link to="/calculator" className="m-btn-primary">
            <Calculator size={16} /> استعلام قیمت
          </Link>
          <button className="m-mobile-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div className={`m-mobile-menu-overlay ${isMenuOpen ? 'm-open' : ''}`} onClick={() => setIsMenuOpen(false)}></div>
      <div className={`m-mobile-menu ${isMenuOpen ? 'm-open' : ''}`}>
        <Link to="/" className={location.pathname === '/' ? 'active' : ''}>صفحه اصلی</Link>
        <Link to="/products" className={location.pathname === '/products' ? 'active' : ''}>محصولات</Link>
        <Link to="/services" className={location.pathname === '/services' ? 'active' : ''}>خدمات</Link>
        <Link to="/portfolio" className={location.pathname === '/portfolio' ? 'active' : ''}>نمونه‌کارها</Link>
        <Link to="/about" className={location.pathname === '/about' ? 'active' : ''}>درباره ما</Link>
        <Link to="/contact" className={location.pathname === '/contact' ? 'active' : ''}>تماس با ما</Link>
        <Link to="/calculator" className="m-btn-primary"><Calculator size={16} /> استعلام قیمت</Link>
      </div>

      {/* Main Content Area */}
      <main className="m-main">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="m-footer">
        <div className="m-container">
          <div className="m-footer-grid">
            <div>
              <div className="m-footer-logo">
                <div className="m-logo-text">MARDIN</div>
                <div className="m-logo-badge">M</div>
              </div>
              <p>ماردین، راه‌کاری نوین در صنعت کرکره برقی. ما با ارائه بهترین خدمات و محصولات، امنیت و آرامش را به شما هدیه می‌دهیم.</p>
              <div className="m-socials" style={{marginTop: '24px'}}>
                <a href="#" className="m-social-btn"><Instagram /></a>
                <a href="#" className="m-social-btn"><Linkedin /></a>
                <a href="#" className="m-social-btn"><Send size={20} /></a>
                <a href="#" className="m-social-btn"><Youtube /></a>
              </div>
            </div>
            <div>
              <h4>دسترسی سریع</h4>
              <ul>
                <li><Link to="/products">محصولات</Link></li>
                <li><Link to="/services">خدمات</Link></li>
                <li><Link to="/portfolio">نمونه‌کارها</Link></li>
                <li><Link to="/about">درباره ما</Link></li>
                <li><Link to="/blog">اخبار و مقالات</Link></li>
              </ul>
            </div>
            <div>
              <h4>خدمات ما</h4>
              <ul>
                <li><Link to="/services">نصب و راه‌اندازی</Link></li>
                <li><Link to="/services">تعمیر و نگهداری</Link></li>
                <li><Link to="/services">تامین قطعات</Link></li>
                <li><Link to="/services">مشاوره تخصصی</Link></li>
              </ul>
            </div>
            <div>
              <h4>اطلاعات تماس</h4>
              <ul className="m-footer-contact">
                <li><MapPin size={18} /><span>تهران، خیابان صنعت، پلاک ۱۲۳</span></li>
                <li><Phone size={18} /><span>021-12345678</span></li>
                <li><Mail size={18} /><span>info@mardin-co.com</span></li>
              </ul>
            </div>
          </div>
          <div className="m-footer-bottom">
            تمامی حقوق مادی و معنوی متعلق به ماردین می‌باشد | طراحی و توسعه: گروه فناوری ماردین
          </div>
        </div>
      </footer>
    </div>
  );
}