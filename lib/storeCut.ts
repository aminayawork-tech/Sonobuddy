/**
 * Apple's and Google's fee for small developers (App Store Small Business
 * Program, Google Play's 15% tier on the first $1M a year). Change this if
 * the apps move to the standard 30%.
 */
export const STORE_CUT = 0.15;

/** What's left after the store's fee, rounded to cents. */
export const net = (gross: number) => Math.round(gross * (1 - STORE_CUT) * 100) / 100;
