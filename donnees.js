// donnees.js — Exemples de test (5 par mode et par niveau).
// Pour ajouter un item : copiez une ligne dans le bon tableau.
const DONNEES = {
  // Mode 1 : consigne à répéter
  repeter: {
    pre_a1: [
      { texte: "Sit down, please." },
      { texte: "Stand up." },
      { texte: "Listen." },
      { texte: "Look at me." },
      { texte: "Be quiet, please." }
    ],
    a1: [
      { texte: "Open your books, please." },
      { texte: "Line up at the door." },
      { texte: "Put your pencils away." },
      { texte: "Who wants to help me?" },
      { texte: "Well done, everybody!" }
    ]
  },
  // Mode 2 : trouver la consigne adaptée au contexte
  produire: {
    pre_a1: [
      { contexte: "Vous voulez que les élèves s'assoient en silence." },
      { contexte: "Vous voulez que les élèves se lèvent." },
      { contexte: "Vous demandez aux élèves de vous regarder." },
      { contexte: "Vous voulez que les élèves ouvrent leur cahier." },
      { contexte: "Vous félicitez un élève qui a bien répondu." }
    ],
    a1: [
      { contexte: "Vous voulez que les élèves se mettent en rang pour aller en récréation." },
      { contexte: "Vous demandez à un élève de distribuer les feuilles." },
	  { contexte: "Vous demandez à un élève de venir au tableau." },
      { contexte: "Vous demandez aux élèves de ranger leur trousse." },
      { contexte: "Vous demandez à un élève de répéter plus fort." },
      { contexte: "Vous voulez que les élèves travaillent par deux." }
    ]
  },
  // Mode 3 : mener une séance (au moins 3 consignes à la suite)
  seance: {
    pre_a1: [
      { situation: "Début de séance : saluer la classe, demander comment ça va et faire asseoir les élèves." },
      { situation: "Chanter une comptine : demander d'écouter, de se lever puis de chanter avec vous." },
	  { situation: "Les élèves ne sont plus attentifs : retrouver l'attention du groupe" },
      { situation: "Jeu de cartes : montrer une carte, demander de répéter, féliciter." },
      { situation: "Fin de séance : féliciter la classe, demander de ranger, dire au revoir." },
      { situation: "Activité de coloriage : distribuer, demander de prendre un crayon, demander de colorier." }
    ],
    a1: [
      { situation: "Début de séance : saluer, faire l'appel et demander la date." },
      { situation: "Présenter le vocabulaire des animaux : montrer, faire répéter, poser une question." },
      { situation: "Organiser un jeu : former des groupes, expliquer la règle, lancer le jeu." },
	  { situation: "Organiser un travail par deux : Expliquer l'organisation des paires, expliquer qu'ils vont devoir se poser des questions et répondre." },
      { situation: "Gérer le bruit : demander le calme, rappeler la règle, remercier la classe." },
      { situation: "Fin de séance : faire ranger, féliciter, dire au revoir et à bientôt." }
    ]
  }
};
