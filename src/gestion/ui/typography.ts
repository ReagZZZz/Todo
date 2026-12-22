import { frenchSpaces } from '../../site/typography.ts';

/**
 * Pose les espaces insécables du français sur tout ce qui s'affiche, comme le fait la fabrication
 * des pages de la vitrine. React écrit le texte, on ne fait que resserrer ses espaces.
 */
export function keepFrenchSpaces(root: Node): void {
  const dress = (node: Node) => {
    if (node.nodeType !== Node.TEXT_NODE) {
      if (node.nodeName !== 'TEXTAREA') for (const child of node.childNodes) dress(child);
      return;
    }
    const text = node.nodeValue ?? '';
    // React coupe « {poids} kg » en deux textes : le chiffre qui précède compte aussi.
    const before = node.previousSibling?.nodeType === Node.TEXT_NODE ? (node.previousSibling.nodeValue ?? '').slice(-1) : '';
    const dressed = frenchSpaces(before + text).slice(before.length);
    if (dressed !== text) node.nodeValue = dressed;
  };
  dress(root);
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') dress(record.target);
      else for (const node of record.addedNodes) dress(node);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
