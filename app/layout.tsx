import type { Metadata, Viewport } from 'next';
import './globals.css';
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar';
import TapTracker from '@/components/TapTracker';
import { Analytics } from '@vercel/analytics/next';
import GoogleTagManager from '@/components/GoogleTagManager';

export const metadata: Metadata = {
  title: {
    default: 'SonoBuddy — Ultrasound Reference for Sonographers',
    template: '%s | SonoBuddy',
  },
  description:
    'Instant access to ultrasound measurement tables, exam protocols, clinical calculators, and pathology guides. Built for sonographers.',
  keywords: [
    'ultrasound reference',
    'sonographer app',
    'ultrasound protocols',
    'ABI calculator',
    'sonography',
    'measurement tables',
    'carotid stenosis',
    'gestational age calculator',
    'resistive index',
    'doppler ultrasound',
    'new grad sonographer',
    'ARDMS',
  ],
  authors: [{ name: 'SonoBuddy' }],
  creator: 'SonoBuddy',
  metadataBase: new URL('https://www.sonobuddy.com'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://www.sonobuddy.com',
    siteName: 'SonoBuddy',
    title: 'SonoBuddy — Ultrasound Reference for Sonographers',
    description:
      'Instant access to ultrasound measurement tables, exam protocols, clinical calculators, and pathology guides.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'SonoBuddy — Ultrasound Reference App',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@sonobuddy',
    creator: '@sonobuddy',
    title: 'SonoBuddy — Ultrasound Reference for Sonographers',
    description:
      'Instant access to ultrasound measurement tables, exam protocols, clinical calculators, and pathology guides.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'SonoBuddy — Ultrasound Reference App',
      },
    ],
  },
  manifest: '/manifest.json',
  verification: {
    google: 'ULu_r5jRDIhr6xbtBqpOMbUEmJdN_qs0DvYPFWauKSY',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SonoBuddy',
    startupImage: ['/icons/apple-touch-icon.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  themeColor: '#0EA5E9',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'SonoBuddy',
  url: 'https://www.sonobuddy.com',
  logo: 'https://www.sonobuddy.com/icons/icon-512.png',
  description:
    'Instant access to ultrasound measurement tables, exam protocols, clinical calculators, and pathology guides — built for sonographers.',
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'SonoBuddy',
  url: 'https://www.sonobuddy.com',
  description:
    'Ultrasound reference app for sonographers — measurement tables, exam protocols, calculators, and pathology guides.',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://www.sonobuddy.com/home?q={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
};

const softwareAppJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'SonoBuddy',
  operatingSystem: 'iOS',
  applicationCategory: 'MedicalApplication',
  description:
    'Ultrasound reference for sonographers — measurement tables, protocols, calculators, and pathology guides. Works offline.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  url: 'https://www.sonobuddy.com',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* App launches open the marketing homepage first, which used to load
            its whole bundle before redirecting to /home (about a second of
            delay on Android). This jumps straight to /home before anything
            downloads, only inside the SonoBuddy app: the Android app's
            Capacitor bridge, the app user agent, or an installed PWA.
            In-app browsers (TikTok, Instagram) have none of these, so they
            still see the homepage. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(location.pathname==='/'&&('androidBridge' in window||navigator.userAgent.indexOf('SonoBuddyApp')>-1||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true)){location.replace('/home/')}}catch(e){}",
          }}
        />
        {/* Runs before first paint: the prebuilt HTML is rendered as non-Pro,
            so without this, paying users would see PRO badges flash on app
            launch until React takes over. iOS injects __isPremium before
            any page script runs. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(window.__isPremium===true||localStorage.getItem('sb_premium')==='1'||localStorage.getItem('sb_analytics_token'))document.documentElement.setAttribute('data-premium','1')}catch(e){}",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppJsonLd) }}
        />
      </head>
      <body className="bg-sono-dark min-h-screen">
        <TapTracker />
        <ServiceWorkerRegistrar />
        {children}
        <Analytics />
        <GoogleTagManager />
      </body>
    </html>
  );
}
