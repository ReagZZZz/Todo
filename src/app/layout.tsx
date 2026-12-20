import type { Metadata } from 'next';
import './globals.css';
import { DietiaProvider } from '@/context/DietiaContext';

export const metadata: Metadata = {
  title: 'Diétia — Espace Praticien & Suivi Nutritionnel',
  description:
    'Plateforme e-santé complète pour diététiciens-nutritionnistes en libéral : dossier patient, calculateur Ciqual, agenda, facturation BNC sans TVA, copilote IA supervisé et portail patient.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="font-sans min-h-screen">
        <DietiaProvider>{children}</DietiaProvider>
      </body>
    </html>
  );
}
