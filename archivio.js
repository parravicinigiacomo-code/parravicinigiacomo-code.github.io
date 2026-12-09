// ============================================================================
// DATABASE PERSONALE — MODIFICA E AGGIUNGI I TUOI CONTENUTI QUI
// ============================================================================
// Colori disponibili (stile Kanal):
// "giallo", "ottanio", "rosso", "blu", "celeste", "lilla",
// "arancione", "arancio-chiaro", "ocra", "rosa", "grigio"
//
// Stili titolo disponibili:
// "italic-light"  -> corsivo fine (es. A truly immense journey)
// "bold-italic"   -> bold corsivo (es. Joshua Serafin)
// "thin-upright"  -> dritto sottile (es. Joëlle Tuerlinckx)
// "heavy-caps"    -> maiuscolo massiccio (es. MANON DE BOER)
// ============================================================================

const SITE_CONFIG = {
  nome: "GIACOMO PARRAVICINI",
  sottotitolo: "Architettura, Ingegneria Edile, Viaggi & Esperimenti Digitali",
  email: "tuaemail@esempio.com",
  citta: "Como / Bruxelles"
};

const ARCHIVIO = [
  {
    id: "rigenerazione-urbana-abattoir",
    layout: "hero",               // "hero" (fascia grande) oppure "compact" (fascia sottile)
    colore: "giallo",
    stileTitolo: "italic-light",
    data: "12.2026",
    anno: "2026",
    tipo: "Progetto Uni",         // Progetto Uni | Personale | Viaggio | Codice / App | Making | Idea / WIP
    tema: "Architettura",         // Architettura | Ingegneria | Fotografia | Digitale | Outdoor
    titolo: "Blue-Green Corridors",
    sottotitolo: "RIGENERAZIONE URBANA — ABATTOIR & EDMOND MACHTENSLAAN, BRUXELLES",
    didascaliaCopertina: "Master in Architecture & Engineering — ULB Brussels, 2026",
    stato: "Completato",
    luogo: "Bruxelles, BE",
    strumenti: "Rhino, Grasshopper, QGIS, Illustrator, InDesign",
    copertina: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=80",
    abstract: "Proposta di rigenerazione urbana per il quartiere dell'Abattoir a Bruxelles: un sistema continuo di corridoi blu-verdi, serre invernali e spazi produttivi comunitari per riconnettere il tessuto residenziale al canale.",
    testo: [
      "Il progetto parte dall'analisi delle fratture infrastrutturali lungo la Chaussée de Ninove e il sito dell'Abattoir. L'obiettivo è trasformare le aree residuali in un'infrastruttura ecologica attiva.",
      "Attraverso un sistema modulare di vasche di fitodepurazione, giardini d'inverno e spazi per l'agricoltura urbana acquaponica, l'intervento combina gestione delle acque meteoriche e nuovi spazi pubblici di quartiere."
    ],
    galleria: [
      { url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1400&q=80", caption: "Vista masterplan e relazioni con il tessuto urbano" },
      { url: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1400&q=80", caption: "Sezione ambientale e gestione delle acque" },
      { url: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1400&q=80", caption: "Spazi pubblici e serra comunitaria" }
    ],
    downloads: [
      { titolo: "Booklet Completo — Blue-Green Corridors", data: "12.2026", peso: "18.4 MB", url: "#" },
      { titolo: "Tavole Tecniche A1 (PDF)", data: "12.2026", peso: "9.2 MB", url: "#" }
    ]
  },

  {
    id: "archifocus-pomodoro",
    layout: "compact",
    colore: "ottanio",
    stileTitolo: "thin-upright",
    data: "10.2026",
    anno: "2026",
    tipo: "Codice / App",
    tema: "Digitale",
    titolo: "ArchiFocus — Pomodoro Tower Builder",
    sottotitolo: "PROTOTIPO APP FLUTTER / DART",
    stato: "WIP — 70%",
    luogo: "Bruxelles",
    strumenti: "Flutter, Dart, Pixel Art",
    copertina: "",
    abstract: "Un timer Pomodoro che trasforma ogni sessione di studio completata in un piano aggiuntivo di una torre architettonica in pixel art.",
    testo: [
      "Nato per testare Flutter e rendere meno meccaniche le lunghe sessioni di studio e modellazione. Ogni blocco da 25 minuti genera un modulo strutturale diverso; se interrompi la sessione, il cantiere resta in sospeso.",
      "Attualmente funzionante in versione desktop/mobile locale; prossimo passo: salvare l'intero skyline settimanale."
    ],
    galleria: [],
    downloads: []
  },

  {
    id: "rotterdam-architettura-foto",
    layout: "hero",
    colore: "celeste",
    stileTitolo: "bold-italic",
    data: "10.2026",
    anno: "2026",
    tipo: "Viaggio",
    tema: "Fotografia",
    titolo: "Rotterdam",
    sottotitolo: "ARCHITETTURA, INFRASTRUTTURE & DETTAGLI URBANI — 4 GIORNI",
    didascaliaCopertina: "Archivio fotografico personale — Ottobre 2026",
    stato: "Archivio aperto",
    luogo: "Rotterdam, NL",
    strumenti: "Lightroom Custom Preset",
    copertina: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&q=80",
    abstract: "Raccolta fotografica senza tagli né limiti di carosello: dalla Kunsthal di OMA ai dettagli strutturali in acciaio e calcestruzzo lungo la Mosa.",
    testo: [
      "Qui raccolgo tutte le foto che non entrano mai in un post: sequenze di facciate, giunti metallici, riflessi sul porto e scale urbane fuori misura.",
      "Presto queste stesse foto compariranno automaticamente sul Mappamondo 3D con le coordinate esatte di scatto."
    ],
    galleria: [
      { url: "https://images.unsplash.com/photo-1519999482648-25049ddd37b1?w=1400&q=80", caption: "Dettaglio facciata e geometrie" },
      { url: "https://images.unsplash.com/photo-1479839672679-a46483c0e7c8?w=1400&q=80", caption: "Prospettiva urbana" },
      { url: "https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=1400&q=80", caption: "Luce radente su calcestruzzo" },
      { url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1400&q=80", caption: "Interni e luce naturale" }
    ],
    downloads: []
  },

  {
    id: "villa-la-roche-daylighting",
    layout: "hero",
    colore: "arancione",
    stileTitolo: "heavy-caps",
    data: "12.2026",
    anno: "2026",
    tipo: "Progetto Uni",
    tema: "Ingegneria",
    titolo: "VILLA LA ROCHE",
    sottotitolo: "DAYLIGHTING, GLARE & RADIANCE SIMULATIONS",
    didascaliaCopertina: "Building Physics — ClimateStudio Analysis",
    stato: "Completato",
    luogo: "Parigi / Bruxelles",
    strumenti: "Rhino, ClimateStudio, Radiance, HTML/CSS",
    copertina: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80",
    abstract: "Analisi quantitativa della luce naturale, dell'abbagliamento e della radiazione solare negli interni di Villa La Roche di Le Corbusier.",
    testo: [
      "Lo studio verifica come le celebri finestre a nastro e i lucernari della galleria modulino l'illuminamento durante i solstizi e gli equinozi.",
      "I risultati sono stati raccolti in un booklet interattivo e in un report PDF scaricabile qui sotto."
    ],
    galleria: [],
    downloads: [
      { titolo: "Report Daylighting — Villa La Roche", data: "12.2026", peso: "11.6 MB", url: "#" }
    ]
  },

  {
    id: "strutture-modulari-alluminio",
    layout: "compact",
    colore: "rosso",
    stileTitolo: "thin-upright",
    data: "WIP — 12.2026",
    anno: "2026",
    tipo: "Idea / WIP",
    tema: "Ingegneria",
    titolo: "Sistema modulare circolare con aste in alluminio da 2.40 m",
    sottotitolo: "APPUNTO PROGETTUALE",
    stato: "Idea grezza — 30%",
    luogo: "Quaderno",
    strumenti: "Schizzi, Grasshopper",
    copertina: "",
    abstract: "Studio di un sistema costruttivo smontabile basato su un'unica lunghezza di asta (2.40 m), nodi standardizzati e membrane intercambiabili per palchi temporanei e stand.",
    testo: [
      "L'obiettivo è azzerare gli sfridi e permettere il rimontaggio in configurazioni diverse (palco, zona chill, stand food) usando sempre gli stessi componenti a catalogo."
    ],
    galleria: [],
    downloads: []
  },

  {
    id: "keychain-fablab-dxf",
    layout: "compact",
    colore: "grigio",
    stileTitolo: "thin-upright",
    data: "12.2026",
    anno: "2026",
    tipo: "Making",
    tema: "Digitale",
    titolo: "Portachiavi custom in plexiglass — Taglio Laser FabLab",
    sottotitolo: "FABBRICAZIONE DIGITALE",
    stato: "Completato",
    luogo: "FabLab Bruxelles",
    strumenti: "AutoCAD, DXF, CNC Laser",
    copertina: "",
    abstract: "Serie di piccoli oggetti grafici disegnati in vettoriale DXF e tagliati/incisi al laser su plexiglass come regali personalizzati.",
    testo: [
      "Esperimenti di tolleranze, incisione raster vs. vettoriale e pulizia dei bordi su diversi spessori di PMMA."
    ],
    galleria: [],
    downloads: []
  }
];

const CV_DATA = {
  intro: "Studente di Ingegneria Edile-Architettura al Politecnico di Milano (attualmente in Erasmus+ all'ULB di Bruxelles). Unisco progettazione architettonica, fisica tecnica, BIM e sviluppo di piccoli tool digitali per automatizzare il lavoro.",
  sezioni: [
    {
      titolo: "Formazione",
      righe: [
        { sinistra: "2026 — 2027", destra: "Erasmus+ Exchange — Master in Architecture & Engineering, Université libre de Bruxelles (ULB)" },
        { sinistra: "2023 — oggi", destra: "Laurea in Ingegneria Edile-Architettura — Politecnico di Milano (Polo di Lecco)" }
      ]
    },
    {
      titolo: "Software & Strumenti",
      righe: [
        { sinistra: "BIM & CAD", destra: "Autodesk Revit, Dynamo, AutoCAD, Rhinoceros 3D, Grasshopper" },
        { sinistra: "Analisi & GIS", destra: "ClimateStudio, QGIS, Agisoft Metashape" },
        { sinistra: "Grafica & Video", destra: "Illustrator, InDesign, Lightroom, Premiere Pro, Twinmotion" },
        { sinistra: "Codice", destra: "Python, HTML/CSS/JavaScript, Flutter/Dart" }
      ]
    },
    {
      titolo: "Esperienze",
      righe: [
        { sinistra: "Stagionale", destra: "Istruttore parco avventura & supporto contenuti video — Jungle Raider Park" }
      ]
    },
    {
      titolo: "Lingue",
      righe: [
        { sinistra: "Italiano", destra: "Madrelingua" },
        { sinistra: "Inglese", destra: "Professionale / Accademico" },
        { sinistra: "Francese", destra: "Base" }
      ]
    }
  ],
  pdfUrl: "#",
  pdfData: "12.2026",
  pdfPeso: "1.2 MB"
};
