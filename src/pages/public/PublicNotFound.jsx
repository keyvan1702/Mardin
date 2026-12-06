import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';

export default function PublicNotFound() {
  return (
    <section className="p-section">
      <div className="p-wrap p-404">
        <b>۴۰۴</b>
        <h1 className="p-title" style={{ margin: '24px 0 8px' }}>این صفحه پیدا نشد</h1>
        <p className="p-sub" style={{ margin: '0 auto 28px' }}>ممکن است نشانی اشتباه باشد یا صفحه جابه‌جا شده باشد.</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="p-btn p-btn-primary"><Home size={18} /> صفحه اصلی</Link>
          <Link to="/products" className="p-btn p-btn-ghost"><Search size={18} /> مشاهده محصولات</Link>
        </div>
      </div>
    </section>
  );
}
