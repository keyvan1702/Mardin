import React from "react";

/** برچسب + کنترل + راهنما/خطا. children = input/select/textarea */
export default function Field({ label, required, hint, error, htmlFor, children, className = "" }) {
  return (
    <div className={`p-field ${className}`}>
      {label && <label htmlFor={htmlFor}>{label}{required && <i aria-hidden="true">*</i>}</label>}
      {children}
      {error ? <span className="p-err" role="alert">{error}</span> : hint ? <span className="p-hint">{hint}</span> : null}
    </div>
  );
}
