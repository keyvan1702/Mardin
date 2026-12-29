import React from "react";
import PageHero from "../../component/public/PageHero";
import QuickQuote from "../../component/public/QuickQuote";
import useReveal from "../../hooks/useReveal";

export default function PublicCalculator() {
  useReveal();
  return (
    <>
      <PageHero crumbs={[{ label: "استعلام قیمت" }]} title="استعلام قیمت" accent="آنلاین" subtitle="عرض و ارتفاع را وارد کنید و برآورد تقریبی ببینید؛ استعلام دقیق با جزئیات در پنل کاربری است." />
      <section className="p-section" style={{ paddingTop: 48 }}><div className="p-wrap"><QuickQuote /></div></section>
    </>
  );
}
