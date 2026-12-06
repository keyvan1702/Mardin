import React from 'react';
import { Wrench, Settings, Headphones, Box, ShieldCheck, Award } from 'lucide-react';

export default function ServicesPage() {
  return (
    <div className="m-container" style={{ padding: '60px 24px' }}>
      <div style={{ marginBottom: '40px' }}>
        <div className="m-section-eyebrow">خدمات</div>
        <h1 className="m-section-title" style={{ fontSize: '32px' }}>خدمات تخصصی ماردین</h1>
        <p className="m-section-sub">از مشاوره و فروش تا نصب و پشتیبانی، در کنار شما هستیم.</p>
      </div>
      <div className="m-services-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        {[
          { icon: <Wrench size={30} />, title: 'نصب و راه‌اندازی', desc: 'نصب تخصصی انواع کرکره برقی، درب ریلی و جکی توسط تیم مجرب.' },
          { icon: <Settings size={30} />, title: 'تعمیر و نگهداری', desc: 'سرویس دوره‌ای، تعمیر موتور و رفع مشکلات مکانیکی و الکترونیکی.' },
          { icon: <Headphones size={30} />, title: 'مشاوره تخصصی', desc: 'مشاوره رایگان برای انتخاب بهترین نوع کرکره و تجهیزات.' },
          { icon: <Box size={30} />, title: 'تامین قطعات', desc: 'عرضه انواع قطعات یدکی و تجهیزات جانبی با ضمانت اصالت.' },
          { icon: <ShieldCheck size={30} />, title: 'گارانتی و خدمات پس از فروش', desc: 'ارائه گارانتی معتبر و خدمات پس از فروش مطمئن.' },
          { icon: <Award size={30} />, title: 'طراحی و اجرای پروژه‌های خاص', desc: 'طراحی و اجرای پروژه‌های صنعتی و تجاری با نیازهای خاص.' },
        ].map((item, idx) => (
          <div key={idx} className="m-service-card">
            <div className="m-service-icon">{item.icon}</div>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}