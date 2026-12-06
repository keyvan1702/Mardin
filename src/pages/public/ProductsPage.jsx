import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function ProductsPage() {
  return (
    <div className="m-container" style={{ padding: '60px 24px' }}>
      <div style={{ marginBottom: '40px' }}>
        <div className="m-section-eyebrow">محصولات</div>
        <h1 className="m-section-title" style={{ fontSize: '32px' }}>تمام محصولات ماردین</h1>
        <p className="m-section-sub">لیست کامل محصولات با امکان مشاهده جزئیات و مشخصات فنی.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
        {[1,2,3,4,5,6].map((item) => (
          <div key={item} className="m-product-card">
            <div className="m-product-img-wrap" style={{ height: '200px' }}>
              <img src={`https://images.unsplash.com/photo-1590496793907-4d663b3d4c88?w=600&auto=format&fit=crop&q=70&sig=${item}`} alt="Product" />
            </div>
            <div className="m-product-title">محصول نمونه {item}<span>توضیحات کوتاه</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}