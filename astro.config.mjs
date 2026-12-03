// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import sanity from '@sanity/astro';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://www.samedos.de',
  output: 'static',

  // Web fonts are downloaded from Google once at BUILD time and served from
  // our own domain (/_astro/fonts/). Visitors' browsers never contact Google
  // (GDPR, LG München I 3 O 17493/20). Weights/styles mirror the former
  // Google Fonts link exactly: italics stay browser-synthesised as before.
  // display: 'optional' as before = no font swap, no layout shift.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'DM Sans',
      cssVariable: '--font-dm-sans',
      weights: [400, 500, 700],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      display: 'optional',
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'League Spartan',
      cssVariable: '--font-league-spartan',
      weights: [600, 700, 800],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      display: 'optional',
      fallbacks: ['sans-serif'],
    },
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [
    react(),
    sitemap({
      filter: (page) =>
        !page.includes('/impressum') &&
        !page.includes('/en/legal-notice') &&
        !page.includes('/studio') &&
        !page.includes('/api/') &&
        !page.includes('/umzug'),
      i18n: {
        defaultLocale: 'de',
        locales: {
          de: 'de-DE',
          en: 'en-US',
        },
      },
    }),
    sanity({
      projectId: 'etmanjr2',
      dataset: 'production',
      useCdn: false,
      studioBasePath: '/studio',
    }),
  ],

  adapter: vercel(),
});
