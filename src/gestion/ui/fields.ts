const SECRET = /password$/i;

/**
 * Lit un formulaire envoyé, sans les espaces tapées autour des textes. Un mot de passe se prend
 * tel quel, comme sur la page de connexion : raccourci ici, il ne rouvrirait plus Diétia.
 */
export const reader = (data: FormData) => (name: string): string => {
  const value = String(data.get(name) ?? '');
  return SECRET.test(name) ? value : value.trim();
};
