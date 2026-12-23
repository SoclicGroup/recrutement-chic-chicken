/* Listes, questions et barème.
   Séries : chaque test existe en 3 séries de même niveau, tirées au hasard. a = position de la bonne réponse dans la liste d'origine
   (les réponses sont mélangées à l'écran, mais c'est toujours la position d'origine qui est enregistrée). */
export const RESTOS = ["Plainpalais", "Cornavin", "Navigation", "Versoix"];
export const RESTO_NC = "Pas encore défini";
export const RESTO_ADR = {
  Plainpalais: "Avenue Henri-Dunant 9, 1205 Genève", Cornavin: "Rue de Lyon 19, 1201 Genève",
  Navigation: "Rue de la Navigation 1, 1201 Genève", Versoix: "Quai de Versoix 31, 1290 Versoix"
};
export const POSTES = ["Équipier polyvalent", "Aide-cuisine"];
export const STATUTS = [["nouveau", "Nouveau"], ["a_revoir", "À revoir"], ["essai", "Jour d'essai"], ["retenu", "Retenu"], ["vivier", "Vivier"], ["refuse", "Refusé"]];
export const RESULTATS = [["prevu", "Prévu"], ["reussi", "Réussi"], ["echec", "Pas concluant"], ["absent", "Pas venu"]];
export const NIVEAUX = ["Langue maternelle", "Courant", "Moyen", "Débutant"];
export const LANGS = ["Allemand", "Italien", "Espagnol", "Portugais", "Albanais", "Arabe", "Turc", "Serbe / Croate / Bosnien", "Tigrinya", "Tamoul", "Autre"];
export const PERMIS = ["Nationalité suisse", "Permis C", "Permis B", "Permis G (frontalier)", "Permis L", "Permis Ci", "Permis F", "Permis N", "Permis S", "Demande en cours", "Aucun permis"];
export const NATIONS_FREQ = ["Suisse", "France", "Portugal", "Italie", "Espagne", "Kosovo", "Albanie", "Macédoine du Nord", "Serbie", "Turquie", "Maroc", "Algérie", "Tunisie", "Érythrée", "Brésil"];
export const NATIONS_PLUS = ["Afghanistan", "Allemagne", "Angola", "Autriche", "Belgique", "Bolivie", "Bosnie-Herzégovine", "Bulgarie", "Cameroun", "Cap-Vert", "Colombie", "Côte d'Ivoire", "Croatie", "Équateur", "Éthiopie", "Grèce", "Guinée", "Hongrie", "Inde", "Irak", "Iran", "Monténégro", "Pays-Bas", "Pérou", "Philippines", "Pologne", "RD Congo", "République dominicaine", "Roumanie", "Royaume-Uni", "Russie", "Sénégal", "Slovaquie", "Slovénie", "Somalie", "Sri Lanka", "Syrie", "Ukraine"];
export const UE_AELE = ["France", "Portugal", "Italie", "Espagne", "Allemagne", "Autriche", "Belgique", "Bulgarie", "Croatie", "Grèce", "Hongrie", "Pays-Bas", "Pologne", "Roumanie", "Slovaquie", "Slovénie"];
export const EXP_DUREES = ["Aucune", "Moins de 6 mois", "6 mois à 1 an", "1 à 2 ans", "2 à 5 ans", "Plus de 5 ans"];
export const EXP_PTS = { "Aucune": 0, "Moins de 6 mois": 3, "6 mois à 1 an": 5, "1 à 2 ans": 7, "2 à 5 ans": 8, "Plus de 5 ans": 9 };
export const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
export const CRENEAUX = ["Matin (ouverture)", "Soir (fermeture)", "Les deux"];
export const SOURCES = ["Annonce en ligne", "Affiche au restaurant", "Bouche-à-oreille", "Réseaux sociaux", "Candidature spontanée"];
export const ARRIVEE = [["En avance", 5], ["À l'heure", 5], ["Retard de moins de 5 min", 3], ["Retard de plus de 5 min", 1]];
export const DOC_TYPES = ["CV", "Photo du candidat", "Permis / pièce d'identité", "Carte AVS / assurance maladie", "Certificat de travail", "Diplôme / attestation", "Autre"];
export const KEEP_DAYS = 183;

/* NPA → localité proposée (le candidat peut toujours corriger) */
export const NPA = {
  1201: "Genève", 1202: "Genève", 1203: "Genève", 1204: "Genève", 1205: "Genève", 1206: "Genève", 1207: "Genève", 1208: "Genève", 1209: "Genève",
  1212: "Grand-Lancy", 1213: "Petit-Lancy", 1214: "Vernier", 1216: "Cointrin", 1217: "Meyrin", 1218: "Le Grand-Saconnex", 1220: "Les Avanchets", 1222: "Vésenaz", 1223: "Cologny",
  1224: "Chêne-Bougeries", 1225: "Chêne-Bourg", 1226: "Thônex", 1227: "Carouge", 1228: "Plan-les-Ouates", 1231: "Conches", 1232: "Confignon", 1233: "Bernex", 1234: "Vessy", 1236: "Cartigny",
  1237: "Avully", 1239: "Collex", 1241: "Puplinge", 1242: "Satigny", 1243: "Presinge", 1244: "Choulex", 1245: "Collonge-Bellerive", 1246: "Corsier", 1247: "Anières", 1248: "Hermance", 1251: "Gy",
  1252: "Meinier", 1253: "Vandœuvres", 1254: "Jussy", 1255: "Veyrier", 1256: "Troinex", 1258: "Perly", 1281: "Russin", 1284: "Chancy", 1286: "Soral", 1287: "Laconnex", 1288: "Aire-la-Ville",
  1290: "Versoix", 1292: "Chambésy", 1293: "Bellevue", 1294: "Genthod", 1296: "Coppet", 1260: "Nyon", 1196: "Gland",
  74100: "Annemasse", 74240: "Gaillard", 74160: "Saint-Julien-en-Genevois", 74200: "Thonon-les-Bains", 74130: "Bonneville", 74000: "Annecy", 74140: "Douvaine",
  "01210": "Ferney-Voltaire", "01630": "Saint-Genis-Pouilly", "01280": "Prévessin-Moëns", "01170": "Gex"
};

/* ---------- Français (5 questions, 1,4 point chacune) ---------- */
export const FR = [
  [
    { q: "Les clients ___ commandé deux menus.", o: ["on", "ont", "onts"], a: 1 },
    { q: "Je vous ___ une bonne journée.", o: ["souhaite", "souhaites", "souhaitent"], a: 0 },
    { q: "Les frites sont ___.", o: ["prête", "prêts", "prêtes"], a: 2 },
    { q: "Il faut ___ les tables après chaque client.", o: ["nettoyé", "nettoyer", "nettoyez"], a: 1 },
    { q: "Quelle phrase est correcte ?", o: ["Ces poulet sont cuit.", "Ses poulets sont cuits.", "Ces poulets sont cuits."], a: 2 }
  ], [
    { q: "Mes collègues ___ arrivés en avance.", o: ["son", "sont", "sonts"], a: 1 },
    { q: "Nous ___ le restaurant à 11 heures.", o: ["ouvrons", "ouvront", "ouvre"], a: 0 },
    { q: "Les boissons sont ___.", o: ["froid", "froids", "froides"], a: 2 },
    { q: "Je vais ___ votre commande.", o: ["préparé", "préparer", "préparez"], a: 1 },
    { q: "Quelle phrase est correcte ?", o: ["Cette table et sale.", "Cet table est sale.", "Cette table est sale."], a: 2 }
  ], [
    { q: "Le client ___ pris une sauce en plus.", o: ["à", "a", "as"], a: 1 },
    { q: "Vous ___ une sauce avec vos frites ?", o: ["voulez", "vouler", "voulait"], a: 0 },
    { q: "Les burgers sont ___.", o: ["chaud", "chaudes", "chauds"], a: 2 },
    { q: "Pensez à ___ vos mains.", o: ["lavé", "laver", "lavez"], a: 1 },
    { q: "Quelle phrase est correcte ?", o: ["Les clients attende dehors.", "Les client attendent dehors.", "Les clients attendent dehors."], a: 2 }
  ]
];
/* Phrase à corriger : 4 fautes dans chaque série. ok = versions acceptées */
export const PHRASES = [
  { f: "Bonjour, je voudré deux menu avec un coca et des frite, sil vous plaît.", ok: ["Bonjour, je voudrais deux menus avec un coca et des frites, s'il vous plaît."], n: 4 },
  { f: "Désolé madame, votre comande n'est pas prête, sa prend encore cinq minute, merci d'attendres.", ok: ["Désolé madame, votre commande n'est pas prête, ça prend encore cinq minutes, merci d'attendre."], n: 4 },
  { f: "Merci d'avoir attendu, voici vos burger et votre boison, bonne apétit !", ok: ["Merci d'avoir attendu, voici vos burgers et votre boisson, bon appétit !"], n: 4 }
];
/* Phrase de la première version de l'app (dossiers sans numéro de série) */
export const PHRASE_V1 = { f: "Bonjour, je voudré un menu avec un coca et des frite sil vous plait, merci.", ok: ["Bonjour, je voudrais un menu avec un coca et des frites s'il vous plaît, merci."], n: 3 };

/* ---------- Anglais (5 questions, 1 point chacune) ---------- */
export const EN = [
  [
    { q: "A customer asks: « Can I have the bill, please? » What does he want?", o: ["Le menu", "L'addition", "Une serviette"], a: 1 },
    { q: "« For here or to go? » means…", o: ["Sur place ou à emporter ?", "Vous êtes combien ?", "Vous payez comment ?"], a: 0 },
    { q: "Sorry, we ___ out of fries at the moment.", o: ["is", "be", "are"], a: 2 },
    { q: "A customer asks: « How much is it? » The best answer:", o: ["It's 14 francs 90.", "It's 2 o'clock.", "It's very good."], a: 0 },
    { q: "« Could I have it without sauce? » The customer wants…", o: ["Plus de sauce", "Sans sauce", "La sauce à part"], a: 1 }
  ], [
    { q: "A customer asks: « Where are the toilets? » What does he want?", o: ["Une table", "Les toilettes", "La sortie"], a: 1 },
    { q: "« Would you like a drink with that? » means…", o: ["Voulez-vous une boisson avec ?", "Voulez-vous payer maintenant ?", "Avez-vous déjà commandé ?"], a: 0 },
    { q: "The fries ___ hot and ready.", o: ["is", "be", "are"], a: 2 },
    { q: "A customer says: « I'm still waiting for my order. » The best answer:", o: ["I'm sorry, I'll check right away.", "It's 12 francs, please.", "You're welcome, see you soon."], a: 0 },
    { q: "« No onions, please. » The customer wants…", o: ["Plus d'oignons", "Sans oignons", "Les oignons à part"], a: 1 }
  ], [
    { q: "A customer asks: « Can I pay by card? » What does he want?", o: ["Voir la carte des menus", "Payer par carte", "Avoir un ticket"], a: 1 },
    { q: "« Your order is ready. » means…", o: ["Votre commande est prête", "Votre commande est perdue", "Votre commande est en retard"], a: 0 },
    { q: "My colleagues ___ in the kitchen.", o: ["is", "be", "are"], a: 2 },
    { q: "A customer says: « Excuse me, this table is dirty. » The best answer:", o: ["Sorry, I'll clean it right now.", "Yes, it's a big table.", "Thank you, have a nice day."], a: 0 },
    { q: "« Could I have extra napkins? » The customer wants…", o: ["Une autre table", "Des serviettes en plus", "Un couteau et une fourchette"], a: 1 }
  ]
];

/* ---------- Caisse (8 questions, 2,5 points chacune) ----------
   t : "total" (articles à additionner), "rendu" (monnaie à rendre), "remise" (rabais en %), "partage" (addition divisée) */
export const CALC = [
  [
    { t: "total", l: [[1, "Menu burger", 14.9], [1, "Boisson", 3.5]], a: 18.4 }, { t: "rendu", v: 32.7, r: 50, a: 17.3 }, { t: "total", l: [[3, "Menu burger", 13.9]], a: 41.7 },
    { t: "rendu", v: 27.8, r: 30.8, a: 3 }, { t: "total", l: [[2, "Burger", 9.5], [3, "Frites", 4.8]], a: 33.4 }, { t: "remise", v: 45, p: 10, a: 40.5 },
    { t: "rendu", v: 63.45, r: 100, a: 36.55 }, { t: "partage", v: 24.9, n: 3, a: 8.3 }
  ], [
    { t: "total", l: [[1, "Menu burger", 15.9], [1, "Boisson", 2.8]], a: 18.7 }, { t: "rendu", v: 28.3, r: 50, a: 21.7 }, { t: "total", l: [[3, "Menu burger", 12.9]], a: 38.7 },
    { t: "rendu", v: 16.4, r: 21.4, a: 5 }, { t: "total", l: [[2, "Burger", 8.5], [3, "Frites", 4.6]], a: 30.8 }, { t: "remise", v: 35, p: 10, a: 31.5 },
    { t: "rendu", v: 57.65, r: 100, a: 42.35 }, { t: "partage", v: 26.7, n: 3, a: 8.9 }
  ], [
    { t: "total", l: [[1, "Menu burger", 13.9], [1, "Boisson", 4.2]], a: 18.1 }, { t: "rendu", v: 36.6, r: 50, a: 13.4 }, { t: "total", l: [[3, "Menu burger", 14.9]], a: 44.7 },
    { t: "rendu", v: 33.5, r: 53.5, a: 20 }, { t: "total", l: [[2, "Burger", 7.9], [3, "Frites", 4.5]], a: 29.3 }, { t: "remise", v: 55, p: 10, a: 49.5 },
    { t: "rendu", v: 71.25, r: 100, a: 28.75 }, { t: "partage", v: 29.7, n: 3, a: 9.9 }
  ]
];
const F = n => n.toFixed(2);
export const calcText = q => q.t === "total" ? q.l.map(([n, x, p]) => `${n} × ${x.toLowerCase()} à ${F(p)}`).join(" + ") + ". Total ?"
  : q.t === "rendu" ? `Total ${F(q.v)}, le client donne ${F(q.r)}. À rendre ?`
    : q.t === "remise" ? `Commande de ${F(q.v)} avec ${q.p} % de rabais. À payer ?` : `Addition de ${F(q.v)} partagée à ${q.n}. Combien par personne ?`;

/* ---------- Situations (6 questions, 2,5 points chacune) ---------- */
export const SITU = [
  [
    { q: "Un client revient au comptoir : sa commande n'est pas la bonne et il est énervé.", o: ["Je relis le ticket avec lui pour lui montrer d'où vient l'erreur.", "Je m'excuse et je refais la bonne commande en priorité.", "Je lui propose de refaire la queue pour corriger la commande."], a: 1 },
    { q: "Un collègue touche du poulet cru, puis prend le pain des burgers sans se laver les mains.", o: ["Je ne dis rien devant les clients et je continue mon travail.", "Je lui en parle à la fin du service, quand c'est plus calme.", "Je l'arrête tout de suite, on jette le pain et il se lave les mains."], a: 2 },
    { q: "Quand faut-il se laver les mains ?", o: ["En arrivant au travail et avant de partir.", "En arrivant, après la pause et à chaque changement de tâche.", "Quand elles sont sales ou qu'elles collent."], a: 1 },
    { q: "Un morceau de poulet cuit tombe par terre en cuisine.", o: ["Je le jette, même si c'était le dernier.", "Je le repasse à la friteuse avant de le servir.", "Je le garde s'il est resté par terre moins de cinq secondes."], a: 0 },
    { q: "C'est le rush : dix clients attendent et un collègue est absent.", o: ["Je reste calme, je sers dans l'ordre et je préviens le responsable.", "Je ferme la caisse quelques minutes pour aider en cuisine.", "Je sers d'abord les petites commandes, c'est plus rapide."], a: 0 },
    { q: "Un client demande si une sauce contient un allergène et vous n'êtes pas sûr·e.", o: ["Je réponds que normalement il n'y en a pas.", "Je vérifie la fiche des allergènes ou je demande au responsable.", "Je lui conseille une autre sauce, par prudence."], a: 1 }
  ], [
    { q: "Un client attend sa commande depuis vingt minutes et se plaint.", o: ["Je lui explique qu'il y a beaucoup de monde aujourd'hui.", "Je m'excuse, je vérifie sa commande et je lui dis combien de temps il reste.", "Je lui rembourse son menu sans en parler au responsable."], a: 1 },
    { q: "Un collègue prépare les salades avec un gros rhume et éternue dans ses mains.", o: ["Je lui donne un mouchoir et on continue.", "Je termine mon travail, puis j'en parle au responsable.", "Je lui dis d'arrêter et de se laver les mains, et je préviens le responsable."], a: 2 },
    { q: "Vous encaissez un client, puis vous devez préparer un burger.", o: ["Je commence, mes mains sont propres depuis ce matin.", "Je me lave les mains avant de toucher la nourriture.", "Je m'essuie les mains sur mon tablier, puis je commence."], a: 1 },
    { q: "Des frites attendent depuis longtemps : elles sont froides et molles.", o: ["Je les jette et j'en refais.", "Je les repasse à la friteuse avant de les servir.", "Je les mélange avec des frites chaudes."], a: 0 },
    { q: "Il n'y a aucun client depuis quinze minutes.", o: ["Je nettoie, je remplis les stocks et je demande ce qu'il y a à faire.", "Je reste à ma place et j'attends le prochain client.", "Je prends ma pause plus tôt pour être prêt·e pour le rush."], a: 0 },
    { q: "Un client est allergique aux œufs et demande ce qu'il peut manger.", o: ["Je lui propose le produit qui me paraît le plus simple.", "Je regarde la fiche des allergènes avec lui.", "Je lui dis de retirer la sauce lui-même."], a: 1 }
  ], [
    { q: "Un client vous parle mal et vous insulte devant tout le monde.", o: ["Je lui réponds sur le même ton pour me faire respecter.", "Je reste poli·e et j'appelle le responsable.", "Je pars en cuisine et je laisse un collègue s'en occuper."], a: 1 },
    { q: "Vous voyez un collègue donner un menu à un ami sans l'encaisser.", o: ["Je fais pareil avec mes amis, c'est sûrement autorisé.", "Je ne dis rien, cela ne me regarde pas.", "J'en parle au responsable le jour même."], a: 2 },
    { q: "Vous toussez dans votre main pendant que vous préparez une commande.", o: ["Je change de main et je continue.", "Je me lave les mains avant de reprendre.", "Je mets des gants par-dessus et je continue."], a: 1 },
    { q: "Une boisson est renversée par terre devant la caisse.", o: ["J'essuie tout de suite, pour que personne ne glisse.", "Je termine d'abord les commandes en cours.", "Je laisse un mot pour le nettoyage du soir."], a: 0 },
    { q: "Votre bus est bloqué : vous allez arriver avec quinze minutes de retard.", o: ["J'appelle le responsable dès que je le sais.", "Je m'excuse en arrivant et j'explique le retard.", "J'écris à un collègue pour qu'il commence à ma place."], a: 0 },
    { q: "Un client demande s'il y a du lait dans un produit et vous n'êtes pas sûr·e.", o: ["Je réponds non, sinon ce serait écrit sur le menu.", "Je vérifie la fiche des allergènes avant de répondre.", "Je lui dis d'en goûter un petit morceau d'abord."], a: 1 }
  ]
];

/* ---------- Cuisine (8 questions, 2,5 points chacune) ----------
   Températures : guide suisse des bonnes pratiques (BPHR) — à cœur 70 °C, maintien au chaud 65 °C, froid 5 °C au maximum. */
export const CUISINE = [
  [
    { q: "À cœur, le poulet doit atteindre au moins…", o: ["50 °C", "60 °C", "70 °C"], a: 2 },
    { q: "À quelle température garde-t-on la viande crue au frigo ?", o: ["5 °C au maximum", "8 °C au maximum", "12 °C au maximum"], a: 0 },
    { q: "Comment décongeler du poulet ?", o: ["Sur le plan de travail, à température ambiante", "Au frigo, la veille", "Dans un bac d'eau chaude"], a: 1 },
    { q: "Vous découpez du poulet cru, puis des légumes. Vous utilisez…", o: ["La même planche, rincée à l'eau chaude entre les deux", "Deux planches et deux couteaux différents", "La même planche, retournée"], a: 1 },
    { q: "Au bain-marie, les produits doivent rester au-dessus de…", o: ["45 °C", "55 °C", "65 °C"], a: 2 },
    { q: "Dans la chambre froide, quel produit utilisez-vous en premier ?", o: ["Celui qui est arrivé en premier", "Celui qui est arrivé en dernier", "Celui qui est le plus facile à prendre"], a: 0 },
    { q: "L'huile de la friteuse prend feu.", o: ["Je verse tout de suite un grand seau d'eau froide dessus pour éteindre les flammes.", "Je coupe l'appareil et j'étouffe le feu avec un couvercle ou une couverture anti-feu.", "Je tire la friteuse dehors le plus vite possible."], a: 1 },
    { q: "Un collègue se brûle la main avec de l'huile chaude.", o: ["Il passe sa main sous l'eau du robinet 15 à 20 minutes et je préviens le responsable.", "Je mets une crème grasse ou du beurre, puis un pansement serré, et il reprend son poste.", "Je pose des glaçons directement sur la brûlure."], a: 0 }
  ], [
    { q: "Vous ouvrez un morceau de poulet : il est encore cru au milieu.", o: ["Je le garde au bain-marie : avec la chaleur, il finira de cuire doucement.", "Je le réchauffe une minute au micro-ondes.", "Je le remets à cuire et je contrôle la température à cœur."], a: 2 },
    { q: "Le matin, le frigo à viande affiche 11 °C.", o: ["Je préviens le responsable et je n'utilise rien sans son accord.", "Je baisse la température et j'utilise d'abord les produits les plus anciens.", "Je cuis la viande un peu plus longtemps que d'habitude."], a: 0 },
    { q: "Il faut du poulet décongelé pour demain midi. Que faites-vous ce soir ?", o: ["Je le laisse dans l'évier jusqu'à demain.", "Je le mets au frigo, dans un bac couvert.", "Je le laisse dehors, il fait froid la nuit."], a: 1 },
    { q: "Où rangez-vous le poulet cru dans le frigo ?", o: ["En haut, pour le voir tout de suite", "En bas, sous les produits prêts à manger", "À côté des salades, s'il reste de la place"], a: 1 },
    { q: "Le minuteur du bain-marie sonne : un produit a dépassé sa durée.", o: ["Je le laisse encore un peu, il est chaud.", "Je le mélange avec un bac tout frais.", "Je le jette et je le note."], a: 2 },
    { q: "Vous rangez une nouvelle livraison.", o: ["Les nouveaux produits derrière, les anciens devant.", "Les nouveaux produits devant, ils sont plus faciles à prendre.", "Peu importe, si tout rentre."], a: 0 },
    { q: "Il y a de l'huile par terre devant la friteuse.", o: ["Je mets un carton dessus et je continue jusqu'à la fin.", "Je nettoie tout de suite avec un dégraissant.", "Je préviens le collègue de la fermeture."], a: 1 },
    { q: "Vous vous coupez légèrement le doigt en cuisine.", o: ["Je rince, je mets un pansement et un gant, et je préviens le responsable.", "Je serre un papier autour du doigt et je termine d'abord les commandes en cours.", "Je rince et je continue sans rien dire."], a: 0 }
  ], [
    { q: "Comment être sûr·e qu'un morceau de poulet est cuit ?", o: ["À la couleur : la peau est bien dorée.", "À l'habitude : il est resté assez longtemps.", "Avec un thermomètre, au milieu du morceau."], a: 2 },
    { q: "On vous livre du poulet cru à 12 °C.", o: ["Je préviens le responsable avant de l'accepter.", "Je le mets vite au congélateur.", "Je le range tout au fond du frigo, il va vite refroidir."], a: 0 },
    { q: "Du poulet décongelé n'a pas été utilisé aujourd'hui.", o: ["Je le remets au congélateur avec la date d'aujourd'hui.", "Je ne le recongèle pas et je demande au responsable.", "Je le laisse sorti pour demain matin."], a: 1 },
    { q: "Vous venez de couper du poulet cru et vous devez préparer une salade.", o: ["J'essuie la planche et le couteau avec du papier.", "Je désinfecte la place, je change de matériel et je me lave les mains.", "Je mets des gants propres et je garde la même planche et le même couteau."], a: 1 },
    { q: "Vous réchauffez un produit déjà cuit. À cœur, il doit atteindre au moins…", o: ["40 °C", "55 °C", "70 °C"], a: 2 },
    { q: "Dans le frigo, un bac n'a ni étiquette ni date.", o: ["Je ne l'utilise pas et je demande au responsable.", "Je sens, et si ça va, je l'utilise.", "Je colle une étiquette avec la date d'aujourd'hui."], a: 0 },
    { q: "Vous devez vider l'huile de la friteuse.", o: ["Je la vide encore chaude dans un seau, elle coule plus vite.", "J'éteins, je la laisse refroidir et je mets les protections.", "Je la vide dans l'évier avec beaucoup d'eau."], a: 1 },
    { q: "Le matin avant le travail, vous avez la diarrhée ou des vomissements.", o: ["J'appelle le responsable avant de venir.", "Je viens et je me lave les mains plus souvent.", "Je viens, mais je reste à la caisse."], a: 0 }
  ]
];

/* ---------- Oral, caractère, essai ---------- */
export const ORAL = [
  ["politesse", "Politesse", "Bonjour, merci, vouvoiement, respect"],
  ["sourire", "Sourire", "Visage ouvert, sourit naturellement"],
  ["amabilite", "Amabilité", "Agréable, chaleureux avec les gens"],
  ["aisance", "Aisance", "1 = très timide, 5 = très à l'aise"],
  ["dynamisme", "Énergie", "Vif, motivé, réactif"],
  ["communication", "Communication", "Regarde dans les yeux, s'exprime clairement"],
  ["frOral", "Français à l'oral", "Comprend et se fait comprendre"],
  ["tenue", "Présentation", "Propre, soigné, tenue correcte"],
  ["motivation", "Motivation", "A vraiment envie de travailler chez nous"]
];
export const CARACTERE = ["Calme", "Dynamique", "Souriant·e", "Sérieux·se", "Sûr·e de soi", "Respectueux·se", "Curieux·se", "Timide", "Réservé·e", "Bavard·e", "Stressé·e", "Nonchalant·e", "Arrogant·e"];
export const BILAN = [
  ["ponctualite", "Ponctualité", "À l'heure et prêt à travailler"], ["rapidite", "Rapidité", "Garde le rythme pendant le rush"], ["hygiene", "Hygiène", "Mains, tenue, plan de travail"],
  ["apprend", "Apprend vite", "Retient et applique les consignes"], ["equipe", "Travail en équipe", "Aide, écoute, communique"]
];
export const BILAN_POSTE = { "Aide-cuisine": ["cuisine", "Travail en cuisine", "Cuisson, préparation, rangement"], defaut: ["client", "Contact client", "Accueil, sourire, encaissement"] };
export const REFUS = ["Résultats des tests", "Disponibilités", "Permis de travail", "Tenue et hygiène", "Essai pas concluant", "Pas venu à l'essai", "A trouvé ailleurs", "Autre personne choisie", "Autre raison"];

/* ---------- Embauche ---------- */
const etranger = c => !["Nationalité suisse", "Permis C"].includes(c.answers.permis);
export const EMB = [
  ["permis", "Permis ou pièce d'identité copié", ["Permis / pièce d'identité"]],
  ["autorisation", "Annonce ou autorisation de travail faite", null, c => ["Aucun permis", "Demande en cours", "Permis N", "Permis F", "Permis S", "Permis L", "Permis G (frontalier)"].includes(c.answers.permis)],
  ["avs", "Numéro AVS vérifié", ["Carte AVS / assurance maladie"]],
  ["iban", "Coordonnées bancaires reçues"],
  ["source", "Formulaire d'impôt à la source rempli", null, etranger],
  ["contrat", "Contrat de travail signé"],
  ["assurances", "Annonce aux assurances (AVS, LAA, LPP)"],
  ["uniforme", "Uniforme et casquette remis"],
  ["hygiene", "Formation hygiène faite"],
  ["visite", "Visite du restaurant et consignes de sécurité"],
  ["caisse", "Accès à la caisse créé", null, c => c.poste !== "Aide-cuisine"],
  ["planning", "Premier planning envoyé"]
];
export const ESSAI_DUREES = ["14 jours", "1 mois", "2 mois", "3 mois"];
export const ETAT_CIVIL = ["Célibataire", "Marié·e", "Partenariat enregistré", "Divorcé·e", "Séparé·e", "Veuf·ve"];
export const SUIVI = [["s1", "1 semaine", 7], ["m1", "1 mois", 30], ["m3", "3 mois", 91]];
