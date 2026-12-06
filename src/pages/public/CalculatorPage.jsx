import React, { useState } from 'react';
import { ShieldCheck, Wrench, CheckCircle2 } from 'lucide-react';

export default function CalculatorPage() {
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [railLength, setRailLength] = useState('');
  const [bladeLength, setBladeLength] = useState('');
  const [bladeMaterial, setBladeMaterial] = useState('aluminum');
  const [railMaterial, setRailMaterial] = useState('galvanized');
  const [motorType, setMotorType] = useState('side');
  const [includeRemote, setIncludeRemote] = useState(true);
  const [includeSensor, setIncludeSensor] = useState(false);
  const [price, setPrice] = useState(null);

  const handleWidthChange = (val) => {
    setWidth(val);
    if (val) {
      setRailLength((parseFloat(val) + 0.4).toFixed(1));
      setBladeLength((parseFloat(val) + 0.2).toFixed(1));
    }
  };

  const calculatePrice = (e) => {
    e.preventDefault();
    if (!width || !height) { alert('لطفا عرض و ارتفاع را وارد کنید'); return; }
    const area = parseFloat(width) * parseFloat(height);
    let bladePricePerMeter = 1500000;
    if (bladeMaterial === 'steel') bladePricePerMeter = 1800000;
    if (bladeMaterial === 'polycarbonate') bladePricePerMeter = 2500000;
    let totalBladePrice = area * bladePricePerMeter;
    let railPricePerMeter = 400000;
    if (railMaterial === 'stainless') railPricePerMeter = 800000;
    const totalRailPrice = parseFloat(railLength || width) * railPricePerMeter;
    let motorPrice = 0;
    if (motorType === 'side') motorPrice = 4500000;
    if (motorType === 'central') motorPrice = 6500000;
    if (motorType === 'tubular') motorPrice = 8000000;
    let accessoriesPrice = 0;
    if (includeRemote) accessoriesPrice += 350000;
    if (includeSensor) accessoriesPrice += 800000;
    const total = totalBladePrice + totalRailPrice + motorPrice + accessoriesPrice;
    setPrice(total.toLocaleString('fa-IR'));
  };

  return (
    <div className="m-container" style={{ padding: '60px 24px' }}>
      <div style={{ marginBottom: '40px' }}>
        <div className="m-section-eyebrow">استعلام قیمت</div>
        <h1 className="m-section-title" style={{ fontSize: '32px' }}>محاسبه‌گر آنلاین قیمت</h1>
        <p className="m-section-sub">مشخصات کرکره برقی خود را وارد کنید تا قیمت تقریبی را مشاهده کنید.</p>
      </div>

      <div className="m-calc-box" style={{ display: 'grid', gridTemplateColumns: '35% 65%', borderRadius: '28px', overflow: 'hidden', background: 'white', border: '1px solid var(--c-border)' }}>
        <div className="m-calc-info" style={{ background: 'linear-gradient(135deg, var(--c-dark) 0%, var(--c-slate) 100%)', color: 'white', padding: '48px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h2 style={{ color: 'var(--c-yellow)', fontSize: '28px', marginBottom: '16px' }}>استعلام قیمت آنلاین</h2>
          <p style={{ color: 'var(--c-titanium)', fontSize: '14px', lineHeight: '1.9', marginBottom: '28px' }}>امکان استعلام قیمت به‌صورت آنلاین فقط برای کرکره برقی و قطعات (فروش تک‌قطعه انجام نمی‌شود).</p>
          <div style={{ background: 'rgba(251,205,11,0.1)', border: '1px solid rgba(251,205,11,0.3)', padding: '16px', borderRadius: '10px', fontSize: '13px', color: 'var(--c-yellow)', marginBottom: '28px' }}>
            <strong>توجه:</strong> لطفاً برای دریافت قیمت دقیق، مشخصات کامل را وارد کنید.
          </div>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px' }}><ShieldCheck size={20} color="var(--c-yellow)" /> تضمین کیفیت و اصالت کالا</li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px' }}><Wrench size={20} color="var(--c-yellow)" /> محاسبه دقیق هزینه نصب</li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px' }}><CheckCircle2 size={20} color="var(--c-yellow)" /> قیمت‌گذاری بر اساس متریال</li>
          </ul>
        </div>

        <div className="m-calc-form-wrap" style={{ padding: '48px 40px' }}>
          <form onSubmit={calculatePrice}>
            <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--c-slate)', marginBottom: '20px', borderBottom: '2px solid var(--c-offwhite)', paddingBottom: '12px' }}><span style={{ background: 'var(--c-yellow)', color: 'var(--c-dark)', borderRadius: '50%', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', marginLeft: '8px' }}>۱</span> مشخصات ابعادی</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div><label style={{ fontSize: '13px', fontWeight: '700' }}>عرض دهانه (متر)</label><input type="number" step="0.1" value={width} onChange={(e) => handleWidthChange(e.target.value)} style={{ width: '100%', padding: '14px', border: '1px solid var(--c-border)', borderRadius: '10px' }} required /></div>
              <div><label style={{ fontSize: '13px', fontWeight: '700' }}>ارتفاع دهانه (متر)</label><input type="number" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} style={{ width: '100%', padding: '14px', border: '1px solid var(--c-border)', borderRadius: '10px' }} required /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div><label style={{ fontSize: '13px', fontWeight: '700' }}>طول ریل (متر)</label><input type="number" step="0.1" value={railLength} onChange={(e) => setRailLength(e.target.value)} style={{ width: '100%', padding: '14px', border: '1px solid var(--c-border)', borderRadius: '10px' }} /></div>
              <div><label style={{ fontSize: '13px', fontWeight: '700' }}>طول تیغه (متر)</label><input type="number" step="0.1" value={bladeLength} onChange={(e) => setBladeLength(e.target.value)} style={{ width: '100%', padding: '14px', border: '1px solid var(--c-border)', borderRadius: '10px' }} /></div>
            </div>
            
            <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--c-slate)', marginBottom: '20px', borderBottom: '2px solid var(--c-offwhite)', paddingBottom: '12px' }}><span style={{ background: 'var(--c-yellow)', color: 'var(--c-dark)', borderRadius: '50%', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', marginLeft: '8px' }}>۲</span> جنس و متریال</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div><label style={{ fontSize: '13px', fontWeight: '700' }}>جنس تیغه</label><select value={bladeMaterial} onChange={(e) => setBladeMaterial(e.target.value)} style={{ width: '100%', padding: '14px', border: '1px solid var(--c-border)', borderRadius: '10px' }}><option value="aluminum">آلومینیوم</option><option value="steel">فولاد</option><option value="polycarbonate">پلی‌کربنات</option></select></div>
              <div><label style={{ fontSize: '13px', fontWeight: '700' }}>جنس ریل</label><select value={railMaterial} onChange={(e) => setRailMaterial(e.target.value)} style={{ width: '100%', padding: '14px', border: '1px solid var(--c-border)', borderRadius: '10px' }}><option value="galvanized">گالوانیزه</option><option value="stainless">استیل</option></select></div>
            </div>

            <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--c-slate)', marginBottom: '20px', borderBottom: '2px solid var(--c-offwhite)', paddingBottom: '12px' }}><span style={{ background: 'var(--c-yellow)', color: 'var(--c-dark)', borderRadius: '50%', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', marginLeft: '8px' }}>۳</span> موتور و تجهیزات</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div><label style={{ fontSize: '13px', fontWeight: '700' }}>نوع موتور</label><select value={motorType} onChange={(e) => setMotorType(e.target.value)} style={{ width: '100%', padding: '14px', border: '1px solid var(--c-border)', borderRadius: '10px' }}><option value="side">ساید</option><option value="central">سنترال</option><option value="tubular">توبولار</option></select></div>
            </div>
            <div style={{ display: 'flex', gap: '20px', marginBottom: '28px' }}>
              <label><input type="checkbox" checked={includeRemote} onChange={(e) => setIncludeRemote(e.target.checked)} /> ریموت</label>
              <label><input type="checkbox" checked={includeSensor} onChange={(e) => setIncludeSensor(e.target.checked)} /> سنسور</label>
            </div>
            <button type="submit" style={{ width: '100%', background: 'var(--c-yellow)', padding: '18px', borderRadius: '10px', fontWeight: '900', fontSize: '16px' }}>محاسبه قیمت</button>
            {price && (
              <div style={{ marginTop: '28px', padding: '28px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', textAlign: 'center' }}>
                <p>قیمت تقریبی:</p><p style={{ fontSize: '36px', fontWeight: '900', color: '#15803d' }}>{price} تومان</p>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}