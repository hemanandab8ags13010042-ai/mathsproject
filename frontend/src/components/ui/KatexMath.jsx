import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default function KatexMath({ latex, fallback = '', displayMode = false, className = '' }) {
  const html = useMemo(() => {
    if (!latex) return '';
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return '';
    }
  }, [latex, displayMode]);

  if (!html) {
    return <span className={className}>{fallback || latex}</span>;
  }

  return (
    <span
      className={`katex-wrap ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
