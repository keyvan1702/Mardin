import React from 'react';
import { Briefcase, BookOpen, ArrowLeft } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="m-container" style={{ padding: '60px 24px' }}>
      <div style={{ marginBottom: '40px' }}>
        <div className="m-section-eyebrow">درباره ما</div>
        <h1 className="m-section-title" style={{ fontSize: '32px' }}>ما که هستیم و چه می‌کنیم؟</h1>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
        <div style={{ background: 'white', padding: '48px', borderRadius: '28px', border: '1px solid var(--c-border)' }}>
          <p style={{ fontSize: '15px', color: 'var(--c-titanium)', lineHeight: '2', marginBottom: '16px' }}>ماردین به عنوان یک شرکت پیشرو در حوزه کرکره برقی، با سال‌ها تجربه و تیم متخصص، آماده ارائه خدمات درجه یک به مشتریان گرامی است.</p>
          <p style={{ fontSize: '15px', color: 'var(--c-titanium)', lineHeight: '2' }}>حوزه فعالیت ما شامل تولید، واردات، فروش، نصب و پشتیبانی انواع کرکره برقی، درب ریلی، جکی و سایبان برقی است.</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ background: 'white', padding: '32px', borderRadius: '18px', border: '1px solid var(--c-border)', display: 'flex', gap: '24px' }}>
            <div style={{ width: '56px', height: '56px', background: 'var(--c-offwhite)', color: 'var(--c-slate)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Briefcase size={26} /></div>
            <div><h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '8px' }}>فرصت‌های شغلی</h3><p style={{ fontSize: '14px', color: 'var(--c-titanium)' }}>ما همواره به دنبال جذب نیروهای متخصص هستیم.</p></div>
          </div>
          <div style={{ background: 'white', padding: '32px', borderRadius: '18px', border: '1px solid var(--c-border)', display: 'flex', gap: '24px' }}>
            <div style={{ width: '56px', height: '56px', background: 'var(--c-offwhite)', color: 'var(--c-slate)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BookOpen size={26} /></div>
            <div><h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '8px' }}>دوره‌های آموزشی</h3><p style={{ fontSize: '14px', color: 'var(--c-titanium)' }}>ماردین دوره‌های آموزشی تخصصی برای نصابان برگزار می‌کند.</p></div>
          </div>
        </div>
      </div>
    </div>
  );
}