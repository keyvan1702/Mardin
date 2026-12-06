import React from 'react';
import { MapPin, Phone, Mail } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="m-container" style={{ padding: '60px 24px' }}>
      <div style={{ marginBottom: '40px' }}>
        <div className="m-section-eyebrow">ارتباط با ما</div>
        <h1 className="m-section-title" style={{ fontSize: '32px' }}>راه‌های تماس با ماردین</h1>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '32px' }}>
        <div style={{ background: 'white', padding: '48px', borderRadius: '28px', border: '1px solid var(--c-border)' }}>
          <div style={{ display: 'flex', gap: '20px', marginBottom: '32px' }}>
            <div style={{ width: '52px', height: '52px', background: 'var(--c-offwhite)', color: 'var(--c-slate)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MapPin size={22} /></div>
            <div><h4 style={{ fontSize: '16px', fontWeight: '800' }}>آدرس دفاتر</h4><p style={{ fontSize: '14px', color: 'var(--c-titanium)' }}>تهران، خیابان صنعت، پلاک ۱۲۳</p></div>
          </div>
          <div style={{ display: 'flex', gap: '20px', marginBottom: '32px' }}>
            <div style={{ width: '52px', height: '52px', background: 'var(--c-offwhite)', color: 'var(--c-slate)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Phone size={22} /></div>
            <div><h4 style={{ fontSize: '16px', fontWeight: '800' }}>شماره تماس</h4><p style={{ fontSize: '14px', color: 'var(--c-titanium)' }}>۰۲۱-۱۲۳۴۵۶۷۸</p></div>
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <div style={{ width: '52px', height: '52px', background: 'var(--c-offwhite)', color: 'var(--c-slate)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Mail size={22} /></div>
            <div><h4 style={{ fontSize: '16px', fontWeight: '800' }}>ایمیل</h4><p style={{ fontSize: '14px', color: 'var(--c-titanium)' }}>info@mardin-co.com</p></div>
          </div>
        </div>
        <div style={{ background: 'var(--c-offwhite)', borderRadius: '28px', border: '1px solid var(--c-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--c-titanium)' }}>
          [نقشه گوگل مپ در اینجا قرار می‌گیرد]
        </div>
      </div>
    </div>
  );
}