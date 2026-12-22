import './gestion.css';
import { createRoot } from 'react-dom/client';
import { Boot } from './app/Boot.tsx';
import { Safety } from './app/Safety.tsx';
import { applyTheme } from './app/theme.ts';
import { keepFrenchSpaces } from './ui/typography.ts';

applyTheme();
for (const id of ['dietia', 'papier']) keepFrenchSpaces(document.getElementById(id)!);
createRoot(document.getElementById('dietia')!).render(
  <Safety className="seuil">
    <Boot />
  </Safety>
);
