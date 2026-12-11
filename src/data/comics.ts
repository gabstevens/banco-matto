import type { PortraitMood } from './cast';

export interface ComicPanelSpec {
  id: string;
  speakerId: string;
  speakerNameIt: string;
  mood: PortraitMood;
  solo?: boolean;
  listenerId?: string;
  listenerMood?: PortraitMood;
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
  stageCast?: [string, string?];
  panels: ComicPanelSpec[];
}

export interface PanelStageSlot {
  characterId: string;
  mood: PortraitMood;
  isSpeaking: boolean;
  side: 'left' | 'right' | 'center';
}

export function resolvePanelStage(
  beat: ComicBeatSpec,
  panelIndex: number,
): PanelStageSlot[] {
  const panel = beat.panels[panelIndex];
  if (!panel) return [];
  if (panel.solo) {
    return [
      {
        characterId: panel.speakerId,
        mood: panel.mood,
        isSpeaking: true,
        side: 'center',
      },
    ];
  }

  let leftId: string | undefined;
  let rightId: string | undefined;

  if (beat.stageCast && beat.stageCast.length > 0) {
    leftId = beat.stageCast[0];
    rightId = beat.stageCast[1];
  } else {
    const distinct: string[] = [];
    for (const p of beat.panels) {
      if (!distinct.includes(p.speakerId)) {
        distinct.push(p.speakerId);
        if (distinct.length === 2) break;
      }
      if (p.listenerId && !distinct.includes(p.listenerId)) {
        distinct.push(p.listenerId);
        if (distinct.length === 2) break;
      }
    }
    leftId = distinct[0];
    rightId = distinct[1];
  }

  if (!leftId) {
    leftId = panel.speakerId;
  }

  const validListener =
    panel.listenerId && panel.listenerId !== panel.speakerId
      ? panel.listenerId
      : undefined;

  if (!rightId) {
    rightId = validListener && validListener !== leftId ? validListener : undefined;
  }

  if (!rightId) {
    return [
      {
        characterId: panel.speakerId,
        mood: panel.mood,
        isSpeaking: true,
        side: 'center',
      },
    ];
  }

  if (panel.speakerId !== leftId && panel.speakerId !== rightId) {
    leftId = panel.speakerId;
    rightId = validListener ?? rightId;
  }

  if (validListener) {
    if (panel.speakerId === leftId && validListener !== rightId) {
      rightId = validListener;
    } else if (panel.speakerId === rightId && validListener !== leftId) {
      leftId = validListener;
    }
  }

  const listenerMood = panel.listenerMood ?? 'neutral';
  const speakerOnLeft = panel.speakerId === leftId;

  return [
    {
      characterId: leftId,
      mood: speakerOnLeft ? panel.mood : listenerMood,
      isSpeaking: speakerOnLeft,
      side: 'left',
    },
    {
      characterId: rightId,
      mood: speakerOnLeft ? listenerMood : panel.mood,
      isSpeaking: !speakerOnLeft,
      side: 'right',
    },
  ];
}

export function buildComicAudioSrc(
  beatId: string,
  panelId: string,
  part: 'narrator' | 'line',
  slow = false,
): string {
  return `/audio/comics/${beatId}_${panelId}_${part}${slow ? '_slow' : ''}.mp3`;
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
    stageCast: ['nonna-rosa', 'marco-il-postino'],
    panels: [
      {
        id: 'p1',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'impatient',
        solo: true,
        narratorIt: 'Mattina in Piazza del Sole…',
        narratorEn: 'Morning in Piazza del Sole…',
        italianLine: 'Un banco nuovo? Hmm… vediamo se sai fare un buon caffè!',
        englishTranslation:
          "A new stall? Hmm… let's see if you know how to make a good coffee!",
      },
      {
        id: 'p2',
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'neutral',
        listenerMood: 'neutral',
        italianLine:
          'Buongiorno! Che profumo! Ho fame… pane, acqua e un caffè per iniziare, per favore!',
        englishTranslation:
          "Good morning! What a lovely aroma! I'm hungry… bread, water, and a coffee to start, please!",
      },
      {
        id: 'p3',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        listenerMood: 'happy',
        italianLine:
          'Ascolta bene i clienti e prepara i pacchi: la piazza si sta svegliando!',
        englishTranslation:
          'Listen carefully to the customers and wrap the parcels: the square is waking up!',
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
    stageCast: ['la-sindaca-bernardi', 'nonna-rosa'],
    panels: [
      {
        id: 'p1',
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'impatient',
        listenerMood: 'neutral',
        narratorIt: 'Arriva la Sindaca di corsa…',
        narratorEn: 'The Mayor rushes over…',
        italianLine:
          'Emergenza in comune! Voglio una mela rossa e un grande tavolo, subito!',
        englishTranslation:
          'Emergency at town hall! I want a red apple and a big table, right now!',
      },
      {
        id: 'p2',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        listenerMood: 'impatient',
        italianLine: 'Calma, Sindaca! Ecco i timbri dei colori e delle misure a destra.',
        englishTranslation:
          'Easy, Mayor! Here are the color and size stamps on the right.',
      },
      {
        id: 'p3',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        listenerMood: 'happy',
        italianLine:
          'E abbiamo liberato un secondo posto sul banco: ora puoi preparare due ordini!',
        englishTranslation:
          'And we cleared a second spot on the counter: now you can prepare two orders!',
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
    stageCast: ['nonna-rosa', 'marco-il-postino'],
    panels: [
      {
        id: 'p1',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        listenerMood: 'happy',
        narratorIt: 'Suonano le campane di mezzogiorno…',
        narratorEn: 'The noon bells chime across the square…',
        italianLine: 'Bravissimo! Il tuo caffè è perfetto e tutta la piazza sorride!',
        englishTranslation:
          'Well done! Your coffee is perfect and the whole square is smiling!',
      },
      {
        id: 'p2',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        listenerMood: 'happy',
        italianLine:
          'Ecco la campanella del mattino: adesso sei davvero parte di Piazza del Sole!',
        englishTranslation:
          'Here is the morning bell: now you are truly part of Piazza del Sole!',
      },
      {
        id: 'p3',
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'happy',
        listenerMood: 'happy',
        italianLine:
          'Evviva! Ho già portato lettere ovunque: tutti parlano del Banco Matto!',
        englishTranslation:
          "Hooray! I've already delivered letters everywhere: everyone is talking about Banco Matto!",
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
    stageCast: ['capitana-tonia', 'beppe-e-pippo'],
    panels: [
      {
        id: 'p1',
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'impatient',
        solo: true,
        narratorIt: 'Fuori dal paese, sul Prato del Tendone…',
        narratorEn: 'Outside town, on the Big-Top Meadow…',
        italianLine:
          'Aiuto! Siamo arrivati adesso e abbiamo perso tutto prima dello spettacolo!',
        englishTranslation:
          'Help! We just arrived and lost everything before the show!',
      },
      {
        id: 'p2',
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'happy',
        listenerMood: 'impatient',
        italianLine:
          'Niente paura, Capitana! Pippo e io conosciamo il miglior banco del paese!',
        englishTranslation:
          'No fear, Captain! Pippo and I know the best stall in town!',
      },
      {
        id: 'p3',
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'neutral',
        listenerMood: 'happy',
        italianLine:
          'Davvero? Allora presto: i miei artisti hanno bisogno di tutto, blu e freddo compreso!',
        englishTranslation:
          'Really? Then quick: my performers need everything, blue and cold included!',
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
    stageCast: ['capitana-tonia', 'la-sindaca-bernardi'],
    panels: [
      {
        id: 'p1',
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'impatient',
        listenerMood: 'neutral',
        narratorIt: 'Un vento forte soffia tra i tendoni…',
        narratorEn: 'A strong gust sweeps across the tents…',
        italianLine: 'Oh no! Il vento ha rotto metà degli oggetti del circo!',
        englishTranslation: 'Oh no! The wind broke half the circus gear!',
      },
      {
        id: 'p2',
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'impatient',
        listenerMood: 'impatient',
        italianLine: 'Niente panico! Controllo subito la lista delle emergenze!',
        englishTranslation: "Don't panic! I'm checking the emergency list right away!",
      },
      {
        id: 'p3',
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'happy',
        listenerMood: 'neutral',
        italianLine: 'Ordiniamo tutto nuovo al Banco Matto prima delle prove di stasera!',
        englishTranslation:
          "Let's order everything new at Banco Matto before tonight's rehearsal!",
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
    stageCast: ['capitana-tonia', 'nonna-rosa'],
    panels: [
      {
        id: 'p1',
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'impatient',
        listenerMood: 'neutral',
        narratorIt: 'Dopo ore di prove acrobatiche…',
        narratorEn: 'After hours of acrobatic rehearsals…',
        italianLine:
          'I miei acrobati sono stanchi! Gridano solo: voglio dormire, voglio mangiare!',
        englishTranslation:
          'My acrobats are exhausted! They only shout: I want to sleep, I want to eat!',
      },
      {
        id: 'p2',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        listenerMood: 'neutral',
        italianLine: 'Ho l’idea giusta: ecco i Buoni Azione del mercato!',
        englishTranslation: "I have just the idea: here are the market's Action Tickets!",
      },
      {
        id: 'p3',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        listenerMood: 'happy',
        italianLine:
          'Un biglietto solo, veloce e senza numeri né colori: basta impacchettarlo e consegnarlo!',
        englishTranslation:
          'One single ticket, fast and with no numbers or colors: just wrap it up and hand it over!',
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
    stageCast: ['capitana-tonia', 'beppe-e-pippo'],
    panels: [
      {
        id: 'p1',
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'happy',
        listenerMood: 'happy',
        narratorIt: 'Sotto le luci del tendone, gli applausi esplodono…',
        narratorEn: 'Under the big-top lights, applause erupts…',
        italianLine: 'Che trionfo! Lo spettacolo è stato magico grazie al tuo Banco!',
        englishTranslation: 'What a triumph! The show was magical thanks to your Banco!',
      },
      {
        id: 'p2',
        speakerId: 'capitana-tonia',
        speakerNameIt: 'Capitana Tonia',
        mood: 'happy',
        listenerMood: 'happy',
        italianLine: 'Tieni questo birillo da giocoliere come ricordo del nostro circo!',
        englishTranslation: 'Keep this juggling pin as a souvenir of our circus!',
      },
      {
        id: 'p3',
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'happy',
        listenerMood: 'happy',
        italianLine: 'Bravo! Senti? Anche Pippo abbaia e applaude!',
        englishTranslation: 'Bravo! Hear that? Even Pippo is barking and applauding!',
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
        id: 'p1',
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'neutral',
        narratorIt: 'Al Piazzale della Stazione…',
        narratorEn: 'At the Old Railway Square…',
        italianLine: 'Buongiorno. Cerco un vecchio libro e una valigia nera.',
        englishTranslation: 'Good morning. I am looking for an old book and a black suitcase.',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'neutral',
        italianLine: 'Oggi vorrei due cose insieme: una vecchia chiave e una tazza!',
        englishTranslation: 'Today I would like two things together: an old key and a cup!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'impatient',
        italianLine: 'Piove! La porta della stazione è aperta o chiusa?',
        englishTranslation: 'It is raining! Is the station door open or closed?',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'elena-la-viaggiatrice',
        speakerNameIt: 'Elena la Viaggiatrice',
        mood: 'happy',
        italianLine: 'Scrivo la guida più famosa d’Italia: il tuo Banco è al primo posto!',
        englishTranslation: 'I write the most famous guidebook in Italy: your Banco is in first place!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'impatient',
        narratorIt: 'Alla Terrazza della Sagra…',
        narratorEn: 'On the Hilltop Feast Terrace…',
        italianLine: 'Disastro! Il mio quaderno di cucina è caduto nella fontana!',
        englishTranslation: 'Disaster! My recipe notebook fell into the fountain!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'impatient',
        italianLine: 'La mia ricetta è segreta! Non la dico a nessuno!',
        englishTranslation: 'My recipe is secret! I am not telling it to anyone!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'impatient',
        italianLine: 'Scusa! Pippo ha saltato sul tavolo delle torte!',
        englishTranslation: 'Sorry! Pippo jumped onto the cake table!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'happy',
        italianLine: 'La sagra è un successo! Il mio nuovo piatto si chiama Banco Matto!',
        englishTranslation: 'The feast is a hit! My new dish is named Banco Matto!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'zia-marta',
        speakerNameIt: 'Zia Marta',
        mood: 'happy',
        narratorIt: 'Sotto il Portico Vecchio…',
        narratorEn: 'Under the Old Stone Portico…',
        italianLine: 'Oggi niente pioggia! Garantisco solo sole caldo!',
        englishTranslation: 'No rain today! I guarantee only warm sunshine!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'zia-marta',
        speakerNameIt: 'Zia Marta',
        mood: 'impatient',
        italianLine: 'Il vento ha rotto il mio segnavento! È troppo pesante!',
        englishTranslation: 'The wind broke my weather vane! It is too heavy!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'marco-il-postino',
        speakerNameIt: 'Marco il Postino',
        mood: 'impatient',
        italianLine: 'Guarda le mie scarpe: sono sporche di fango!',
        englishTranslation: 'Look at my shoes: they are dirty with mud!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'zia-marta',
        speakerNameIt: 'Zia Marta',
        mood: 'happy',
        italianLine: 'Guarda il cielo: un doppio arcobaleno! Ecco il mio barometro!',
        englishTranslation: 'Look at the sky: a double rainbow! Here is my barometer!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'neutral',
        narratorIt: 'Al Molo del Porto…',
        narratorEn: 'On the Fishermen’s Promenade…',
        italianLine: 'Benvenuto al porto! Il mio pappagallo controlla ogni ordine!',
        englishTranslation: 'Welcome to the harbor! My parrot checks every order!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'la-sindaca-bernardi',
        speakerNameIt: 'La Sindaca Bernardi',
        mood: 'impatient',
        italianLine: 'Il pappagallo ha preso il fischietto della regata! È troppo alto!',
        englishTranslation: 'The parrot took the regatta whistle! It is too high up!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'neutral',
        italianLine: 'Quanta nebbia! Il faro è lontano o vicino?',
        englishTranslation: 'So much fog! Is the lighthouse far or near?',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'capitan-salvo',
        speakerNameIt: 'Capitan Salvo',
        mood: 'happy',
        italianLine: 'Vittoria! La mia barca si chiama “Il Banco Matto”! Tieni questa barchetta!',
        englishTranslation: 'Victory! My boat is named “Il Banco Matto”! Keep this carved boat!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'sofia-e-luca',
        speakerNameIt: 'Sofia & Luca',
        mood: 'impatient',
        narratorIt: 'Nel Giardino degli Ulivi…',
        narratorEn: 'In the Olive Grove Courtyard…',
        italianLine: 'Aiuto! Il nostro organizzatore è bloccato a Firenze sul treno!',
        englishTranslation: 'Help! Our wedding planner is stuck in Florence on the train!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'sofia-e-luca',
        speakerNameIt: 'Sofia & Luca',
        mood: 'impatient',
        italianLine: 'Dove sono gli anelli? Non troviamo la scatola bella!',
        englishTranslation: 'Where are the rings? We cannot find the pretty box!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'happy',
        italianLine: 'Nonna Rosa! Facciamo insieme il pranzo degli sposi?',
        englishTranslation: 'Nonna Rosa! Shall we make the wedding lunch together?',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'sofia-e-luca',
        speakerNameIt: 'Sofia & Luca',
        mood: 'happy',
        italianLine: 'Grazie a tutto il paese! Siete la nostra famiglia!',
        englishTranslation: 'Thank you to the whole village! You are our family!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        narratorIt: 'Mezzanotte in Piazza delle Stelle…',
        narratorEn: 'Midnight in Piazza delle Stelle…',
        italianLine: 'Tutti gli amici sono tornati per La Notte Bianca!',
        englishTranslation: 'All our friends are back for The All-Night Festival!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'chef-lorenza',
        speakerNameIt: 'Chef Lorenza',
        mood: 'happy',
        italianLine: 'Sfida amichevole! Il mio gelato contro i tuoi dolci del Banco!',
        englishTranslation: 'Friendly challenge! My gelato against your Banco sweets!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'beppe-e-pippo',
        speakerNameIt: 'Beppe & Pippo',
        mood: 'happy',
        italianLine: 'Spegniamo le luci per la musica sotto la torre!',
        englishTranslation: 'Let us dim the lights for music beneath the tower!',
      },
      {
        id: 'p2',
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
        id: 'p1',
        speakerId: 'nonna-rosa',
        speakerNameIt: 'Nonna Rosa',
        mood: 'happy',
        narratorIt: 'Fuochi d’artificio sull’alba della piazza…',
        narratorEn: 'Fireworks above the square at sunrise…',
        italianLine: 'Sei il cuore del mercato! Ecco la Chiave d’Oro della Piazza!',
        englishTranslation: 'You are the heart of the market! Here is the Golden Key of the Piazza!',
      },
      {
        id: 'p2',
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
