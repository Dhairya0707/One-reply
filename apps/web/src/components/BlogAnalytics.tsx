'use client';
import { useEffect } from 'react';
import { trackEvent } from '@/lib/analytics';
export function BlogAnalytics({ slug }: { slug: string }) {
 useEffect(() => {
  let fired = false;
  const onScroll = () => { const available = document.documentElement.scrollHeight - window.innerHeight; if (!fired && available > 0 && window.scrollY / available >= 0.5) { fired = true; trackEvent('blog_article_half_read', { article: slug }); } };
  const onClick = (event: MouseEvent) => { if ((event.target as Element).closest('[data-blog-product]')) trackEvent('blog_product_clicked', { article: slug }); };
  window.addEventListener('scroll', onScroll, { passive: true }); document.addEventListener('click', onClick); return () => { window.removeEventListener('scroll', onScroll); document.removeEventListener('click', onClick); };
 }, [slug]);
 return null;
}
