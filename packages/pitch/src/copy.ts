// Pitch-kit wording, French first (constitution: French default). Kept apart from the site's
// catalogs because these documents speak to the owner of the restaurant, not to diners.
export type PitchLang = 'fr' | 'en';

export const COPY = {
  fr: {
    kicker: 'Votre nouveau site, déjà construit',
    intro: (name: string, city: string) =>
      `Nous avons préparé un site de commande en ligne pour ${name}, à ${city}, avec votre vrai menu. Scannez le code pour l'essayer sur votre cellulaire.`,
    today: 'Aujourd’hui',
    withUs: 'Avec ce site',
    noSite: 'Aucun site trouvé',
    notChecked: 'Non vérifié',
    yes: 'Oui',
    no: 'Non',
    rows: {
      speed: 'Vitesse sur cellulaire',
      accessibility: 'Accessibilité',
      french: 'Version française',
      ordering: 'Commande en ligne sur votre site',
      schema: 'Fiche enrichie dans Google',
      https: 'Connexion sécurisée (HTTPS)',
    },
    ordering: {
      direct: 'Oui',
      'third-party': 'Par une application tierce, avec commission',
      none: 'Non',
    },
    orderingAfter: 'Oui, sans commission',
    scoreNote: 'Scores Lighthouse (Google) sur 100, mesurés sur cellulaire.',
    benefits: 'Ce que vous obtenez',
    points: (percent?: number) => [
      'Votre menu complet, avec vos prix et vos options, déjà en ligne.',
      'Les commandes arrivent directement chez vous : aucune commission sur vos ventes.',
      ...(percent
        ? [`Votre offre de ${String(percent)} % en ligne, appliquée automatiquement au panier.`]
        : []),
      'Bilingue français et anglais, rapide sur cellulaire, facile à trouver dans Google.',
      'Prêt à mettre en ligne sur votre propre adresse web.',
    ],
    scan: 'Essayez la démo',
    demoNote: 'Démo privée, non indexée. Aucune commande réelle n’est transmise.',
    draft: 'BROUILLON',
    missing: 'à compléter',
    flyerTitle: 'Commandez en ligne',
    flyerSub: 'Directement chez nous, en quelques clics.',
    flyerOffer: (percent: number) => `${String(percent)} % de rabais sur votre commande en ligne`,
    flyerScan: 'Scannez pour commander',
    flyerConcept: (studio: string) => `Concept de site par ${studio}`,
  },
  en: {
    kicker: 'Your new website, already built',
    intro: (name: string, city: string) =>
      `We built an online ordering site for ${name} in ${city}, with your real menu. Scan the code to try it on your phone.`,
    today: 'Today',
    withUs: 'With this site',
    noSite: 'No website found',
    notChecked: 'Not checked',
    yes: 'Yes',
    no: 'No',
    rows: {
      speed: 'Speed on mobile',
      accessibility: 'Accessibility',
      french: 'French version',
      ordering: 'Online ordering on your own site',
      schema: 'Rich listing in Google',
      https: 'Secure connection (HTTPS)',
    },
    ordering: {
      direct: 'Yes',
      'third-party': 'Through a third-party app, with commission',
      none: 'No',
    },
    orderingAfter: 'Yes, commission-free',
    scoreNote: 'Lighthouse (Google) scores out of 100, measured on mobile.',
    benefits: 'What you get',
    points: (percent?: number) => [
      'Your full menu, with your prices and options, already online.',
      'Orders come straight to you: no commission on your sales.',
      ...(percent
        ? [`Your ${String(percent)}% online offer, applied automatically in the cart.`]
        : []),
      'French and English, fast on phones, easy to find on Google.',
      'Ready to go live on your own web address.',
    ],
    scan: 'Try the demo',
    demoNote: 'Private demo, not indexed. No real orders are sent.',
    draft: 'DRAFT',
    missing: 'to be completed',
    flyerTitle: 'Order online',
    flyerSub: 'Straight from us, in a few taps.',
    flyerOffer: (percent: number) => `${String(percent)}% off your online order`,
    flyerScan: 'Scan to order',
    flyerConcept: (studio: string) => `Website concept by ${studio}`,
  },
} as const;
