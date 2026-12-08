// Réduit une photo sur le téléphone avant l'envoi (internet souvent lent) : JPEG, 1280 px au plus
export async function reduirePhoto(file, max = 1280) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const r = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * r);
    c.height = Math.round(img.height * r);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Lit un fichier choisi par l'utilisateur pour l'envoyer à l'API : { nom, data }
export function lireFichierLocal(file, maxMo = 3) {
  return new Promise((ok, ko) => {
    if (file.size > maxMo * 1024 * 1024) return ko(new Error(`Fichier trop lourd (${maxMo} Mo au plus)`));
    const r = new FileReader();
    r.onload = () => ok({ nom: file.name, data: r.result });
    r.onerror = () => ko(new Error('Fichier illisible'));
    r.readAsDataURL(file);
  });
}
