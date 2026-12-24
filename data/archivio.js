// Fallback locale (i dati live sono serviti da Cloudflare R2: https://media.giacomoparravicini.com/data/archivio.js)
var SITE_CONFIG = {
  "nome": "Giacomo Parravicini",
  "email": "giacomoparravicini@gmail.com",
  "citta": "Como",
  "heroEyebrow": "BY GIACOMO PARRAVICINI - ARCHIVE",
  "footerLeft": "© 2026 Giacomo Parravicini",
  "footerRight": "GIP-ARC - Archive",
  "navLabels": {
    "archivio": "Archivio",
    "wip": "WIP",
    "portfolio": "Portfolio",
    "cv": "CV / Info",
    "progetti": "Progetti",
    "viaggi": "Viaggi",
    "making": "Making",
    "coding": "Coding"
  },
  "intro_it": "Archivio aperto di progetti universitari, sperimentazioni digitali, appunti work-in-progress e fotografie di viaggio senza limiti di formato. Obbiettivo: lavagna pubblica di progetti finiti o lasciati a metà, senza aspettative o pretese.",
  "intro_en": "Open personal archive of university architecture projects, digital experiments, work-in-progress notes, and uncropped travel photography.",
  "featuredId": "amsterdam-rr8l",
  "featuredLabel": "In evidenza",
  "featuredColor": "bianco",
  "featuredLayout": "fullbleed",
  "featuredTitleStyle": "heavy-caps",
  "featuredCoverRatio": "",
  "featuredHeight": 450,
  "featuredShowAbstract": true,
  "cvAttivo": false,
  "portfolioIds": [],
  "categories": [
    {
      "key": "progetti",
      "label": "Progetti",
      "subtypes": [
        "Universitario",
        "Personale",
        "Professionale",
        "Concorso"
      ]
    },
    {
      "key": "viaggi",
      "label": "Viaggi",
      "subtypes": [
        "Architettura",
        "Culturale",
        "Outdoor",
        "Universitario",
        "Vacanza",
        "Professionale"
      ]
    },
    {
      "key": "making",
      "label": "Making",
      "subtypes": [
        "Laser CNC",
        "Stampa 3D",
        "Elettronica",
        "Modellistica",
        "Meccanica",
        "Bricolage",
        "Prototipazione"
      ]
    },
    {
      "key": "coding",
      "label": "Coding",
      "subtypes": [
        "App Mobile",
        "Software",
        "Web",
        "Automazione",
        "Plugin CAD",
        "Interfacce",
        "AI e Dati"
      ]
    }
  ],
  "suggestedTags": [
    "Architettura",
    "ULB",
    "PoliMi",
    "Erasmus",
    "BIM",
    "Parametrico",
    "FabLab",
    "Python"
  ],
  "geko": {
    "enabled": true,
    "thoughtsEnabled": true,
    "defaultMood": "curioso",
    "customVectors": [],
    "thoughts": [
      {
        "type": "vector",
        "value": "sun",
        "anim": "native"
      },
      {
        "type": "text",
        "value": "Ops, era dritto questo?"
      },
      {
        "type": "vector",
        "value": "compass",
        "anim": "native"
      },
      {
        "type": "vector",
        "value": "ruler",
        "anim": "native"
      },
      {
        "type": "text",
        "value": "Scala 1:100 o 1:50?"
      },
      {
        "type": "vector",
        "value": "bolt",
        "anim": "native"
      },
      {
        "type": "vector",
        "value": "bulb",
        "anim": "native"
      },
      {
        "type": "text",
        "value": "Sposto tutto io!"
      },
      {
        "type": "vector",
        "value": "cube",
        "anim": "native"
      },
      {
        "type": "vector",
        "value": "blueprint",
        "anim": "native"
      },
      {
        "type": "vector",
        "value": "coffee",
        "anim": "native"
      },
      {
        "type": "text",
        "value": "Render al 99%..."
      },
      {
        "type": "vector",
        "value": "spark",
        "anim": "native"
      },
      {
        "type": "text",
        "value": "Ciao a tutti, benvenuti"
      },
      {
        "type": "text",
        "value": "Voglia di fare casino"
      },
      {
        "type": "text",
        "value": "Vai in Erasmus!"
      }
    ]
  },
  "portfolioAttivo": true,
  "cantiere": {
    "global": false,
    "title": "Sito in cantiere.",
    "message": "Sto aggiornando l'archivio, riorganizzando i progetti e preparando nuovi contenuti.",
    "eta": "non lo so, dipende dalla sessione",
    "sections": {
      "archivio": "active",
      "progetti": "active",
      "viaggi": "active",
      "making": "active",
      "coding": "cantiere",
      "wip": "active",
      "portfolio": "cantiere",
      "cv": "cantiere",
      "mappamondo": "active",
      "hello": "active"
    }
  },
  "portfolio": {
    "attivo": true,
    "titolo": "Portfolio - Architettura & Ingegneria",
    "sottotitolo": "Selezione curata di elaborati e progetti",
    "anno": "2026",
    "sourceType": "pdf",
    "pdfUrl": "",
    "pdfPeso": "",
    "pdfPagesCount": 0,
    "allowDownload": true,
    "pages": []
  }
};

var CV_DATA = {
  "intro_it": "Studente di Ingegneria Edile-Architettura al Politecnico di Milano (Erasmus+ all'ULB di Bruxelles). Unisco progettazione architettonica, fisica tecnica, BIM e sviluppo di tool digitali per automatizzare il lavoro.",
  "intro_en": "Building Engineering & Architecture student at Politecnico di Milano (Erasmus+ exchange at ULB Brussels). Combining architectural design, building physics, BIM workflows, and custom digital tools.",
  "sezioni": [
    {
      "titolo_it": "Formazione",
      "titolo_en": "Education",
      "righe": [
        {
          "sinistra": "2026 - 2027",
          "destra_it": "Erasmus+ Exchange - Master in Architecture & Engineering, Université libre de Bruxelles (ULB)",
          "destra_en": "Erasmus+ Exchange - MSc in Architecture & Engineering, Université libre de Bruxelles (ULB)"
        },
        {
          "sinistra": "2023 - oggi",
          "destra_it": "Laurea in Ingegneria Edile-Architettura - Politecnico di Milano (Polo di Lecco)",
          "destra_en": "BSc/MSc in Building Engineering & Architecture - Politecnico di Milano (Lecco Campus)"
        }
      ]
    },
    {
      "titolo_it": "Software & Strumenti",
      "titolo_en": "Software & Tools",
      "righe": [
        {
          "sinistra": "BIM & CAD",
          "destra_it": "Autodesk Revit, Dynamo, AutoCAD, Rhinoceros 3D, Grasshopper"
        },
        {
          "sinistra": "Analisi & GIS",
          "destra_it": "ClimateStudio, QGIS, Agisoft Metashape"
        },
        {
          "sinistra": "Grafica & Video",
          "destra_it": "Illustrator, InDesign, Lightroom, Premiere Pro, Twinmotion"
        },
        {
          "sinistra": "Codice",
          "destra_it": "Python, HTML/CSS/JavaScript, Flutter/Dart"
        }
      ]
    },
    {
      "titolo_it": "Esperienze",
      "titolo_en": "Experience",
      "righe": [
        {
          "sinistra": "Stagionale",
          "destra_it": "Istruttore parco avventura & supporto contenuti video - Jungle Raider Park",
          "destra_en": "Adventure park instructor & promo video support - Jungle Raider Park"
        }
      ]
    },
    {
      "titolo_it": "Lingue",
      "titolo_en": "Languages",
      "righe": [
        {
          "sinistra": "Italiano",
          "destra_it": "Madrelingua",
          "destra_en": "Native"
        },
        {
          "sinistra": "Inglese",
          "destra_it": "Professionale / Accademico",
          "destra_en": "Professional / Academic"
        },
        {
          "sinistra": "Francese",
          "destra_it": "Base",
          "destra_en": "Basic"
        }
      ]
    }
  ],
  "pdfUrl": "",
  "pdfData": "12.2026",
  "pdfPeso": "PDF"
};

var ARCHIVIO = [
  {
    "id": "brugge-3o09",
    "bozza": false,
    "titolo": "Brugge",
    "nonTradurreTitolo": false,
    "sottotitolo": "in compagnia",
    "data": "09.2026",
    "anno": "2026",
    "stato": "Completato",
    "categoria": "Viaggi",
    "sottotipo": "Architettura",
    "tipo": "Architettura",
    "tema": "Svago",
    "luogo": "Brugge",
    "strumenti": "",
    "committente": "",
    "collaboratori": "",
    "attrezzatura": "",
    "durata": "in giornata",
    "materiali": "",
    "macchine": "",
    "stack": "",
    "piattaforma": "",
    "repoUrl": "",
    "layout": "fullbleed",
    "contrastoFoto": "light",
    "colore": "grigio",
    "stileTitolo": "heavy-caps",
    "animazione": "breathe",
    "ritmoAnimazione": "auto",
    "animaInDettaglio": false,
    "altezzaFascia": 760,
    "scalaTitolo": 0.9,
    "dimCopertina": 220,
    "formatoCopertina": "auto",
    "stileGalleria": "cover",
    "copertina": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/cover-img_20260920_115839-rlzj.jpg",
    "didascaliaCopertina": "",
    "abstract": "Primo mese a Bruxelles: appena arrivato a settembre ho trovato subito belle persone, con tanta voglia di conoscersi, passare del tempo insieme, ridere, scherzare e prendersi una boccata d'aria fresca in una tiepida giornata di sole.",
    "testoHtml": "Partiti la mattina tutti insieme da Bruxelles-Central, abbiamo preso il treno e dopo neanche un'ora di viaggio siamo arrivati a Bruges, che ci ha accolto con il clima perfetto per perdersi tra le vie storiche e scoprire scorci quasi fiabeschi. 🧙‍♂️",
    "galleria": [
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115522-wryo.jpg",
        "caption": "",
        "lat": 51.20832,
        "lng": 3.22471
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115839-9hb2.jpg",
        "caption": "",
        "lat": 51.2088,
        "lng": 3.22461
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115856-2456.jpg",
        "caption": "",
        "lat": 51.2088,
        "lng": 3.22461
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115901-ski1.jpg",
        "caption": "",
        "lat": 51.2088,
        "lng": 3.22461
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115922-gfk9.jpg",
        "caption": "",
        "lat": 51.20875,
        "lng": 3.22458
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_121540-oaqr.jpg",
        "caption": "",
        "lat": 51.20878,
        "lng": 3.22529
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_151738-h3h6.jpg",
        "caption": "",
        "lat": 51.21207,
        "lng": 3.22798
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_161810-v7cl.jpg",
        "caption": "",
        "lat": 51.20853,
        "lng": 3.22654
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_161833-5ul4.jpg",
        "caption": "",
        "lat": 51.20853,
        "lng": 3.22654
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_161902-tlep.jpg",
        "caption": "",
        "lat": 51.20854,
        "lng": 3.22707
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_170504-mnj7.jpg",
        "caption": "",
        "lat": 51.20498,
        "lng": 3.22529
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_171222-rqgn.jpg",
        "caption": "",
        "lat": 51.20417,
        "lng": 3.22431
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_185007-fusv.jpg",
        "caption": "",
        "lat": 51.19953,
        "lng": 3.22665
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_185536-adxu.jpg",
        "caption": "",
        "lat": 51.19941,
        "lng": 3.22459
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img-20260920-wa0205-zc4n.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_111936-9soh.jpg",
        "caption": "",
        "lat": 51.20443,
        "lng": 3.22321
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_112128-qb1x.jpg",
        "caption": "",
        "lat": 51.20441,
        "lng": 3.22328
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_112140-6cx6.jpg",
        "caption": "",
        "lat": 51.20416,
        "lng": 3.22357
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_112217-6g3q.jpg",
        "caption": "",
        "lat": 51.20443,
        "lng": 3.2232
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_112733-uqw0.jpg",
        "caption": "",
        "lat": 51.2052,
        "lng": 3.22404
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_112741-099m.jpg",
        "caption": "",
        "lat": 51.2052,
        "lng": 3.22404
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_113524-s0lv.jpg",
        "caption": "",
        "lat": 51.20634,
        "lng": 3.22657
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_114159-yjpd.jpg",
        "caption": "",
        "lat": 51.20696,
        "lng": 3.22712
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_114212-mwp6.jpg",
        "caption": "",
        "lat": 51.20696,
        "lng": 3.22712
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115442-m38i.jpg",
        "caption": "",
        "lat": 51.20828,
        "lng": 3.22464
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115449-1iwz.jpg",
        "caption": "",
        "lat": 51.20828,
        "lng": 3.22464
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/brugge-3o09/img_20260920_115457-k27r.jpg",
        "caption": "",
        "lat": 51.20828,
        "lng": 3.22464
      }
    ],
    "downloads": [],
    "demoUrl": "",
    "codice": ""
  },
  {
    "id": "aubecq-3-0-cbu9",
    "bozza": false,
    "titolo": "Aubecq 3.0",
    "nonTradurreTitolo": false,
    "sottotitolo": "pietra - horta - art noveau - heritage",
    "data": "10.2026",
    "anno": "2026",
    "stato": "Completato",
    "categoria": "Progetti",
    "sottotipo": "Universitario",
    "tipo": "Universitario",
    "tema": "VUB",
    "luogo": "Bruxelles",
    "strumenti": "InDesign",
    "committente": "VUB - Structural Renovation Techniques",
    "collaboratori": "",
    "attrezzatura": "",
    "durata": "",
    "materiali": "",
    "macchine": "",
    "stack": "",
    "piattaforma": "",
    "repoUrl": "",
    "layout": "compact",
    "contrastoFoto": "light",
    "colore": "arancio-chiaro",
    "stileTitolo": "tall-poster",
    "animazione": "none",
    "ritmoAnimazione": "auto",
    "animaInDettaglio": false,
    "altezzaFascia": 160,
    "scalaTitolo": 1.65,
    "dimCopertina": 220,
    "formatoCopertina": "auto",
    "stileGalleria": "cover",
    "copertina": "",
    "didascaliaCopertina": "",
    "abstract": "Report redatto durante il mio semestre Erasmus alla VUB di Bruxelles per il corso di Structural Renovation Techniques. L'elaborato documenta la visita guidata al progetto Aubecq 3.0, dedicato al rimontaggio orizzontale della facciata dell'ex Hôtel Aubecq.",
    "testoHtml": "<p>L'assignment prevedeva la partecipazione alla visita organizzata da urban.brussels e Constructiv presso la sede di Sint-Agatha-Berchem, seguita dalla stesura di un report tecnico e storico strutturato in due parti: una fase iniziale di preparazione e inquadramento e una valutazione post-visita costruita a partire dal percorso guidato e dai pannelli espositivi.</p><p>Oltre alla redazione dei testi, il lavoro ha richiesto di reperire immagini d'archivio e realizzare una documentazione fotografica diretta sul posto. Oggetto dello studio è la facciata Art Nouveau dell'Hôtel Aubecq, progettata da Victor Horta nel 1902 e demolita nel 1950, di cui l'allievo Jean Delhaye riuscì a smontare e salvare oltre 600 blocchi. Dopo otto spostamenti, episodi di degrado e recenti campagne di pulizia e fotogrammetria con drone, le pietre sono oggi ricomposte a terra negli spazi di Constructiv.</p><p>Questa disposizione mette in luce la reale natura portante della muratura, realizzata in Petit Granit, granito grigio e granito rosso scozzese, in attesa della futura ricostruzione verticale prevista entro due anni.</p>",
    "galleria": [
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163327-fo77.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163333-omi0.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.25-88xa.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.26-1-qvcy.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.26-2-mx2m.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.26-3-41hk.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.26-4-p3b7.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.26-3b5e.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.34-1-tyek.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.34-2-1r15.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.34-3-dz4n.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.34-7-5rsh.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.34-8-qh2o.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/whatsapp-image-2026-11-14-at-16.39.34-vuvp.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163043-lryd.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163111-x8sa.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163135-3fk7.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163140-ea3r.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163146-vbe4.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163153-ky2m.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163155-8gob.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/aubecq-3-0-cbu9/img_20261107_163159-30xz.jpg",
        "caption": ""
      }
    ],
    "downloads": [],
    "demoUrl": "",
    "codice": "",
    "books": [
      {
        "url": "https://media.giacomoparravicini.com/media/files/posts/aubecq-3-0-cbu9/books/hotel_aubecq-3.0_report_compresso.pdf",
        "titolo": "Hotel Aubecq 3.0 Report COMPRESSO"
      }
    ]
  },
  {
    "id": "anversa-kfh9",
    "bozza": false,
    "titolo": "ANVERSA",
    "nonTradurreTitolo": false,
    "sottotitolo": "",
    "data": "11.2026",
    "anno": "2026",
    "stato": "Completato",
    "categoria": "Viaggi",
    "sottotipo": "Architettura",
    "tipo": "Architettura",
    "tema": "",
    "luogo": "Anversa",
    "strumenti": "",
    "committente": "",
    "collaboratori": "",
    "attrezzatura": "",
    "durata": "11 Novembre 2026",
    "materiali": "",
    "macchine": "",
    "stack": "",
    "piattaforma": "",
    "repoUrl": "",
    "layout": "hero",
    "contrastoFoto": "light",
    "colore": "rosso",
    "stileTitolo": "modern-serif",
    "animazione": "lines-mask",
    "ritmoAnimazione": "auto",
    "animaInDettaglio": false,
    "altezzaFascia": 230,
    "scalaTitolo": 0.95,
    "dimCopertina": 220,
    "formatoCopertina": "auto",
    "stileGalleria": "cover",
    "copertina": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/cover-img_20261111_092814-oje9.jpg",
    "didascaliaCopertina": "bello.",
    "abstract": "Gita in giornata fuori porta partendo da Bruxelles la mattina presto, il tempo non è stato clemente con noi... decisamente freddo.",
    "testoHtml": "",
    "galleria": [
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_144531-ozrd.jpg",
        "caption": "",
        "lat": 51.23076,
        "lng": 4.41439
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_145444-6506.jpg",
        "caption": "",
        "lat": 51.23114,
        "lng": 4.41311
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_145452-bp9k.jpg",
        "caption": "",
        "lat": 51.23114,
        "lng": 4.41311
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_151639-rykx.jpg",
        "caption": "",
        "lat": 51.24115,
        "lng": 4.40806
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_151804-m97y.jpg",
        "caption": "",
        "lat": 51.24048,
        "lng": 4.40744
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_151947-957t.jpg",
        "caption": "",
        "lat": 51.24066,
        "lng": 4.40721
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_170551-j1sl.jpg",
        "caption": "",
        "lat": 51.21887,
        "lng": 4.42115
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_170710-ywa4.jpg",
        "caption": "",
        "lat": 51.21814,
        "lng": 4.42134
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_170805-n2gq.jpg",
        "caption": "",
        "lat": 51.21776,
        "lng": 4.42094
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_092602-m7nw.jpg",
        "caption": "",
        "lat": 51.21666,
        "lng": 4.42106
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_092929-bz9c.jpg",
        "caption": "",
        "lat": 51.21659,
        "lng": 4.42073
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_092944-z7nn.jpg",
        "caption": "",
        "lat": 51.21659,
        "lng": 4.42073
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_093020-mxj5.jpg",
        "caption": "",
        "lat": 51.21664,
        "lng": 4.42111
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_093240-tf01.jpg",
        "caption": "",
        "lat": 51.21646,
        "lng": 4.42108
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_112315-pdmc.jpg",
        "caption": "",
        "lat": 51.22109,
        "lng": 4.39973
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_113224-lchk.jpg",
        "caption": "",
        "lat": 51.22265,
        "lng": 4.39751
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_133031-rmch.jpg",
        "caption": "",
        "lat": 51.2276,
        "lng": 4.40808
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_134908-392f.jpg",
        "caption": "",
        "lat": 51.22797,
        "lng": 4.40712
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_135050-fgdi.jpg",
        "caption": "",
        "lat": 51.2281,
        "lng": 4.40588
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_135210-jgs1.jpg",
        "caption": "",
        "lat": 51.22798,
        "lng": 4.40497
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_135349-6fnf.jpg",
        "caption": "",
        "lat": 51.22807,
        "lng": 4.40467
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_135501-1za7.jpg",
        "caption": "",
        "lat": 51.22884,
        "lng": 4.40521
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_135757-w24l.jpg",
        "caption": "",
        "lat": 51.22874,
        "lng": 4.40491
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_135849-4t2q.jpg",
        "caption": "",
        "lat": 51.22801,
        "lng": 4.40481
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_135937-jkb6.jpg",
        "caption": "",
        "lat": 51.22888,
        "lng": 4.40464
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_140652-ec64.jpg",
        "caption": "",
        "lat": 51.22883,
        "lng": 4.40504
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_140722-fcc0.jpg",
        "caption": "",
        "lat": 51.22883,
        "lng": 4.40495
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_140729-umh4.jpg",
        "caption": "",
        "lat": 51.22883,
        "lng": 4.40495
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_140736-a5lk.jpg",
        "caption": "",
        "lat": 51.22883,
        "lng": 4.40495
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_141226-2l3j.jpg",
        "caption": "",
        "lat": 51.22879,
        "lng": 4.40471
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_141231-qf6c.jpg",
        "caption": "",
        "lat": 51.22879,
        "lng": 4.40471
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_143929-avcs.jpg",
        "caption": "",
        "lat": 51.23028,
        "lng": 4.41299
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/anversa-kfh9/img_20261111_144529-2ivb.jpg",
        "caption": "",
        "lat": 51.23076,
        "lng": 4.41439
      }
    ],
    "downloads": [],
    "demoUrl": "",
    "codice": ""
  },
  {
    "id": "amsterdam-rr8l",
    "bozza": false,
    "titolo": "Amsterdam",
    "nonTradurreTitolo": false,
    "sottotitolo": "Architettura - sull'acqua - moderno",
    "data": "11.2026",
    "anno": "2026",
    "stato": "Completato",
    "categoria": "Viaggi",
    "sottotipo": "Architettura",
    "tipo": "Architettura",
    "tema": "Svago",
    "luogo": "Amsterdam",
    "strumenti": "",
    "committente": "",
    "collaboratori": "",
    "attrezzatura": "",
    "durata": "20-21 Novembre 2026",
    "materiali": "",
    "macchine": "",
    "stack": "",
    "piattaforma": "",
    "repoUrl": "",
    "layout": "fullbleed",
    "contrastoFoto": "light",
    "colore": "ottanio",
    "stileTitolo": "grotesk-bold",
    "animazione": "kinetic-bg",
    "ritmoAnimazione": "auto",
    "animaInDettaglio": true,
    "altezzaFascia": 630,
    "scalaTitolo": 1.65,
    "dimCopertina": 220,
    "formatoCopertina": "auto",
    "stileGalleria": "cover",
    "copertina": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/cover-img_20261121_122135-duplicato-m4wx.jpg",
    "didascaliaCopertina": "",
    "abstract": "Seconda volta che visito Amsterdam, tanta architettura da scoprire e da non farsi scappare.",
    "testoHtml": "<div style=\"text-align: justify;\" class=\"align-justify\"><h3>Giorno di arrivo</h3>Non è la prima volta che visito Amsterdam: anni fa c'ero già stato con vari amici. Rispetto all'ultima volta, però, non abbiamo visitato musei né gallerie, soprattutto per la finestra di tempo limitata che avevamo a disposizione. Sono partito alle 5:00 di mattina dalla stazione di Bruxelles-Nord in autobus e sono arrivato ad Amsterdam Sloterdijk verso le 8:30. Viaggio da dimenticare.<p>Il primo giorno lo abbiamo passato principalmente a girare per il centro, vagabondando e riuscendo a passare dieci volte per la stessa via senza capire bene come. Non me ne pento affatto: dopotutto ho avuto modo di rivedere bene il cuore storico di Amsterdam, ma anche di prendere il traghetto dietro la stazione per attraversare l'IJ e affacciarmi sulla parte più contemporanea. Non ci siamo spinti troppo lontano dal centro, un po' per la stanchezza del viaggio e un po' per godermi il tempo con un amico che non vedevo da un po'.</p><p>La sera, però, abbiamo deciso di fare sul serio e abbiamo buttato giù un itinerario per tutto il giorno successivo e la mattina dell'ultimo giorno. Dormivamo in una zona molto centrale, quindi sapevamo già che avremmo dovuto affidarci ai mezzi per uscire dal perimetro storico. L'obiettivo era chiaro: lasciare da parte i soliti giri turistici e andare a vedere dal vivo, da vicino, alcune opere di architettura sparse tra il centro, il waterfront e i quartieri più esterni.</p><h3>Dal centro storico al waterfront dell'IJ</h3>Non che il centro lo abbiamo ignorato, anzi: siamo partiti a piedi proprio dalle architetture più vicine a dove dormivamo. Le prime tappe sono state il <a href=\"https://maps.app.goo.gl/xAN9wwxxG8PLz9k76\">Koninklijk Paleis</a> su Piazza Dam (il palazzo seicentesco di Jacob van Campen) e la <a href=\"https://maps.app.goo.gl/wDinN9J5Fhwe99W26\">Beurs van Berlage</a>, il celebre edificio della Borsa progettato da Hendrik Petrus Berlage all'inizio del Novecento.<p>Da lì ci siamo spostati verso l'acqua, prendendo il traghetto per Amsterdam-Noord fino all'<a href=\"https://maps.app.goo.gl/RP7hrL8ZiD3AGpZa6\">Eye Film Museum</a> (firmato dagli austriaci Delugan Meissl Associated Architects), chiamato anche \"la navicella\", che sembra galleggiare sull'IJ al limite tra un edificio e una scultura. Tornati sulla sponda sud, lungo l'Oosterdok, abbiamo proseguito verso il <a href=\"https://maps.app.goo.gl/pFUGDhoLj5mDB6uc8\">Muziekgebouw aan 't IJ</a> (dello studio danese 3XN), che personalmente mi ha impressionato sia a livello strutturale sia per la qualità della luce naturale e per come rimbalza sulle superfici dei materiali interni. Questa parte della città l'abbiamo poi conclusa con il <a href=\"https://maps.app.goo.gl/ZkKtJovhkUGj4TTB6\">NEMO Science Museum</a> di Renzo Piano (Renzone nazionale).</p><h3>Verso est e poi a sud: da Sluishuis a Zuidas</h3>Lasciato il centro, ci siamo spostati verso est, fino a IJburg, per vedere <a href=\"https://maps.app.goo.gl/SD87EJzXpSwTaDjR6\">Sluishuis</a>, il complesso residenziale sull'acqua progettato da BIG (Bjarke Ingels Group) e Barcode Architects. A essere sincero, appena arrivato e vedendolo da lontano, su questo edificio avevo avuto solo commenti negativi (probabilmente era dovuto alla luce), ma appena ti avvicini un attimo resti sbalordito dall'effetto della struttura, sia per le viste sia per i riflessi tra il rivestimento esterno in alluminio e l'acqua, che giocano con la luce passandosela a vicenda.<p>Con i mezzi siamo poi rientrati verso Amsterdam Zuid, passando dal <a href=\"https://maps.app.goo.gl/kxzRkzWrWvJPowd19\">Rijksmuseum</a>&nbsp;(l'edificio ottocentesco di Pierre Cuypers, poi restaurato da Cruz y Ortiz) per poi andare a cercare una chicca del Movimento Moderno nascosta in una corte residenziale: la <a href=\"https://maps.app.goo.gl/aNoo2qKsZHCEKrQN6\">First Open Air School</a> (Openluchtschool) di Jan Duiker del 1930, tutta vetro, cemento e terrazze. Non ne conoscevo l'esistenza finché non l'ho studiata nel corso di Storia 2, dove ho scoperto che a quanto pare è stata giudicata da Le Corbusier come uno dei migliori esempi del Movimento Moderno.</p><p>Scendendo ancora più a sud siamo arrivati nella zona di <a href=\"https://maps.app.goo.gl/bsHGG4KECdZcSCAe6\">Amsterdam RAI</a>, il grande polo fieristico e congressuale (dove convivono i padiglioni storici di Alexander Bodon e gli innesti contemporanei come la torre triangolare firmata OMA), per poi immergerci in <a href=\"https://maps.app.goo.gl/6F19UtTGk6Wcv4q89\">Zuidas</a>. È il quartiere finanziario e direzionale di Amsterdam: modernissimo e pieno di architetture che lasciano a bocca aperta. Qui ci siamo fermati prima al complesso Student Experience Amsterdam Zuidas, un altro pezzo interessante di come la città sta ripensando l'abitare contemporaneo, e poi sotto <a href=\"https://maps.app.goo.gl/MvvHuh626sYR9WHz9\">Valley di MVRDV</a>, decisamente mozzafiato.</p><h3>L'ultima mattina: Houthavens e il rientro</h3>Prima di chiudere il viaggio, l'ultima mattina l'abbiamo dedicata alla zona ovest lungo l'IJ, tra Westerdok e Houthavens. Siamo partiti dal <a href=\"https://maps.app.goo.gl/cQQRuSGackCgSYBB7\">Pontsteiger</a> (di Arons en Gelauff Architecten), un portale sull'acqua impossibile da non notare, per poi spostarci al <a href=\"https://maps.app.goo.gl/ijLqbqZ4Q7NnqFXj9\">Silodam </a>di MVRDV, un famoso blocco residenziale sul molo, esempio di architettura di recupero.<p>Ultima tappa alla <a href=\"https://maps.app.goo.gl/uro8CWSzGWXFkXYHA\">City Marina IJdock</a>, l'isola artificiale affacciata sull'acqua a due passi dalla stazione centrale. Da lì ci siamo spostati a piedi proprio in stazione, abbiamo preso il treno diretto per l'aeroporto di Schiphol, poi autobus e rientro a Bruxelles.</p></div>",
    "galleria": [
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_120249-r92w.jpg",
        "caption": "",
        "lat": 52.37474,
        "lng": 4.90333
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_150339-14qn.jpg",
        "caption": "",
        "lat": 52.37481,
        "lng": 4.89755
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_124240-rdo8.jpg",
        "caption": "",
        "lat": 52.38388,
        "lng": 4.89512
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_152330-gbzd.jpg",
        "caption": "",
        "lat": 52.38079,
        "lng": 4.89641
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_152902-8htl.jpg",
        "caption": "",
        "lat": 52.38358,
        "lng": 4.90207
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_152927-2wju.jpg",
        "caption": "",
        "lat": 52.38379,
        "lng": 4.90188
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_153102-zz3e.jpg",
        "caption": "",
        "lat": 52.38421,
        "lng": 4.90201
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_153332-tbem.jpg",
        "caption": "",
        "lat": 52.38456,
        "lng": 4.90041
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_153516-iroj.jpg",
        "caption": "",
        "lat": 52.38431,
        "lng": 4.90211
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_154354-qx5n.jpg",
        "caption": "",
        "lat": 52.38737,
        "lng": 4.90383
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261120_154427-p3ka.jpg",
        "caption": "",
        "lat": 52.38737,
        "lng": 4.90383
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_104253-nyl5.jpg",
        "caption": "",
        "lat": 52.37391,
        "lng": 4.89862
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_105029-37ga.jpg",
        "caption": "",
        "lat": 52.37082,
        "lng": 4.90062
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_110846-u7tc.jpg",
        "caption": "",
        "lat": 52.37136,
        "lng": 4.91257
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_111610-kkta.jpg",
        "caption": "",
        "lat": 52.37443,
        "lng": 4.91212
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_111619-hakk.jpg",
        "caption": "",
        "lat": 52.37443,
        "lng": 4.91212
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_112252-9cbw.jpg",
        "caption": "",
        "lat": 52.37363,
        "lng": 4.91252
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_112306-zddi.jpg",
        "caption": "",
        "lat": 52.37363,
        "lng": 4.91252
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_112815-xwcu.jpg",
        "caption": "",
        "lat": 52.37488,
        "lng": 4.91164
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_113115-baue.jpg",
        "caption": "",
        "lat": 52.37633,
        "lng": 4.91099
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_113128-bltu.jpg",
        "caption": ""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_113640-g8ux.jpg",
        "caption": "",
        "lat": 52.37752,
        "lng": 4.91159
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_113659-yaat.jpg",
        "caption": "",
        "lat": 52.37752,
        "lng": 4.91159
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_114140-tvdd.jpg",
        "caption": "",
        "lat": 52.3775,
        "lng": 4.91389
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_114859-r5np.jpg",
        "caption": "",
        "lat": 52.37813,
        "lng": 4.91306
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_114933-ri15.jpg",
        "caption": "",
        "lat": 52.37815,
        "lng": 4.91305
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_115022-6aww.jpg",
        "caption": "",
        "lat": 52.37828,
        "lng": 4.91281
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_115133-qye3.jpg",
        "caption": "",
        "lat": 52.37825,
        "lng": 4.91279
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_115135-aaqn.jpg",
        "caption": "",
        "lat": 52.37825,
        "lng": 4.91279
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_115143-907q.jpg",
        "caption": "",
        "lat": 52.37825,
        "lng": 4.91279
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_115334-yxaj.jpg",
        "caption": "",
        "lat": 52.37814,
        "lng": 4.91243
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_122021-izme.jpg",
        "caption": "",
        "lat": 52.36365,
        "lng": 4.98179
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_122135-ipuq.jpg",
        "caption": "",
        "lat": 52.36412,
        "lng": 4.98144
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_122301-dpbu.jpg",
        "caption": "",
        "lat": 52.36427,
        "lng": 4.98112
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_122657-i51z.jpg",
        "caption": "",
        "lat": 52.36504,
        "lng": 4.98251
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_125118-8t23.jpg",
        "caption": "",
        "lat": 52.36555,
        "lng": 4.9819
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_125434-bonh.jpg",
        "caption": "",
        "lat": 52.36515,
        "lng": 4.98097
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_162829-2k89.jpg",
        "caption": "",
        "lat": 52.34101,
        "lng": 4.88843
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_163125-o0r8.jpg",
        "caption": "",
        "lat": 52.34086,
        "lng": 4.8904
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_163355-uf5n.jpg",
        "caption": "",
        "lat": 52.3393,
        "lng": 4.89197
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_164145-mhfb.jpg",
        "caption": "",
        "lat": 52.33647,
        "lng": 4.88881
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_165022_1-p3ur.jpg",
        "caption": "",
        "lat": 52.33613,
        "lng": 4.88448
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_170129-l89w.jpg",
        "caption": "",
        "lat": 52.33579,
        "lng": 4.88025
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_170953-bo88.jpg",
        "caption": "",
        "lat": 52.33581,
        "lng": 4.88241
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_171307-3pub.jpg",
        "caption": "",
        "lat": 52.33524,
        "lng": 4.88082
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_171427-4nma.jpg",
        "caption": "",
        "lat": 52.33494,
        "lng": 4.87919
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_171722-kabu.jpg",
        "caption": "",
        "lat": 52.33536,
        "lng": 4.87804
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261121_173310-34vb.jpg",
        "caption": "",
        "lat": 52.33802,
        "lng": 4.87125
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_111739-6f5s.jpg",
        "caption": "",
        "lat": 52.37956,
        "lng": 4.90116
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_113454-sj9l.jpg",
        "caption": "",
        "lat": 52.39381,
        "lng": 4.88625
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_113459-8uyl.jpg",
        "caption": "",
        "lat": 52.39381,
        "lng": 4.88625
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_113756-d652.jpg",
        "caption": "",
        "lat": 52.3924,
        "lng": 4.88624
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_115046-ajnq.jpg",
        "caption": "",
        "lat": 52.39169,
        "lng": 4.89061
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_115130-17rf.jpg",
        "caption": "",
        "lat": 52.39179,
        "lng": 4.89059
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_115426-vfz9.jpg",
        "caption": "",
        "lat": 52.39257,
        "lng": 4.89063
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_120411-zfjr.jpg",
        "caption": "",
        "lat": 52.39263,
        "lng": 4.89008
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/amsterdam-rr8l/img_20261122_124203-uvv0.jpg",
        "caption": "",
        "lat": 52.38392,
        "lng": 4.89491
      }
    ],
    "downloads": [],
    "demoUrl": "",
    "codice": ""
  },
  {
    "id": "scissor-structure-o61k",
    "bozza": false,
    "titolo": "Scissor Structure",
    "nonTradurreTitolo": false,
    "sottotitolo": "trasformabile - circolare - pantografo",
    "data": "12.2026",
    "anno": "2026",
    "stato": "Completato",
    "categoria": "Progetti",
    "sottotipo": "Universitario",
    "tipo": "Universitario",
    "tema": "ULB",
    "luogo": "Bruxelles",
    "strumenti": "Rhino, PrusaSlicer, PrusaMini, taglio laser CNC",
    "committente": "ULB - Transformable Structures for Circularity",
    "collaboratori": "",
    "attrezzatura": "",
    "durata": "",
    "materiali": "",
    "macchine": "",
    "stack": "",
    "piattaforma": "",
    "repoUrl": "",
    "layout": "fullbleed",
    "contrastoFoto": "dark",
    "colore": "grigio",
    "stileTitolo": "condensed-caps",
    "animazione": "glitch-scanline",
    "ritmoAnimazione": "auto",
    "animaInDettaglio": true,
    "altezzaFascia": 540,
    "scalaTitolo": 1.15,
    "dimCopertina": 220,
    "formatoCopertina": "auto",
    "stileGalleria": "cover",
    "copertina": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/cover-01-y5g6.jpg",
    "didascaliaCopertina": "",
    "abstract": "Progetto affrontato nel corso di \"Transformable Structures for Circularity\" presso la ULB di Bruxelles durante esperienza Erasmus del semestre del quarto anno.",
    "testoHtml": "<p style=\"text-align: justify;\" class=\"align-justify\">Il percorso è partito da diverse lezioni teoriche in cui sono stati affrontati vari sistemi per realizzare scissor structures, una tipologia di struttura che può assumere innumerevoli <b>configurazioni</b> a seconda del modulo con cui viene costruita.</p><p style=\"text-align: justify;\">In una singola scissor structure possono coesistere tre diversi tipi di moduli base:</p><ol><li style=\"text-align: justify;\"><b>Unità traslazionale</b> (translational unit): due aste dritte identiche (angolo interno di 180°) con il perno di cerniera esattamente al centro, che divide ogni asta in due semilunghezze uguali. Durante apertura e chiusura, le linee che congiungono i nodi estremi superiori e inferiori (unit lines) restano parallele tra loro e la struttura si espande in modo lineare e piatto.</li><li style=\"text-align: justify;\"><b>Unità polare</b> (polar unit): due aste dritte identiche (180°) con perno centrale decentrato rispetto al punto medio, che divide ciascuna asta in due segmenti di lunghezza diversa. A causa dell'eccentricità del nodo, le linee tra i nodi estremi convergono verso un punto (un polo): durante l'apertura la struttura sviluppa naturalmente una curvatura, ideale per archi, volte o cupole.</li><li style=\"text-align: justify;\"><b>Unità angolata</b> (angulated unit): aste non dritte ma piegate/angolate al centro con un angolo inferiore a 180° (introdotte da Chuck Hoberman), con perno in corrispondenza del vertice dell'angolo. Questo consente di mantenere costante l'angolo tra le linee dei nodi estremi durante il movimento, permettendo espansioni radiali o circonferenziali (come anelli o diaframmi retrattili) senza distorsioni.</li></ol><p style=\"text-align: justify;\">Nel nostro caso specifico per realizzare questa struttura abbiamo usato<b> esclusivamente unità traslazionali:</b> la scelta, rispetto ad altre a disposizione, era decisamente semplice, e questo ci ha spinti a puntare sulla <b>qualità del processo</b>. All'inizio abbiamo usato strumenti di AI per avere una bozza iniziale modellata in 3D e farci un'idea più chiara, dato che le immagini del caso studio erano di <b>pessima qualità</b> e quasi inutilizzabili per capire forma e <b>comportamento tridimensionale</b>.</p><p style=\"text-align: justify;\">Abbiamo poi <b>generato uno script in Python</b> lanciato in Rhino per creare una geometria di base, e successivamente abbiamo <b>discretizzato</b> al massimo il modello, togliendo la forma tridimensionale e tenendo solo le <b>linee guida delle aste</b>. Nonostante i tanti tentativi con Gemini AI per far generare uno script che restituisse una struttura già ben definita, abbiamo toccato uno dei <b>limiti attuali degli strumenti AI nella modellazione</b>: quando l'AI scrive lo script modella alla cieca. È come bendare un esperto di modellazione davanti al computer e chiedergli di modellare qualcosa: il risultato erano <b>modelli incompleti</b> e <b>incoerenti </b>con la richiesta strutturata nel prompt. Così ci siamo arresi all'idea di far generare tutto il modello 3D all'AI, abbiamo tenuto per buona la <b>struttura base</b> e abbiamo modellato noi, ottenendo un <b>controllo netto</b> su tolleranze, ingombri delle viti nei giunti e un design semplice, gradevole e soprattutto funzionale.</p><p style=\"text-align: justify;\">Il passo successivo è stato <b>estrarre un'asta dal modello 3D</b>, ricavarne la geometria 2D in formato DXF per il <b>taglio laser</b> e tagliare vari pezzi in <b>cartone vegetale da 4 mm</b>.</p><p style=\"text-align: justify;\">Stesso processo per la <b>stampa 3D</b> dei giunti, che ha richiesto circa <b>4/5 ore di lavoro</b>.</p><p style=\"text-align: justify;\">Il montaggio finale non è stato privo di imprevisti. Per unire i pezzi abbiamo usato <b>viti e bulloni M3 da 16 mm</b>; inizialmente dal modello 3D erano <b>previste anche le rondelle</b>, ma non le abbiamo messe per due motivi: primo, non le avevamo trovate subito in ferramenta (almeno non della misura giusta); secondo, montando il tutto ci siamo accorti che aggiungendo le rondelle l'<b>ingombro sarebbe stato eccessivo</b> e non avrebbe permesso un <b>serraggio corretto</b> del bullone. <b>Problemi principali</b> riscontrati durante l'assemblaggio:</p><ol><li style=\"text-align: justify;\">Il f<b>oro del giunto stampato in 3D era di 3 mm</b>, un errore di calcolo nella <b>tolleranza </b>(prevista 0) che ha creato parecchie <b>difficoltà nel montaggio</b> perché la vite non passava bene sia per la <b>qualità bassa</b> di alcune <b>viti M3</b> commerciali, sia per la tolleranza e l'<b>effetto layer</b> della stampa 3D che ha lasciato piccole imperfezioni sul bordo del foro.</li><li style=\"text-align: justify;\"><b>Ruotando le aste </b>sull'asse con la vite durante <b>apertura e chiusura</b> del modello, i bulloni <b>giravano </b>e tendevano ad <b>allentarsi </b>fino a <b>svitarsi del tutto</b>.</li><li style=\"text-align: justify;\">Guardando bene le foto, <b>bullone e vite sono al contrario</b> rispetto al modello 3D: montando ci siamo accorti che era <b>molto più facile e veloce</b> avvitare il dado dalla faccia più esterna del giunto rispetto a quella interna, dove non c'era abbastanza spazio per le dita per farlo ruotare.</li></ol><p style=\"text-align: justify;\"><span class=\"hl hl-grigio\">La lezione imparata è che, anche con un modello dettagliato al millimetro, bisogna sempre considerare il fattore vita reale: quando passi qualcosa dal digitale alla realtà, durante la progettazione devi pensare all'applicazione pratica e alla realizzazione fisica. È come avere metà cervello che lavora sulla modellazione e l'altra metà che processa e renderizza il passaggio dalla modellazione in corso al processo pratico, fisico e reale successivo: se riesci a portare avanti in contemporanea questi due processi, gli errori nelle fasi dopo non saranno zero ma caleranno parecchio.</span></p>",
    "galleria": [
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/03.jpg",
        "caption": "Sviluppo verticale della struttura a forbice \"artic custom\""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/02.jpg",
        "caption": "Dettaglio del nodo modellato in 3D - stile di visualizzazione \"artic custom\""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/04.jpg",
        "caption": "Dettaglio del nodo centrale tra le due aste (Translational unit)- stile di visualizzazione \"artic custom\""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/05.jpg",
        "caption": "Vista in top - stile di visualizzazione \"artic custom\""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/06.jpg",
        "caption": "Dettaglio interno del nodo - stile di visualizzazione \"artic custom\""
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/07.jpg",
        "caption": "Risultato finale 01"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/08.jpg",
        "caption": "Risultato finale 02"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/09.jpg",
        "caption": "Risultato finale 03"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/10.jpg",
        "caption": "Risultato finale 04"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/11.jpg",
        "caption": "Risultato finale 05"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/12.jpg",
        "caption": "Risultato finale 06"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/13.jpg",
        "caption": "Risultato finale 07"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/14.jpg",
        "caption": "Risultato finale 08"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/15.jpg",
        "caption": "Risultato finale 09"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/16.jpg",
        "caption": "Risultato finale 10"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/hhzy-video-project-9.mp4",
        "caption": "",
        "tipo": "video"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/bjna-video-project-10-1-.mp4",
        "caption": "",
        "tipo": "video"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/ekkg-video-project-10.mp4",
        "caption": "",
        "tipo": "video"
      },
      {
        "url": "https://media.giacomoparravicini.com/media/posts/scissor-structure-o61k/94x4-video-project-12-1-.mp4",
        "caption": "",
        "tipo": "video"
      }
    ],
    "downloads": [
      {
        "titolo": "Scissor Tower Joint_0.4n_0.15mm_PLA_MINIIS_44m",
        "formato": "3MF",
        "url": "https://drive.google.com/file/d/1UTMZKFvjkokkw7rtzW-CvqA_1jbd8bNL/view?usp=sharing",
        "peso": "749 KB",
        "data": "12.2026"
      },
      {
        "titolo": "scissor_sticks_cutting",
        "formato": "DXF",
        "url": "https://drive.google.com/file/d/18ZmZ_F03_gF_XiFReOsxGLfaU11KpST1/view?usp=sharing",
        "peso": "24 KB",
        "data": "12.2026"
      },
      {
        "titolo": "Scissor_Structure_Model",
        "formato": "3DM",
        "url": "https://drive.google.com/file/d/13SlY4hdZTprHe72uDh0e-ozvnXWBjIGY/view?usp=sharing",
        "peso": "10,1 MB",
        "data": "12.2026"
      }
    ],
    "demoUrl": "",
    "codice": ""
  }
];
