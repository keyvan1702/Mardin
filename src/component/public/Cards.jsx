import React from "react";
import { Link } from "react-router-dom";
import { Eye, Clock, ArrowLeft, CalendarDays, ShieldCheck } from "lucide-react";
import { Media } from "./Img";

const fa = (n) => Number(n || 0).toLocaleString("fa-IR");

export const ProductCard = ({ product }) => {
  const to = `/products/${product.slug || product.id}`;
  return (
    <article className="p-card p-card-hover p-product">
      <Link to={to} className="p-media p-ratio-4-3" aria-label={product.name} style={{ display: "block" }}>
        <Media src={product.firstImage} alt={product.name} className="" />
        {product.categoryName && <span className="p-badge p-badge-dark p-product-tag">{product.categoryName}</span>}
      </Link>
      <div className="p-product-body">
        <h3><Link to={to}>{product.name}</Link></h3>
        {product.sub && product.sub !== product.categoryName && <p className="p-product-sub">{product.sub}</p>}
        {product.features?.length > 0 && <div className="p-feature-row">{product.features.slice(0, 3).map((f) => <span key={f}>{f}</span>)}</div>}
        <div className="p-product-foot">
          {product.price > 0
            ? <span className="p-price">{fa(product.price)} <small>تومان</small></span>
            : <span className="p-hint"><ShieldCheck size={13} style={{ verticalAlign: "-2px" }} /> {product.warrantyMonths ? `گارانتی ${fa(product.warrantyMonths)} ماهه` : "استعلام قیمت"}</span>}
          <Link to={to} className="p-link"><Eye size={15} /> جزئیات</Link>
        </div>
      </div>
    </article>
  );
};

export const PostCard = ({ post }) => (
  <article className="p-card p-card-hover p-post">
    <Link to={`/blog/${post.slug}`} className="p-media p-ratio-16-10" aria-label={post.title} style={{ display: "block" }}><Media src={post.image} alt={post.title} ratio="16-10" className="" /></Link>
    <div className="p-post-body">
      <span className="p-badge">{post.category}</span>
      <h3><Link to={`/blog/${post.slug}`}>{post.title}</Link></h3>
      <p>{post.excerpt}</p>
      <div className="p-meta" style={{ marginTop: "auto" }}>
        <span><CalendarDays size={14} /> {post.date}</span>
        <span><Clock size={14} /> {fa(post.readMinutes)} دقیقه</span>
      </div>
      <Link to={`/blog/${post.slug}`} className="p-link">ادامه‌ی مطلب <ArrowLeft size={14} /></Link>
    </div>
  </article>
);
