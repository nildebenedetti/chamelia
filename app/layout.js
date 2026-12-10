import {
  DM_Sans,
  Fira_Code,
  Inter,
  JetBrains_Mono,
  Outfit,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';

// Self-hosted families referenced by the brand theme_config values.
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});
const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});
const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
});
const firaCode = Fira_Code({
  subsets: ['latin'],
  variable: '--font-fira-code',
  display: 'swap',
});

const fontVariables = [
  inter.variable,
  plusJakarta.variable,
  jetbrainsMono.variable,
  outfit.variable,
  dmSans.variable,
  firaCode.variable,
].join(' ');

export const metadata = {
  title: 'Chamelia — Brand Showcase',
  description:
    'Meet Chamelia, an interactive brand concierge who shifts palette, voice and mascot persona with every contract.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
