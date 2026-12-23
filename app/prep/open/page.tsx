import type { Metadata } from 'next';
import OpenPrep from './OpenPrep';

/**
 * Target of email and share links: https://www.sonobuddy.com/prep/open/?to=quick10
 * With SonoBuddy Registry Prep installed (and a build that claims these links),
 * iPhone and Android open the app directly and this page never shows. Without
 * the app, people land here and get the store buttons.
 */
export const metadata: Metadata = {
  title: { absolute: 'Open SonoBuddy Registry Prep' },
  robots: { index: false, follow: true },
};

export default function OpenPrepPage() {
  return <OpenPrep />;
}
