import React from "react";
import PageHero from "../../component/public/PageHero";
import QuoteCalculator from "../../component/public/QuoteCalculator";
import useReveal from "../../hooks/useReveal";

export default function PublicCalculator() {
  useReveal();
  return (
    <>
      <PageHero crumbs={[{ label: "استعلام قیمت" }]} title="استعلام قیمت" accent="آنلاین" subtitle="ابعاد و مشخصات را وارد کنید تا برآورد اولیه‌ی هزینه را فوراً ببینید؛ قیمت قطعی بعد از بازدید اعلام می‌شود." />
      <section className="p-section" style={{ paddingTop: 48 }}><div className="p-wrap"><QuoteCalculator /></div></section>
    </>
  );
}
