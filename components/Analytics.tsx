"use client";
import { useEffect } from 'react';
import siteConfig from '../lib/site-config.json';

type Tags = { ga4?: string; gtm?: string; clarity?: string; cloudflare?: string; plausible?: {src:string; domain:string} };
type Queue = ((...args: unknown[]) => void) & {q?: IArguments[]};
let started = false;
export default function Analytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || started) return;
    const tags = (siteConfig as {analyticsTags?: Tags}).analyticsTags;
    if (!tags) return;
    started = true;
    const w = window as Window & typeof globalThis & {dataLayer: unknown[]; gtag: Queue; clarity: Queue};
    function load(src: string, attrs: Record<string,string> = {}) {
      const script = document.createElement('script');
      script.async = true;
      script.src = src;
      for (const [key,value] of Object.entries(attrs)) script.setAttribute(key,value);
      document.head.appendChild(script);
    }
    const {ga4,gtm,clarity,cloudflare,plausible} = tags;
    if (ga4 || gtm) w.dataLayer = w.dataLayer || [];
    if (ga4) {
      w.gtag = function () { w.dataLayer.push(arguments); };
      w.gtag('js', new Date());
      w.gtag('config', ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
    }
    if (gtm) {
      w.dataLayer.push({'gtm.start': Date.now(), event:'gtm.js'});
      load(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
    }
    if (clarity) {
      w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
      load(`https://www.clarity.ms/tag/${clarity}`);
    }
    if (cloudflare) load('https://static.cloudflareinsights.com/beacon.min.js', {'data-cf-beacon': JSON.stringify({token:cloudflare})});
    if (plausible?.domain) {
      try {
        if (new URL(plausible.src).protocol === 'https:') load(plausible.src, {'data-domain':plausible.domain});
      } catch { /* Invalid optional URL. */ }
    }
  }, []);
  return null;
}
