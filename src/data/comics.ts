import type { PortraitMood } from './cast';

export interface ComicPanelSpec {
  speakerId: string;
  speakerNameIt: string;
  mood: PortraitMood;
  narratorIt?: string;
  narratorEn?: string;
  italianLine: string;
  englishTranslation: string;
}

export interface ComicBeatSpec {
  id: string;
  chapterId: number;
  triggerShiftId: string;
  kind: 'start' | 'turn' | 'finale';
  titleIt: string;
  titleEn: string;
  panels: [ComicPanelSpec, ComicPanelSpec];
}

export const COMIC_BEATS: ComicBeatSpec[] = [
  // Chapter 1 (1.1, 1.3, 1.12)
  {
    id: 'comic-1-1',
    chapterId: 1,
    triggerShiftId: '1.1',
    kind: 'start',
    titleIt: 'Il Risveglio della Piazza',
    titleEn: 'The Piazza Wakes Up',
    panels: [
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'impatient',
        narratorIt: 'Mattina in Piazza del Sole…',
        narratorEn: 'Morning in Piazza del Sole…',
        italianLine: 'Un banco nuovo? Vediamo se sai fare un buon caffè!',
        englishTranslation: "A new stall? Let's see if you know how to make a good coffee!",
      },
      {
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'neutral',
        italianLine: 'Buongiorno! Ho fame… pane e acqua per iniziare, per favore!',
        englishTranslation: 'Good morning! I am hungry… bread and water to start, please!',
      },
    ],
  },
  {
    id: 'comic-1-3',
    chapterId: 1,
    triggerShiftId: '1.3',
    kind: 'turn',
    titleIt: 'I Timbri della Sindaca',
    titleEn: "The Mayor's Stamps",
    panels: [
      {
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'impatient',
        italianLine: 'Emergenza! Voglio una mela rossa e un grande tavolo, subito!',
        englishTranslation: 'Emergency! I want a red apple and a big table, right now!',
      },
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        italianLine: 'Usa i timbri a destra e libera un secondo posto sul banco!',
        englishTranslation: 'Use the stamps on the right and clear a second spot on the counter!',
      },
    ],
  },
  {
    id: 'comic-1-12',
    chapterId: 1,
    triggerShiftId: '1.12',
    kind: 'finale',
    titleIt: 'Benvenuto in Piazza!',
    titleEn: 'Welcome to the Square!',
    panels: [
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        narratorIt: 'Suonano le campane di mezzogiorno…',
        narratorEn: 'The noon bells chime…',
        italianLine: 'Bravissimo! Ecco la campanella del mattino per il tuo banco!',
        englishTranslation: 'Well done! Here is the morning bell for your stall!',
      },
      {
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'happy',
        italianLine: 'Evviva! Adesso tutti parlano del Banco Matto!',
        englishTranslation: 'Hooray! Now everyone is talking about Banco Matto!',
      },
    ],
  },

  // Chapter 2 (2.1, 2.5, 2.10, 2.16)
  {
    id: 'comic-2-1',
    chapterId: 2,
    triggerShiftId: '2.1',
    kind: 'start',
    titleIt: 'Arriva il Circo!',
    titleEn: 'The Circus Arrives!',
    panels: [
      {
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'impatient',
        narratorIt: 'Fuori dal paese, sul Prato del Tendone…',
        narratorEn: 'Outside town, on the Big-Top Meadow…',
        italianLine: 'Aiuto! Abbiamo perso tutto prima dello spettacolo!',
        englishTranslation: 'Help! We lost everything before the show!',
      },
      {
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'neutral',
        italianLine: 'Niente paura, Capitana! Questo banco trova sempre tutto!',
        englishTranslation: 'No fear, Captain! This stall always finds everything!',
      },
    ],
  },
  {
    id: 'comic-2-5',
    chapterId: 2,
    triggerShiftId: '2.5',
    kind: 'turn',
    titleIt: 'Vento sul Prato',
    titleEn: 'Wind on the Meadow',
    panels: [
      {
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'impatient',
        italianLine: 'Oh no! Il vento forte ha rotto le cose del circo!',
        englishTranslation: 'Oh no! The strong wind broke the circus gear!',
      },
      {
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'neutral',
        italianLine: 'Ordiniamo tutto nuovo prima delle prove di stasera!',
        englishTranslation: "Let's order everything new before tonight's rehearsal!",
      },
    ],
  },
  {
    id: 'comic-2-10',
    chapterId: 2,
    triggerShiftId: '2.10',
    kind: 'turn',
    titleIt: 'I Buoni Azione',
    titleEn: 'Action Tickets',
    panels: [
      {
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'impatient',
        italianLine: 'I miei acrobati sono stanchi! Voglio dormire! Voglio mangiare!',
        englishTranslation: 'My acrobats are tired! I want to sleep! I want to eat!',
      },
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        italianLine: 'Ecco i Buoni Azione! Un timbro solo, veloce e senza numeri!',
        englishTranslation: 'Here are the Action Tickets! One single stamp, fast and with no numbers!',
      },
    ],
  },
  {
    id: 'comic-2-16',
    chapterId: 2,
    triggerShiftId: '2.16',
    kind: 'finale',
    titleIt: 'Grande Spettacolo!',
    titleEn: 'Opening Night Triumph!',
    panels: [
      {
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'happy',
        italianLine: 'Che trionfo sotto il tendone! Questo birillo è per te!',
        englishTranslation: 'What a triumph under the big top! This juggling pin is for you!',
      },
      {
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'happy',
        italianLine: 'Bravo! Anche Pippo applaude!',
        englishTranslation: 'Bravo! Even Pippo is applauding!',
      },
    ],
  },

  // Chapter 3 (3.1, 3.5, 3.12, 3.18)
  {
    id: 'comic-3-1',
    chapterId: 3,
    triggerShiftId: '3.1',
    kind: 'start',
    titleIt: 'Il Treno della Notte',
    titleEn: 'The Night Train',
    panels: [
      {
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'neutral',
        narratorIt: 'Al Piazzale della Stazione…',
        narratorEn: 'At the Old Railway Square…',
        italianLine: 'Buongiorno. Cerco un vecchio libro e una valigia nera.',
        englishTranslation: 'Good morning. I am looking for an old book and a black suitcase.',
      },
      {
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'impatient',
        italianLine: 'Pssst! Secondo me è un’ispettrice segreta da Roma!',
        englishTranslation: 'Psst! In my opinion she is a secret inspector from Rome!',
      },
    ],
  },
  {
    id: 'comic-3-5',
    chapterId: 3,
    triggerShiftId: '3.5',
    kind: 'turn',
    titleIt: 'Ordini Misteriosi',
    titleEn: 'Mysterious Errands',
    panels: [
      {
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'neutral',
        italianLine: 'Oggi vorrei due cose insieme: una vecchia chiave e una tazza!',
        englishTranslation: 'Today I would like two things together: an old key and a cup!',
      },
      {
        speakerId: 'la-professoressa-conti',
        speakerNameIt: 'La Professoressa Conti',
        mood: 'neutral',
        italianLine: 'Molto curioso… prende sempre appunti nel suo quaderno.',
        englishTranslation: 'Very curious… she is always taking notes in her notebook.',
      },
    ],
  },
  {
    id: 'comic-3-12',
    chapterId: 3,
    triggerShiftId: '3.12',
    kind: 'turn',
    titleIt: 'Sotto la Tenda',
    titleEn: 'Under the Awning',
    panels: [
      {
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'impatient',
        italianLine: 'Piove! La porta della stazione è aperta o chiusa?',
        englishTranslation: 'It is raining! Is the station door open or closed?',
      },
      {
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'happy',
        italianLine: 'È aperta, Marco! Tieni, ti aiuto con le lettere!',
        englishTranslation: "It's open, Marco! Here, I'll help you with the letters!",
      },
    ],
  },
  {
    id: 'comic-3-18',
    chapterId: 3,
    triggerShiftId: '3.18',
    kind: 'finale',
    titleIt: 'La Guida d’Italia',
    titleEn: 'Italy’s Top Guidebook',
    panels: [
      {
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'happy',
        italianLine: 'Scrivo la guida più famosa d’Italia: il tuo Banco è al primo posto!',
        englishTranslation: 'I write the most famous guidebook in Italy: your Banco is in first place!',
      },
      {
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'happy',
        italianLine: 'Che onore! Prendi questo fischietto della stazione!',
        englishTranslation: 'What an honor! Take this station whistle!',
      },
    ],
  },

  // Chapter 4 (4.1, 4.5, 4.12, 4.20)
  {
    id: 'comic-4-1',
    chapterId: 4,
    triggerShiftId: '4.1',
    kind: 'start',
    titleIt: 'Le Ricette Perdute',
    titleEn: 'The Lost Recipes',
    panels: [
      {
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'impatient',
        narratorIt: 'Alla Terrazza della Sagra…',
        narratorEn: 'On the Hilltop Feast Terrace…',
        italianLine: 'Disastro! Il mio quaderno di cucina è caduto nella fontana!',
        englishTranslation: 'Disaster! My recipe notebook fell into the fountain!',
      },
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'neutral',
        italianLine: 'Calma, Chef! Qui ci sono tanti cibi dolci e salati per la festa!',
        englishTranslation: 'Calm down, Chef! Here there are lots of sweet and savory foods for the feast!',
      },
    ],
  },
  {
    id: 'comic-4-5',
    chapterId: 4,
    triggerShiftId: '4.5',
    kind: 'turn',
    titleIt: 'La Salsa Segreta',
    titleEn: 'The Secret Sauce',
    panels: [
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'impatient',
        italianLine: 'La mia ricetta è segreta! Non la dico a nessuno!',
        englishTranslation: 'My recipe is secret! I am not telling it to anyone!',
      },
      {
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'happy',
        italianLine: 'Allora improvviso! Unisco pane fresco e vino dolce: che bontà!',
        englishTranslation: 'Then I will improvise! I pair fresh bread and sweet wine: how delicious!',
      },
    ],
  },
  {
    id: 'comic-4-12',
    chapterId: 4,
    triggerShiftId: '4.12',
    kind: 'turn',
    titleIt: 'Emergenza Dolci!',
    titleEn: 'Dessert Emergency!',
    panels: [
      {
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'impatient',
        italianLine: 'Scusa! Pippo ha saltato sul tavolo delle torte!',
        englishTranslation: 'Sorry! Pippo jumped onto the cake table!',
      },
      {
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'neutral',
        italianLine: 'Presto! Serve una torta fresca e pronta in un minuto!',
        englishTranslation: 'Quick! We need a fresh cake ready in one minute!',
      },
    ],
  },
  {
    id: 'comic-4-20',
    chapterId: 4,
    triggerShiftId: '4.20',
    kind: 'finale',
    titleIt: 'Piatto del Banco Matto',
    titleEn: 'The Signature Feast',
    panels: [
      {
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'happy',
        italianLine: 'La sagra è un successo! Il mio nuovo piatto si chiama Banco Matto!',
        englishTranslation: 'The feast is a hit! My new dish is named Banco Matto!',
      },
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        italianLine: 'Devo ammetterlo: è buono quasi come il mio!',
        englishTranslation: 'I have to admit it: it is almost as good as mine!',
      },
    ],
  },

  // Chapter 5 (5.1, 5.7, 5.12, 5.22)
  {
    id: 'comic-5-1',
    chapterId: 5,
    triggerShiftId: '5.1',
    kind: 'start',
    titleIt: 'La Tempesta Improvvisa',
    titleEn: 'The Sudden Storm',
    panels: [
      {
        speakerId: 'zia-marta',
        speakerNameIt: 'Zia Marta',
        mood: 'happy',
        narratorIt: 'Sotto il Portico Vecchio…',
        narratorEn: 'Under the Old Stone Portico…',
        italianLine: 'Oggi niente pioggia! Garantisco solo sole caldo!',
        englishTranslation: 'No rain today! I guarantee only warm sunshine!',
      },
      {
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'impatient',
        narratorIt: 'BOOOOM! Tuona subito!',
        narratorEn: 'BOOOOM! Thunder cracks right away!',
        italianLine: 'Aiuto! Sono tutto bagnato! Presto sotto il portico!',
        englishTranslation: 'Help! I am all wet! Quickly under the portico!',
      },
    ],
  },
  {
    id: 'comic-5-7',
    chapterId: 5,
    triggerShiftId: '5.7',
    kind: 'turn',
    titleIt: 'Vento Forte',
    titleEn: 'Gale-Force Wind',
    panels: [
      {
        speakerId: 'zia-marta',
        speakerNameIt: 'Zia Marta',
        mood: 'impatient',
        italianLine: 'Il vento ha rotto il mio segnavento! È troppo pesante!',
        englishTranslation: 'The wind broke my weather vane! It is too heavy!',
      },
      {
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'neutral',
        italianLine: 'Costruiamo un riparo leggero con gli ombrelli asciutti!',
        englishTranslation: "Let's build a light shelter with the dry umbrellas!",
      },
    ],
  },
  {
    id: 'comic-5-12',
    chapterId: 5,
    triggerShiftId: '5.12',
    kind: 'turn',
    titleIt: 'La Pozzanghera',
    titleEn: 'The Deep Puddle',
    panels: [
      {
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'impatient',
        italianLine: 'Guarda le mie scarpe: sono sporche di fango!',
        englishTranslation: 'Look at my shoes: they are dirty with mud!',
      },
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        italianLine: 'Tieni un paio di scarpe pulite e una tazza di latte caldo!',
        englishTranslation: 'Here is a clean pair of shoes and a cup of hot milk!',
      },
    ],
  },
  {
    id: 'comic-5-22',
    chapterId: 5,
    triggerShiftId: '5.22',
    kind: 'finale',
    titleIt: 'Doppio Arcobaleno',
    titleEn: 'Double Rainbow',
    panels: [
      {
        speakerId: 'zia-marta',
        speakerNameIt: 'Zia Marta',
        mood: 'happy',
        italianLine: 'Guarda il cielo: un doppio arcobaleno! Ecco il mio barometro!',
        englishTranslation: 'Look at the sky: a double rainbow! Here is my barometer!',
      },
      {
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'happy',
        italianLine: 'Finalmente è asciutto! Grazie al Banco Matto!',
        englishTranslation: 'Finally it is dry! Thanks to Banco Matto!',
      },
    ],
  },

  // Chapter 6 (6.1, 6.7, 6.13, 6.24)
  {
    id: 'comic-6-1',
    chapterId: 6,
    triggerShiftId: '6.1',
    kind: 'start',
    titleIt: 'Sul Molo del Porto',
    titleEn: 'Down at the Harbor',
    panels: [
      {
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'neutral',
        narratorIt: 'Al Molo del Porto…',
        narratorEn: 'On the Fishermen’s Promenade…',
        italianLine: 'Benvenuto al porto! Il mio pappagallo controlla ogni ordine!',
        englishTranslation: 'Welcome to the harbor! My parrot checks every order!',
      },
      {
        speakerId: 'la-professoressa-conti',
        speakerNameIt: 'La Professoressa Conti',
        mood: 'happy',
        italianLine: 'Attenzione al traghetto: chi ha fretta paga il doppio!',
        englishTranslation: 'Watch out for the ferry: travelers in a hurry pay double!',
      },
    ],
  },
  {
    id: 'comic-6-7',
    chapterId: 6,
    triggerShiftId: '6.7',
    kind: 'turn',
    titleIt: 'Il Ladro Verde',
    titleEn: 'The Green Thief',
    panels: [
      {
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'impatient',
        italianLine: 'Il pappagallo ha preso il fischietto della regata! È troppo alto!',
        englishTranslation: 'The parrot took the regatta whistle! It is too high up!',
      },
      {
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'happy',
        italianLine: 'Haha! Dagli un biscotto dolce e torna subito giù!',
        englishTranslation: 'Haha! Give him a sweet cookie and he comes right back down!',
      },
    ],
  },
  {
    id: 'comic-6-13',
    chapterId: 6,
    triggerShiftId: '6.13',
    kind: 'turn',
    titleIt: 'Nebbia sul Mare',
    titleEn: 'Sea Fog on the Pier',
    panels: [
      {
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'neutral',
        italianLine: 'Quanta nebbia! Il faro è lontano o vicino?',
        englishTranslation: 'So much fog! Is the lighthouse far or near?',
      },
      {
        speakerId: 'la-professoressa-conti',
        speakerNameIt: 'La Professoressa Conti',
        mood: 'neutral',
        italianLine: 'Ascolta bene le voci attraverso la nebbia del porto!',
        englishTranslation: 'Listen carefully to the voices through the harbor mist!',
      },
    ],
  },
  {
    id: 'comic-6-24',
    chapterId: 6,
    triggerShiftId: '6.24',
    kind: 'finale',
    titleIt: 'La Barca Banco Matto',
    titleEn: 'Christening the Boat',
    panels: [
      {
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'happy',
        italianLine: 'Vittoria! La mia barca si chiama “Il Banco Matto”! Tieni questa barchetta!',
        englishTranslation: 'Victory! My boat is named “Il Banco Matto”! Keep this carved boat!',
      },
      {
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'happy',
        italianLine: 'Evviva il Capitano e tutto il porto!',
        englishTranslation: 'Hurrah for the Captain and the whole harbor!',
      },
    ],
  },

  // Chapter 7 (7.1, 7.5, 7.13, 7.24)
  {
    id: 'comic-7-1',
    chapterId: 7,
    triggerShiftId: '7.1',
    kind: 'start',
    titleIt: 'Matrimonio in Emergenza',
    titleEn: 'Wedding Emergency',
    panels: [
      {
        speakerId: 'sofia-e-luca',
        speakerNameIt: 'Sofia & Luca',
        mood: 'impatient',
        narratorIt: 'Nel Giardino degli Ulivi…',
        narratorEn: 'In the Olive Grove Courtyard…',
        italianLine: 'Aiuto! Il nostro organizzatore è bloccato a Firenze sul treno!',
        englishTranslation: 'Help! Our wedding planner is stuck in Florence on the train!',
      },
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        italianLine: 'Non piangete! Tutto il paese vi aiuta davanti al Banco!',
        englishTranslation: 'Do not cry! The whole village will help you at the Banco!',
      },
    ],
  },
  {
    id: 'comic-7-5',
    chapterId: 7,
    triggerShiftId: '7.5',
    kind: 'turn',
    titleIt: 'Gli Anelli Perduti',
    titleEn: 'The Missing Rings',
    panels: [
      {
        speakerId: 'sofia-e-luca',
        speakerNameIt: 'Sofia & Luca',
        mood: 'impatient',
        italianLine: 'Dove sono gli anelli? Non troviamo la scatola bella!',
        englishTranslation: 'Where are the rings? We cannot find the pretty box!',
      },
      {
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'happy',
        italianLine: 'Guardate! Pippo era seduto proprio sopra la scatola!',
        englishTranslation: 'Look! Pippo was sitting right on top of the box!',
      },
    ],
  },
  {
    id: 'comic-7-13',
    chapterId: 7,
    triggerShiftId: '7.13',
    kind: 'turn',
    titleIt: 'Squadra di Cucina',
    titleEn: 'Kitchen Dream Team',
    panels: [
      {
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'happy',
        italianLine: 'Nonna Rosa! Facciamo insieme il pranzo degli sposi?',
        englishTranslation: 'Nonna Rosa! Shall we make the wedding lunch together?',
      },
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        italianLine: 'Sì! Con il tuo talento e la mia salsa non è difficile, è facile!',
        englishTranslation: 'Yes! With your talent and my sauce it is not difficult, it is easy!',
      },
    ],
  },
  {
    id: 'comic-7-24',
    chapterId: 7,
    triggerShiftId: '7.24',
    kind: 'finale',
    titleIt: 'Viva gli Sposi!',
    titleEn: 'Cheers to the Newlyweds!',
    panels: [
      {
        speakerId: 'sofia-e-luca',
        speakerNameIt: 'Sofia & Luca',
        mood: 'happy',
        italianLine: 'Grazie a tutto il paese! Siete la nostra famiglia!',
        englishTranslation: 'Thank you to the whole village! You are our family!',
      },
      {
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'happy',
        italianLine: 'Viva gli sposi! Ecco una ciotola d’argento per il tuo banco!',
        englishTranslation: 'Long live the newlyweds! Here is a silver confetti bowl for your stall!',
      },
    ],
  },

  // Chapter 8 (8.1, 8.5, 8.13, 8.24)
  {
    id: 'comic-8-1',
    chapterId: 8,
    triggerShiftId: '8.1',
    kind: 'start',
    titleIt: 'La Notte Bianca',
    titleEn: 'The All-Night Festival',
    panels: [
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        narratorIt: 'Mezzanotte in Piazza delle Stelle…',
        narratorEn: 'Midnight in Piazza delle Stelle…',
        italianLine: 'Tutti gli amici sono tornati per La Notte Bianca!',
        englishTranslation: 'All our friends are back for The All-Night Festival!',
      },
      {
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'happy',
        italianLine: 'Stasera festeggiamo fino all’alba sotto le stelle!',
        englishTranslation: 'Tonight we celebrate until dawn under the stars!',
      },
    ],
  },
  {
    id: 'comic-8-5',
    chapterId: 8,
    triggerShiftId: '8.5',
    kind: 'turn',
    titleIt: 'La Sfida dei Dolci',
    titleEn: 'The Dessert Stall-Off',
    panels: [
      {
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'happy',
        italianLine: 'Sfida amichevole! Il mio gelato contro i tuoi dolci del Banco!',
        englishTranslation: 'Friendly challenge! My gelato against your Banco sweets!',
      },
      {
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'happy',
        italianLine: 'Io voto per entrambi! Due gelati e due torte, presto!',
        englishTranslation: 'I vote for both! Two gelatos and two cakes, quick!',
      },
    ],
  },
  {
    id: 'comic-8-13',
    chapterId: 8,
    triggerShiftId: '8.13',
    kind: 'turn',
    titleIt: 'Concerto a Lume di Candela',
    titleEn: 'Candlelit Acoustic Concert',
    panels: [
      {
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'happy',
        italianLine: 'Spegniamo le luci per la musica sotto la torre!',
        englishTranslation: 'Let us dim the lights for music beneath the tower!',
      },
      {
        speakerId: 'la-professoressa-conti',
        speakerNameIt: 'La Professoressa Conti',
        mood: 'happy',
        italianLine: 'Nel buio ascoltiamo solo l’italiano: orecchie aperte!',
        englishTranslation: 'In the dark we listen only to Italian: ears open!',
      },
    ],
  },
  {
    id: 'comic-8-24',
    chapterId: 8,
    triggerShiftId: '8.24',
    kind: 'finale',
    titleIt: 'La Chiave d’Oro',
    titleEn: 'The Golden Key',
    panels: [
      {
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        narratorIt: 'Fuochi d’artificio sull’alba della piazza…',
        narratorEn: 'Fireworks above the square at sunrise…',
        italianLine: 'Sei il cuore del mercato! Ecco la Chiave d’Oro della Piazza!',
        englishTranslation: 'You are the heart of the market! Here is the Golden Key of the Piazza!',
      },
      {
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'happy',
        italianLine: 'Da oggi il Mercato Infinito è tuo, su ogni piazza!',
        englishTranslation: 'From today the Endless Market is yours, in every piazza!',
      },
    ],
  },
];

export const COMIC_BEATS_BY_ID: Record<string, ComicBeatSpec> = Object.fromEntries(
  COMIC_BEATS.map((b) => [b.id, b]),
);

export const COMIC_BEAT_BY_SHIFT_ID: Record<string, ComicBeatSpec> = Object.fromEntries(
  COMIC_BEATS.map((b) => [b.triggerShiftId, b]),
);

export function getComicsForChapter(chapterId: number): ComicBeatSpec[] {
  return COMIC_BEATS.filter((b) => b.chapterId === chapterId);
}
