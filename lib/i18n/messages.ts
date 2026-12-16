import type { ProviderId } from "@/lib/top2000/types";

export type Locale = "nl" | "en";

const nlNumber = new Intl.NumberFormat("nl-NL");
const enNumber = new Intl.NumberFormat("en-US");

const nl = {
  meta: {
    homeTitle: "Top 2000 Checker — Hoeveel van jouw muziek staat in de Top 2000?",
    homeDescription:
      "Verbind Spotify, Deezer of Apple Music en controleer of je Liked Songs en eigen playlists in de NPO Radio 2 Top 2000 2026 staan.",
    privacyTitle: "Privacy & gegevens · Top 2000 Checker",
    privacyDescription:
      "Hoe Top 2000 Checker omgaat met je streamingbibliotheek, tokens en sessiegegevens.",
  },
  language: {
    label: "Taal",
    dutch: "Nederlands",
    english: "English",
  },
  common: {
    loading: "De countdown wordt opgewarmd…",
    logoAria: "Top 2000 Checker — naar de startpagina",
    dismissMessage: "Melding sluiten",
    tryAgain: "Opnieuw proberen",
    disconnect: "Verbinding verbreken",
    stepOf: (step: number, total: number) => `Stap ${step} van ${total}`,
    songCount: (n: number) => `${nlNumber.format(n)} ${n === 1 ? "nummer" : "nummers"}`,
    sourcesCount: (n: number) => `${n} ${n === 1 ? "bron" : "bronnen"}`,
  },
  nav: {
    howItWorks: "Hoe het werkt",
    services: "Diensten",
    privacy: "Privacy",
    home: "Home",
    checkMusic: "Check mijn muziek",
    primaryAria: "Hoofdnavigatie",
  },
  footer: {
    statementLead: "Jouw muziek. De lijst.",
    statementEm: "Eén eerlijk antwoord.",
    meta:
      "Nummers: NPO Radio 2 Top 2000, editie 2026. Je bibliotheek wordt alleen gelezen, in je browser vergeleken en nooit op onze server opgeslagen.",
    privacyLink: "Privacy & gegevens",
    sourceLink: "NPO Radio 2 Top 2000",
    finePrint:
      "Onafhankelijk project. Niet verbonden aan NPO Radio 2, Spotify, Deezer of Apple. Alle merken zijn eigendom van hun respectievelijke eigenaren.",
  },
  matchTypes: {
    counted: "Geteld",
    exact: "Exact",
    close: "Bijna goed",
    needsLook: "Even bekijken",
    versionNote: "Andere versie",
  },
  versionFlags: {
    standard: "standaardversie",
    live: "liveversie",
    acoustic: "akoestische versie",
    remix: "remix",
    demo: "demo",
    instrumental: "instrumentale versie",
    acapella: "a-capellaversie",
    karaoke: "karaokeversie",
    cover: "cover",
    reprise: "reprise",
  },
  versionSentence: (listLabel: string, trackLabel: string) =>
    `De lijst noemt de ${listLabel}; jouw nummer is de ${trackLabel}.`,
  matchReasons: {
    exact: "Exacte titel en artiest.",
    exactVersioned: (flags: string) => `Zelfde titel, artiest en ${flags}.`,
    fuzzy: "Vrijwel dezelfde titel en een passende artiest.",
    possibleTitle: "Vergelijkbare titel en passende artiest — even nakijken.",
    possibleArtist: "Exacte titel, maar de artiest komt maar gedeeltelijk overeen.",
  },
  providers: {
    demo: "Demobibliotheek",
    demoAccount: "Demolistener",
    demoSource: "Liked Songs",
  },
  sources: {
    liked: (provider: ProviderId): string => {
      if (provider === "deezer") return "Favoriete nummers";
      if (provider === "apple") return "Bibliotheeknummers";
      return "Liked Songs";
    },
    playlist: "Playlist",
    playlistKind: "Playlist",
  },
  landing: {
    hero: {
      eyebrow: (edition: number) => `NPO Radio 2 · Top 2000 · Editie ${edition}`,
      edition: (edition: number) => `Editie ${edition}`,
      trustAria: "Privacy in het kort",
      titleA: "Hoeveel van",
      titleEm: "jouw",
      titleB: "muziek staat in de Top 2000?",
      lead: (count: string) =>
        `Verbind je streamingaccount. We controleren elk nummer dat je hebt geliket en elke track in je eigen playlists tegen alle ${count} nummers op de lijst van dit jaar.`,
      demoCta: "Bekijk de demo",
      trust: ["Alleen-lezen toegang", "Bibliotheek nooit opgeslagen", "Resultaat in seconden"],
      exampleResult: "Voorbeeldresultaat",
      hitsLabel: "hits",
      checkedStamp: "gecheckt",
      rowRoadtrip: "Roadtrip",
      rowDutch: "Nederlandse klassiekers",
      hitBadge: "Hit",
      exampleSongSub: (source: string) => `Danny Vera · in ${source}`,
      andMore: (n: number) => `…en nog ${nlNumber.format(n)} meer`,
      stickerA: "Jouw muziek,",
      stickerB: "de lijst.",
    },
    ticker: ["2.000 nummers", "Liked Songs", "Je eigen playlists", "Eén eerlijk antwoord", "Editie 2026"],
    providersSection: {
      eyebrow: "Kies je dienst",
      titleA: "Waar leeft",
      titleEm: "jouw",
      titleB: "muziek?",
      side: "Alleen-lezen toegang. We wijzigen nooit iets in je bibliotheek en volgen niemand.",
      popular: "Populairst",
      starting: "Bezig…",
      spotifyDesc: "Liked Songs en playlists die van jou zijn of waar je aan meewerkt.",
      deezerDesc: "Favoriete nummers en de playlists die je hebt gemaakt.",
      appleDesc: "Bibliotheeknummers en playlists die je kunt bewerken.",
      continueSpotify: "Doorgaan met Spotify",
      continueDeezer: "Doorgaan met Deezer",
      continueApple: "Doorgaan met Apple Music",
      openingApple: "Apple-aanmelding openen…",
      requiresSubscription: "Vereist abonnement",
      emptyTitle: "Nog geen streamingdiensten beschikbaar",
      emptyText:
        "Aanmelden met een streamingdienst is hier nog niet beschikbaar. Je kunt wel de demobibliotheek hieronder bekijken.",
      footnote:
        "Diensten worden alleen getoond als ze beschikbaar zijn. We vragen nooit om schrijf- of afspeelrechten.",
      demoStrong: "Alleen even rondkijken?",
      demoText:
        "De demobibliotheek werkt zonder account en laat je alle onderdelen van het resultaat zien.",
      demoButton: "Open demobibliotheek",
    },
    how: {
      eyebrow: "Hoe het werkt",
      titleA: "Van je bibliotheek naar de countdown in",
      titleEm: "drie stappen.",
      steps: [
        {
          title: "Veilig verbinden",
          text: "Meld je aan met je streamingaccount. We vragen alleen toestemming om je opgeslagen muziek en playlists te lezen.",
        },
        {
          title: "Kies wat we checken",
          text: "Liked Songs doen automatisch mee. Vink de playlists aan die je wilt vergelijken — playlists die je alleen volgt laten we weg.",
        },
        {
          title: "Bekijk elke hit",
          text: "Elke treffer zie je met de positie op de lijst, de playlists waarin het nummer staat en een duidelijke opmerking als iets alleen een bijna-treffer is.",
        },
      ],
      match: {
        eyebrow: "Vergelijken zonder giswerk",
        titleA: "Hetzelfde nummer? Of alleen",
        titleEm: "dezelfde titel?",
        body: "Covers van andere artiesten tellen niet mee. Een remaster wel. Een liveversie verdient een opmerking, geen stille ja. Onze vergelijking bekijkt elk geval apart.",
        items: [
          {
            badge: "counted",
            title: "Exacte of bijna-exacte match",
            text: "Zelfde titel en passende artiest. Remasters en albumversies worden genegeerd.",
          },
          {
            badge: "versionNote",
            title: "Andere versie",
            text: "De lijst noemt een live-, akoestische of remixversie in plaats van de versie die jij hebt.",
          },
          {
            badge: "needsLook",
            title: "Mogelijke match",
            text: "Staat apart en telt nooit mee in je hoofdaantal.",
          },
        ],
      },
    },
    manifesto: {
      eyebrow: (edition: number) => `Editie ${edition} in cijfers`,
      songs: (n: number) => `${nlNumber.format(n)} nummers.`,
      artists: (n: number) => `${nlNumber.format(n)} artiesten.`,
      years: (span: string) => `${span}.`,
      body: "De lijst is de lijst. Geen stemming, geen voorspellingen en geen “misschien had het erin gemoeten”. We vergelijken je bibliotheek met de officiële Top 2000 van 2026 en laten precies zien waar je staat.",
      cta: "Vind jouw plek op de lijst",
    },
  },
  setup: {
    eyebrow: "Kies je bronnen",
    titleA: "Wat moeten we checken tegen de",
    titleEm: "Top 2000?",
    intro:
      "Kies de onderdelen van je bibliotheek die je wilt vergelijken. Alles staat standaard aan en je kunt bronnen uitzetten om de controle gericht te houden.",
    panelAria: "Bibliotheekbronnen",
    connectedLabel: "Veilig verbonden",
    demoAccount: "Demolistener",
    appleAccount: "Apple Music-luisteraar",
    demoSub: "Demobibliotheek · voorbeeldgegevens",
    sessionSub: (providerName: string) => `${providerName} · alleen-lezen`,
    loadingTitle: (providerName: string) => `Je ${providerName}-bibliotheek wordt geopend…`,
    loadingText: "Je opgeslagen nummers en de playlists die van jou zijn worden gelezen.",
    appleNote:
      "Apple Music noemt je opgeslagen nummers “Bibliotheeknummers”. Alleen playlists die je kunt bewerken worden meegenomen.",
    errorTitle: "We konden je bibliotheek niet openen",
    libraryTitle: "Jouw bibliotheek",
    sourcesFound: (n: number) => `${n} ${n === 1 ? "bron" : "bronnen"} gevonden`,
    clearAll: "Alles wissen",
    selectAll: "Alles selecteren",
    likedGroupLabel: "Altijd de moeite waard",
    likedHelp: "Elk nummer dat je met een hartje of like hebt opgeslagen.",
    playlistsGroupLabel: "Je playlists",
    playlistsHint: "Alleen van jou of bewerkbaar",
    noPlaylists: (likedName: string) =>
      `Er zijn geen playlists gevonden die van jou zijn of die je kunt bewerken. ${likedName} wordt nog wel gecontroleerd.`,
    countedDuringScan: "Wordt geteld tijdens de controle",
    footerSources: (n: number) => `${n} ${n === 1 ? "bron" : "bronnen"} geselecteerd`,
    footerPickAtLeastOne: "Kies minstens één bron om verder te gaan.",
    footerAboutSongs: (knownTotal: string, hasUnknownTotal: boolean) =>
      hasUnknownTotal
        ? `Ongeveer ${knownTotal}+ nummers om te controleren`
        : `Ongeveer ${knownTotal} nummers om te controleren`,
    checkButton: "Check mijn muziek",
    aside: {
      knowEyebrow: "Goed om te weten",
      knowTitleA: "Jouw bibliotheek blijft",
      knowTitleEm: "van jou.",
      checks: [
        "We vragen alleen leestoegang. Er wordt niets in je account aangepast.",
        "Nummers worden in je browser vergeleken en nooit in een database opgeslagen.",
        "Na het verbreken van de verbinding is je sessie direct gewist.",
      ],
      whatTitle: "Wat telt als “in de lijst”?",
      whatText:
        "Een nummer heeft de juiste titel én een passende artiest nodig. Remasters en albumversies worden genegeerd. Live-, akoestische of remixversies krijgen een aparte opmerking.",
      back: "Gebruik een andere dienst",
    },
  },
  scanning: {
    eyebrow: (providerName: string, edition: number) => `${providerName} · Editie ${edition}`,
    titleError: "De controle heeft even pauze nodig.",
    titleComparingA: "Je muziek wordt vergeleken met",
    titleComparingEm: "de lijst.",
    titleCheckingA: "Je muziek wordt gecontroleerd tegen",
    titleCheckingEm: "de lijst.",
    statusError: "Controle gepauzeerd",
    statusComparing: "Vergelijken met alle 2.000 nummers op de lijst…",
    statusReading: (sourceName: string) => `${sourceName} lezen…`,
    statusFinishing: "Bijna klaar…",
    sourcesDone: (done: number, total: number) => `${done} van ${total} bronnen`,
    percentAria: (percent: number) => `${percent}% voltooid`,
    progressAria: "Voortgang van de controle",
    uniqueSongsFound: "unieke nummers gevonden",
    itemsReadOf: (total: string) => `items gelezen van ${total}`,
    itemsReadUnknown: "items tot nu toe gelezen",
    itemsRead: "items gelezen",
    listEntries: "nummers op de lijst om te vergelijken",
    noticeRateLimited: (providerName: string, seconds: number) =>
      `${providerName} beperkt het aantal aanvragen. Nieuwe poging over ${seconds}s…`,
    noticeRetrying: (providerName: string, seconds: number) =>
      `${providerName} had een tijdelijke storing. Nieuwe poging over ${seconds}s…`,
    noticeRetryingNow: (providerName: string) => `${providerName} had een tijdelijke storing. Nieuwe poging…`,
    errorReconnectTitle: "Je streaming-sessie is verlopen",
    errorSourceTitle: (label: string) => `We konden “${label}” niet helemaal lezen`,
    errorGenericTitle: "We konden de controle niet afronden",
    reconnect: (providerName: string) => `Opnieuw verbinden met ${providerName}`,
    backToSources: "Terug naar bronnen",
    sourceDone: "Klaar",
    sourceScanning: "Nu aan het lezen",
    sourcePaused: "Gepauzeerd",
    sourcePending: "Hierna",
    countRead: (count: string) => `${count} gelezen`,
    countOf: (count: string, total: string) => `${count} / ${total}`,
    foot: "Houd dit tabblad open terwijl we lezen. Je nummers worden in deze browser vergeleken en niet opgeslagen.",
    cancel: "Controle stoppen",
    sourcesAria: "Bronnen die worden gecontroleerd",
  },
  results: {
    header: {
      rescan: "Opnieuw scannen",
      rescanShort: "Opnieuw",
      changeSources: "Bronnen wijzigen",
      disconnect: "Verbinding verbreken",
      disconnectShort: "Loskoppelen",
    },
    hero: {
      eyebrow: (providerName: string, edition: number) =>
        `Jouw resultaat · ${providerName} · Editie ${edition}`,
      zeroNoTracksA: "Nog geen nummers om te",
      zeroNoTracksEm: "vergelijken.",
      zeroTitleA: "Niet op de lijst",
      zeroTitleEm: "dit jaar.",
      titleA: "van je nummers staan",
      titleEm: "op de lijst.",
      summaryMatchedLead: (entries: number, tracks: number) =>
        entries === 1
          ? `Eén vermelding gevonden via ${tracks} ${tracks === 1 ? "nummer" : "nummers"} in je bibliotheek.`
          : `${nlNumber.format(entries)} vermeldingen gevonden via ${tracks} ${tracks === 1 ? "nummer" : "nummers"} in je bibliotheek.`,
      summaryMatchedJoin: "Dat is",
      summaryMatchedStrong: (share: string, edition: number) =>
        `${share}% van de hele Top 2000 van ${edition}`,
      summaryMatchedTail: (total: string) => `— uit ${total} gecontroleerde nummers.`,
      summaryZeroLead: (total: string) =>
        `We hebben ${total} ${total === "1" ? "nummer" : "nummers"} uit je bibliotheek gecontroleerd en geen daarvan staat in de Top 2000.`,
      summaryZeroNearMiss: "Er zijn een paar bijna-treffers om hieronder te bekijken.",
      summaryZeroNoNearMiss: "De lijst is dit jaar onverbiddelijk.",
      statChecked: "Nummers gecheckt",
      statHitRate: "Hitratio",
      statSources: "Bronnen gescand",
      statShare: "Aandeel van de lijst",
      highestEntry: "Je hoogste notering",
      noRank: "Nog geen notering om te tonen. Een andere versie of een mogelijke match is misschien toch de moeite waard.",
    },
    breakdown: {
      eyebrow: "Waar je hits zitten",
      breakdownWord: "playlistoverzicht",
      showAll: (n: number) => `Alle ${n} bronnen tonen`,
      showFewer: "Minder bronnen tonen",
      hitsFrom: (matched: number, total: number) =>
        `${matched === 1 ? "hit" : "hits"} uit ${nlNumber.format(total)} ${total === 1 ? "nummer" : "nummers"}`,
      cardTitleShow: (label: string) => `Toon hits uit ${label}`,
      cardTitleClear: "Klik nogmaals om alle bronnen te tonen",
    },
    tabs: {
      inList: "In de lijst",
      possible: "Mogelijke matches",
      versions: "Andere versie",
      notInList: "Niet in de lijst",
      aria: "Resultaatcategorieën",
    },
    searchPlaceholderList: "Zoek op nummer, artiest of playlist…",
    searchPlaceholderLibrary: "Zoek in je bibliotheek…",
    searchAria: "Resultaten doorzoeken",
    clearSearchAria: "Zoekopdracht wissen",
    filterAria: "Filter op bron",
    allSources: "Alle bronnen",
    sourceOption: (label: string, count: number) => `${label} (${count} ${count === 1 ? "hit" : "hits"})`,
    activeFilters: (tabLabel: string, sourceLabel: string | null, query: string | null) =>
      `“${tabLabel}” wordt getoond${sourceLabel ? ` uit “${sourceLabel}”` : " uit alle bronnen"}${query ? ` met “${query}”` : ""}`,
    clearFilters: "Filters wissen",
    intros: {
      matchesTitle: "Deze tellen mee.",
      matchesBody: (edition: number) =>
        `Elk nummer hieronder staat in de Top 2000 van ${edition}. Staat een nummer in meerdere bronnen, dan zie je het één keer met al je bronnen.`,
      possibleTitle: "Niet meegeteld — wel even bekijken.",
      possibleBody:
        "Deze titels liggen dicht bij een nummer op de lijst en de artiest komt overeen, maar de match is niet zeker genoeg voor je score. Luister de nummers naast elkaar als je het zeker wilt weten.",
      versionsTitle: "Hetzelfde nummer, andere opname.",
      versionsBody:
        "De lijst noemt een specifieke versie — denk aan live, akoestisch of een remix — en jouw bibliotheek heeft een andere. Deze tellen bewust niet mee.",
      notTitle: (edition: number) => `Niet in de Top 2000 van ${edition}.`,
      notBody: (count: number) =>
        `Deze ${nlNumber.format(count)} ${count === 1 ? "nummer staat" : "nummers staan"} niet op de lijst. Handig om nog even na te kijken welk favoriet nummer het net niet heeft gehaald.`,
    },
    empty: {
      noHitsTitle: "Nog geen nummers op de lijst",
      noHitsText:
        "Geen van de gekozen nummers staat in de Top 2000 van 2026. Bekijk de andere tabbladen voor bijna-treffers en andere versies.",
      filteredHitsTitle: "Geen hits met deze filters",
      filteredHitsBefore: "Probeer een andere zoekopdracht of",
      filteredHitsLink: "wis de filters",
      filteredHitsAfter: (count: number) => `om alle ${nlNumber.format(count)} hits te zien.`,
      possibleEmptyTitle: "Geen mogelijke matches",
      possibleEmptyFilteredTitle: "Geen mogelijke matches met deze filters",
      possibleEmptyText: "Elke getelde hit was een zekere match en niets anders kwam in de grijze zone terecht. Dat is een schoon resultaat.",
      possibleEmptyFilteredText: "Wis of pas de filters aan om alles in deze categorie te zien.",
      versionsEmptyTitle: "Geen versieverschillen",
      versionsEmptyFilteredTitle: "Geen versie-opmerkingen met deze filters",
      versionsEmptyText: "Niets in je gekozen bronnen kwam alleen overeen met een nummer op de lijst via een andere versie.",
      versionsEmptyFilteredText: "Wis of pas de filters aan om alles in deze categorie te zien.",
      notEmptyTitle: "Niets over",
      notEmptyFilteredTitle: "Geen nummers met deze filters",
      notEmptyText: "Je hebt geen niet-matchende nummers gevonden — of je hebt niets gescand. Hoe dan ook, er is hier niets om te tonen.",
      notEmptyFilteredText: "Probeer een andere zoekopdracht of wis de filters.",
    },
    rows: {
      inYourLibrary: "In je bibliotheek",
      yourTrack: "Jouw nummer",
      rankAria: (rank: number) => `Positie ${rank}`,
    },
    searchMisc: {
      loadMore: "60 meer tonen",
      remaining: (n: number) => `${n} over`,
    },
    actions: {
      eyebrow: "Gedachten veranderd?",
      title: "Stel een andere mix van bronnen samen.",
      changeSources: "Bronnen wijzigen",
      disconnect: "Verbinding verbreken",
    },
    method: {
      title: "Zo wordt je score geteld",
      before: "Je hoofdaantal telt",
      strong: "unieke vermeldingen in de Top 2000",
      after: (likedLabel: string, edition: number) =>
        `. Een nummer dat in ${likedLabel} en drie playlists staat, telt één keer, met al je bronnen erbij. Mogelijke matches en andere versies tellen nooit mee in je hoofdaantal. Elk nummer is lokaal in je browser vergeleken met de lijst van ${edition}; je streamingbibliotheek is niet opgeslagen.`,
    },
  },
  connection: {
    eyebrow: (providerName: string) => `Veilig aanmelden · ${providerName}`,
    keepOpen: "Houd dit tabblad open",
    appleLoading: "Je Apple Music-bibliotheek wordt geladen…",
    appleLoadingDetail: "Je Bibliotheeknummers en bewerkbare playlists worden gelezen.",
    appleOpening: "Apple Music openen…",
    appleOpeningDetail: "Gebruik het Apple-aanmeldvenster om verder te gaan. Houd dit tabblad open.",
    demoTitle: "Demobibliotheek openen…",
    demoDetail: "De voorbeeldnummers en playlists worden klaargezet.",
    finishing: "Aanmelding afronden…",
    finishingDetail: (providerName: string) =>
      `Je ${providerName}-sessie wordt beveiligd en je account wordt geladen.`,
    loading: (providerName: string) => `Je ${providerName}-bibliotheek wordt geladen…`,
    loadingDetail: "Je opgeslagen nummers en playlists worden gelezen.",
    redirecting: (providerName: string) => `Je wordt naar ${providerName} gebracht…`,
    redirectingDetail: (providerName: string) =>
      `Meld je aan op de beveiligde pagina van ${providerName}. Je komt hier automatisch terug.`,
    preparing: (providerName: string) => `Verbinden met ${providerName}…`,
    preparingDetail: "Er wordt een beveiligde aanmeldsessie voorbereid. Dit kan een paar seconden duren.",
  },
  errors: {
    genericProvider: "je streamingdienst",
    auth: (code: string, providerName: string) => {
      switch (code) {
        case "access_denied":
          return "De aanmelding is geannuleerd. Er is niets uit je bibliotheek gelezen.";
        case "not_configured":
          return `${providerName} is op dit moment niet beschikbaar. Probeer het later opnieuw of gebruik de demobibliotheek.`;
        case "invalid_state":
        case "missing_code":
          return "Deze aanmeldlink is verlopen of kon niet worden gecontroleerd. Probeer het opnieuw.";
        case "reauth_required":
        case "forbidden":
          return `We konden de aanmelding bij ${providerName} niet voltooien. Probeer het opnieuw.`;
        case "provider_error":
          return `De aanmelding bij ${providerName} is niet gelukt. Probeer het opnieuw.`;
        case "network_error":
        case "upstream_error":
          return `We konden ${providerName} niet bereiken om de aanmelding af te ronden. Probeer het over een moment opnieuw.`;
        default:
          return "De aanmelding is niet voltooid. Probeer het opnieuw.";
      }
    },
    overview: (code: string, providerName: string) => {
      switch (code) {
        case "rate_limited":
          return `Het is momenteel druk bij ${providerName}. Probeer het over een paar seconden opnieuw.`;
        case "reauth_required":
          return `Je sessie bij ${providerName} is verlopen. Maak opnieuw verbinding.`;
        case "forbidden":
          return `${providerName} gaf geen toegang tot je bibliotheek. Probeer het later opnieuw.`;
        case "not_found":
          return "Een van je playlists is niet meer beschikbaar.";
        case "not_configured":
          return `${providerName} is op dit moment niet beschikbaar.`;
        case "network_error":
        case "upstream_error":
          return `We konden ${providerName} niet bereiken. Probeer het opnieuw.`;
        default:
          return "We konden je bibliotheek niet openen. Probeer het opnieuw.";
      }
    },
    scan: (code: string, providerName: string) => {
      switch (code) {
        case "rate_limited":
          return `Het is momenteel druk bij ${providerName}. Probeer het over een paar seconden opnieuw.`;
        case "reauth_required":
          return "Je sessie is verlopen. Maak opnieuw verbinding.";
        case "forbidden":
          return `${providerName} gaf geen toegang tot je bibliotheek.`;
        case "not_found":
          return "Een playlist is niet meer beschikbaar.";
        case "network_error":
        case "upstream_error":
          return `De verbinding met ${providerName} werd onderbroken. Probeer het opnieuw.`;
        default:
          return "De controle werd onderbroken. Probeer het opnieuw.";
      }
    },
    apple: (code: string): string => {
      switch (code) {
        case "cancelled":
          return "De Apple Music-aanmelding is geannuleerd.";
        case "unavailable":
          return "Apple Music is op dit moment niet beschikbaar. Probeer het later opnieuw.";
        case "no_token":
          return "Apple Music gaf geen geldige sessie terug. Probeer het opnieuw.";
        default:
          return "De Apple Music-aanmelding kon niet worden voltooid. Zorg dat je bent ingelogd en een actief Apple Music-abonnement hebt.";
      }
    },
    startConnect: (providerName: string) =>
      `We konden de aanmelding bij ${providerName} niet starten. Probeer het opnieuw.`,
    unexpectedUrl: "De aanmelddienst gaf een onverwachte link terug. Probeer het opnieuw.",
    completionFailed: "We konden de aanmelding niet afronden. Probeer het opnieuw.",
    sessionMissing:
      "De aanmelding is gelukt, maar we konden je sessie niet vinden. Controleer of cookies aanstaan en probeer opnieuw te verbinden.",
    signInCancelled: "De aanmelding is geannuleerd. Je kunt het altijd opnieuw proberen.",
    reconnectNotice: "Je sessie is verlopen. Maak opnieuw verbinding om de controle opnieuw uit te voeren.",
  },
  privacy: {
    back: "Terug naar de checker",
    eyebrow: "Privacy & gegevens",
    titleA: "Je bibliotheek wordt gelezen.",
    titleEm: "Niets meer.",
    lead: "Top 2000 Checker is een hulpmiddel dat alleen leest en vergelijkt. Er zijn geen gebruikersaccounts, geen database met nummers en geen tracking- of advertentiescripts. Op deze pagina lees je precies wat er gebeurt als je een streamingdienst verbindt.",
    highlights: [
      { title: "Alleen-lezen", text: "We wijzigen nooit je bibliotheek, playlists of wie je volgt." },
      { title: "Niet opgeslagen", text: "Je nummerlijst staat alleen tijdelijk in het geheugen van je browsertabblad." },
      { title: "Altijd loskoppelen", text: "Je verbinding verbreken wist de tokens en de controle onmiddellijk." },
    ],
    readTitle: "Wat we lezen",
    readList: [
      "Je opgeslagen nummers: Liked Songs op Spotify, Favoriete nummers op Deezer of Bibliotheeknummers op Apple Music.",
      "De playlists die van jou zijn, die je hebt gemaakt of kunt bewerken, plus de nummers daarin. Playlists die je alleen volgt worden niet gescand.",
      "Je basisprofiel-ID en weergavenaam, zodat de app kan tonen wiens bibliotheek verbonden is.",
    ],
    readNote:
      "We vragen niet om e-mailadressen, vrienden, luistergeschiedenis, afspeelbediening of toestemming om iets in je account te wijzigen.",
    processTitle: "Hoe je nummers worden verwerkt",
    processP1:
      "Als je een controle start, vraagt je browser deze app om één pagina met nummers per keer. De server gebruikt je toegangstoken om die pagina op te halen bij je streamingdienst en geeft de nummergegevens direct terug aan je browser. Ze worden niet in een database, op schijf of in logbestanden weggeschreven.",
    processP2:
      "De vergelijking met de 2.000 nummers van de Top 2000 gebeurt volledig in je browser. De nummerlijst en resultaten verdwijnen als je het tabblad sluit of vernieuwt, de verbinding verbreekt of een nieuwe controle start.",
    processP3:
      "Nummergegevens worden naar je streamingdienst gestuurd als onderdeel van de normale API-aanvragen. Je hostingprovider kan standaard serverlogboeken bewaren, zoals IP-adres, tijdstip en opgevraagde URL, om de site te beheren en te beveiligen. Die logboeken bevatten niet je bibliotheek of toegangstokens.",
    cookiesTitle: "Cookies en browseropslag",
    tableHeaders: ["Naam", "Waar", "Waarom"],
    cookieRows: [
      {
        name: "t2k_oauth",
        where: "Versleutelde, HttpOnly-cookie",
        why: "Beveiligt de aanmeldronde. Na aanmelding verwijderd en na 10 minuten verlopen.",
      },
      {
        name: "t2k_oauth_completion",
        where: "Versleutelde, HttpOnly-cookie",
        why: "Geeft een gevalideerde aanmeldcode kortstondig door aan de app terwijl de aanmelding wordt afgerond. Verloopt na 3 minuten.",
      },
      {
        name: "t2k_session",
        where: "Versleutelde, HttpOnly-cookie",
        why: "Bevat je Spotify- of Deezer-toegangstoken voor de huidige sessie. Verloopt na 8 uur of wanneer je de verbinding verbreekt.",
      },
      {
        name: "t2k_apple_music_user_token",
        where: "sessionStorage (alleen Apple Music)",
        why: "Bewaart je Apple Music-gebruikerstoken voor dit browsertabblad, zodat een paginareload niet opnieuw om aanmelding vraagt. Gewist bij sluiten van het tabblad of verbreken van de verbinding.",
      },
      {
        name: "t2k_locale",
        where: "Cookie en localStorage",
        why: "Onthoudt of je de Nederlandse of Engelse versie van de site wilt zien.",
      },
    ],
    cookiesP:
      "Er zijn geen analytische, advertentie- of voorkeurscookies anders dan je taalkeuze. De sessiecookie is versleuteld en geauthenticeerd, zodat de inhoud niet door je browser of derden kan worden gelezen of aangepast.",
    thirdTitle: "Diensten van derden",
    thirdP:
      "Bij het aanmelden word je doorgestuurd naar Spotify, Deezer of Apple. Die diensten verwerken je aanmelding volgens hun eigen privacybeleid. Voor Apple Music laadt de pagina het MusicKit-script van Apple's CDN, alleen wanneer Apple Music beschikbaar is, zodat het Apple-aanmeldvenster kan openen. De Top 2000-lijst is bij de app ingebouwd en er wordt tijdens gebruik geen verzoek naar NPO Radio 2 gestuurd.",
    removeTitle: "Toegang intrekken",
    removeP:
      "Kies Verbinding verbreken in de app om de sessiecookie en een eventueel Apple-token in het tabblad te wissen. Je kunt de toegang van de app ook intrekken via de instellingen voor gekoppelde apps van je streamingaccount (bijvoorbeeld bij Spotify onder “Apps met toegang tot je account”). Daarna werkt de sessie onmiddellijk niet meer.",
    sourceTitle: "Bron & onafhankelijkheid",
    sourceP:
      "De nummerlijst komt uit het NPO Radio 2 Top 2000 editie 2026-werkboek dat bij deze app is meegeleverd. Top 2000 Checker is een onafhankelijk project en is niet verbonden aan, goedgekeurd door of gesponsord door NPO Radio 2, Spotify, Deezer of Apple. Alle merken zijn eigendom van hun respectievelijke eigenaren.",
    updated: "Laatst bijgewerkt: december 2026",
  },
};

export type Messages = typeof nl;

const en: Messages = {
  meta: {
    homeTitle: "Top 2000 Checker — How much of your music made the list?",
    homeDescription:
      "Connect Spotify, Deezer or Apple Music and check whether your Liked Songs and own playlists appear in the NPO Radio 2 Top 2000 2026.",
    privacyTitle: "Privacy & data · Top 2000 Checker",
    privacyDescription:
      "How Top 2000 Checker handles your streaming library, tokens and session data.",
  },
  language: {
    label: "Language",
    dutch: "Nederlands",
    english: "English",
  },
  common: {
    loading: "Warming up the countdown…",
    logoAria: "Top 2000 Checker — home",
    dismissMessage: "Dismiss message",
    tryAgain: "Try again",
    disconnect: "Disconnect",
    stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
    songCount: (n: number) => `${enNumber.format(n)} ${n === 1 ? "song" : "songs"}`,
    sourcesCount: (n: number) => `${n} ${n === 1 ? "source" : "sources"}`,
  },
  nav: {
    howItWorks: "How it works",
    services: "Services",
    privacy: "Privacy",
    home: "Home",
    checkMusic: "Check my music",
    primaryAria: "Primary",
  },
  footer: {
    statementLead: "Your music. The list.",
    statementEm: "One honest check.",
    meta:
      "Song list: NPO Radio 2 Top 2000, editie 2026. Your library is read only, compared in your browser and never saved on our server.",
    privacyLink: "Privacy & data",
    sourceLink: "NPO Radio 2 Top 2000",
    finePrint:
      "Independent project. Not affiliated with NPO Radio 2, Spotify, Deezer or Apple. All trademarks belong to their respective owners.",
  },
  matchTypes: {
    counted: "Counted",
    exact: "Exact",
    close: "Close match",
    needsLook: "Needs a look",
    versionNote: "Version note",
  },
  versionFlags: {
    standard: "standard version",
    live: "live version",
    acoustic: "acoustic version",
    remix: "remix",
    demo: "demo",
    instrumental: "instrumental version",
    acapella: "a cappella version",
    karaoke: "karaoke version",
    cover: "cover",
    reprise: "reprise",
  },
  versionSentence: (listLabel: string, trackLabel: string) =>
    `The list has the ${listLabel}; your track is the ${trackLabel}.`,
  matchReasons: {
    exact: "Exact title and artist match.",
    exactVersioned: (flags: string) => `Same title, artist and ${flags}.`,
    fuzzy: "Near-identical title with a compatible artist credit.",
    possibleTitle: "Similar title and compatible artist — worth a quick check.",
    possibleArtist: "Exact title, but the artist credit only partly overlaps.",
  },
  providers: {
    demo: "Demo library",
    demoAccount: "Demo listener",
    demoSource: "Liked Songs",
  },
  sources: {
    liked: (provider: ProviderId) => {
      if (provider === "deezer") return "Favourite tracks";
      if (provider === "apple") return "Library Songs";
      return "Liked Songs";
    },
    playlist: "Playlist",
    playlistKind: "Playlist",
  },
  landing: {
    hero: {
      eyebrow: (edition: number) => `NPO Radio 2 · Top 2000 · Editie ${edition}`,
      edition: (edition: number) => `Editie ${edition}`,
      trustAria: "Privacy highlights",
      titleA: "How much of",
      titleEm: "your",
      titleB: "music made the Top 2000?",
      lead: (count: string) =>
        `Connect your streaming account. We check every song you've liked and every track in your own playlists against all ${count} songs on this year's list.`,
      demoCta: "Explore the demo",
      trust: ["Read-only access", "Library never stored", "Results in seconds"],
      exampleResult: "Example result",
      hitsLabel: "hits",
      checkedStamp: "checked",
      rowRoadtrip: "Roadtrip",
      rowDutch: "Dutch classics",
      hitBadge: "Hit",
      exampleSongSub: (source: string) => `Danny Vera · in ${source}`,
      andMore: (n: number) => `…and ${enNumber.format(n)} more`,
      stickerA: "Your music,",
      stickerB: "the list.",
    },
    ticker: ["2,000 songs", "Liked Songs", "Your own playlists", "One honest check", "Editie 2026"],
    providersSection: {
      eyebrow: "Pick your service",
      titleA: "Where does",
      titleEm: "your",
      titleB: "music live?",
      side: "Read-only access. We never change your library or follow anyone.",
      popular: "Most popular",
      starting: "Starting…",
      spotifyDesc: "Liked Songs and playlists you own or collaborate on.",
      deezerDesc: "Favourite tracks and the playlists you created.",
      appleDesc: "Library Songs and playlists you can edit.",
      continueSpotify: "Continue with Spotify",
      continueDeezer: "Continue with Deezer",
      continueApple: "Continue with Apple Music",
      openingApple: "Opening Apple sign-in…",
      requiresSubscription: "Requires subscription",
      emptyTitle: "No streaming services available yet",
      emptyText:
        "Streaming sign-in isn't available here yet. You can still explore the demo library below.",
      footnote:
        "Only services that are available right now are shown. Connections are read-only and never ask for write or playback permissions.",
      demoStrong: "Just here to look around?",
      demoText: "The demo library works without any account and shows every part of the result.",
      demoButton: "Open demo library",
    },
    how: {
      eyebrow: "How it works",
      titleA: "From your library to the countdown in",
      titleEm: "three steps.",
      steps: [
        {
          title: "Connect securely",
          text: "Sign in with your streaming account. We only request permission to read your saved music and playlists.",
        },
        {
          title: "Choose what to check",
          text: "Liked Songs are included automatically. Tick the playlists you want to compare — playlists you merely follow are left out.",
        },
        {
          title: "See every hit",
          text: "Each match is shown with its list position, the playlists it appears in and a clear note when something is only a near match.",
        },
      ],
      match: {
        eyebrow: "Matching, minus the guesswork",
        titleA: "Same song? Or just the",
        titleEm: "same title?",
        body: "Covers by other artists shouldn't count. A remaster should. A live version deserves a note, not a silent yes. Our matcher treats each case on its own merits.",
        items: [
          {
            badge: "counted",
            title: "Exact or close match",
            text: "Same title and compatible artist. Remasters and album labels are ignored.",
          },
          {
            badge: "versionNote",
            title: "Different version",
            text: "A live, acoustic or remix version is listed instead of the one you have.",
          },
          {
            badge: "needsLook",
            title: "Possible match",
            text: "Kept separate and never added to your headline count.",
          },
        ],
      },
    },
    manifesto: {
      eyebrow: (edition: number) => `Editie ${edition} in numbers`,
      songs: (n: number) => `${enNumber.format(n)} songs.`,
      artists: (n: number) => `${enNumber.format(n)} artists.`,
      years: (span: string) => `${span}.`,
      body: "The list is the list. No voting, no predictions and no “maybe it should be in there”. We compare your library against the official 2026 Top 2000 and show you exactly where you landed.",
      cta: "Find your place on the list",
    },
  },
  setup: {
    eyebrow: "Choose your sources",
    titleA: "What should we check against the",
    titleEm: "Top 2000?",
    intro:
      "Pick the parts of your library you want to compare. Everything is selected by default and you can switch sources off to keep the scan focused.",
    panelAria: "Library sources",
    connectedLabel: "Connected securely",
    demoAccount: "Demo listener",
    appleAccount: "Apple Music listener",
    demoSub: "Demo library · sample data",
    sessionSub: (providerName: string) => `${providerName} · read-only`,
    loadingTitle: (providerName: string) => `Opening your ${providerName} library…`,
    loadingText: "Reading your saved songs and the playlists you own.",
    appleNote:
      "Apple Music calls your saved songs “Library Songs”. Only playlists you can edit are included.",
    errorTitle: "We couldn't open your library",
    libraryTitle: "Your library",
    sourcesFound: (n: number) => `${n} ${n === 1 ? "source" : "sources"} found`,
    clearAll: "Clear all",
    selectAll: "Select all",
    likedGroupLabel: "Always worth checking",
    likedHelp: "Every song you saved with a heart or like.",
    playlistsGroupLabel: "Your playlists",
    playlistsHint: "Owned or editable only",
    noPlaylists: (likedName: string) =>
      `No playlists you own or can edit were found. ${likedName} will still be checked.`,
    countedDuringScan: "Counted during scan",
    footerSources: (n: number) => `${n} ${n === 1 ? "source" : "sources"} selected`,
    footerPickAtLeastOne: "Pick at least one source to continue.",
    footerAboutSongs: (knownTotal: string, hasUnknownTotal: boolean) =>
      hasUnknownTotal
        ? `About ${knownTotal}+ songs to check`
        : `About ${knownTotal} songs to check`,
    checkButton: "Check my music",
    aside: {
      knowEyebrow: "Good to know",
      knowTitleA: "Your library stays",
      knowTitleEm: "yours.",
      checks: [
        "We only ask for read access. Nothing in your account is changed.",
        "Songs are compared in your browser and never written to a database.",
        "Disconnecting clears the session immediately.",
      ],
      whatTitle: "What counts as “in the list”?",
      whatText:
        "A song needs the right title and a compatible artist. Remasters and album labels are ignored. Live, acoustic or remix versions are flagged separately.",
      back: "Use a different service",
    },
  },
  scanning: {
    eyebrow: (providerName: string, edition: number) => `${providerName} · Editie ${edition}`,
    titleError: "The scan needs a moment.",
    titleComparingA: "Comparing your music with",
    titleComparingEm: "the list.",
    titleCheckingA: "Checking your music against",
    titleCheckingEm: "the list.",
    statusError: "Scan paused",
    statusComparing: "Comparing with all 2,000 songs on the list…",
    statusReading: (sourceName: string) => `Reading ${sourceName}…`,
    statusFinishing: "Finishing up…",
    sourcesDone: (done: number, total: number) => `${done} of ${total} sources`,
    percentAria: (percent: number) => `${percent}% complete`,
    progressAria: "Scan progress",
    uniqueSongsFound: "unique songs found",
    itemsReadOf: (total: string) => `items read of ${total}`,
    itemsReadUnknown: "items read so far",
    itemsRead: "items read",
    listEntries: "list entries to compare",
    noticeRateLimited: (providerName: string, seconds: number) =>
      `${providerName} is limiting requests. Retrying in ${seconds}s…`,
    noticeRetrying: (providerName: string, seconds: number) =>
      `${providerName} had a temporary hiccup. Retrying in ${seconds}s…`,
    noticeRetryingNow: (providerName: string) => `${providerName} had a temporary hiccup. Retrying…`,
    errorReconnectTitle: "Your streaming session has expired",
    errorSourceTitle: (label: string) => `We couldn't finish reading “${label}”`,
    errorGenericTitle: "We couldn't finish the scan",
    reconnect: (providerName: string) => `Reconnect ${providerName}`,
    backToSources: "Back to sources",
    sourceDone: "Finished",
    sourceScanning: "Reading now",
    sourcePaused: "Paused",
    sourcePending: "Up next",
    countRead: (count: string) => `${count} read`,
    countOf: (count: string, total: string) => `${count} / ${total}`,
    foot: "Keep this tab open while we read. Your songs are compared in this browser and are not saved.",
    cancel: "Cancel scan",
    sourcesAria: "Sources being checked",
  },
  results: {
    header: {
      rescan: "Rescan",
      rescanShort: "Rescan",
      changeSources: "Change sources",
      disconnect: "Disconnect",
      disconnectShort: "Exit",
    },
    hero: {
      eyebrow: (providerName: string, edition: number) =>
        `Your result · ${providerName} · Editie ${edition}`,
      zeroNoTracksA: "No songs to compare",
      zeroNoTracksEm: "just yet.",
      zeroTitleA: "Not on the list",
      zeroTitleEm: "this year.",
      titleA: "of your songs made",
      titleEm: "the list.",
      summaryMatchedLead: (entries: number, tracks: number) =>
        entries === 1
          ? `One entry matched by ${tracks} ${tracks === 1 ? "song" : "songs"} in your library.`
          : `${enNumber.format(entries)} entries matched by ${tracks} ${tracks === 1 ? "song" : "songs"} in your library.`,
      summaryMatchedJoin: "That's",
      summaryMatchedStrong: (share: string, edition: number) =>
        `${share}% of the entire ${edition} Top 2000`,
      summaryMatchedTail: (total: string) => `— from ${total} songs checked.`,
      summaryZeroLead: (total: string) =>
        `We checked ${total} ${total === "1" ? "song" : "songs"} from your library and none of them landed in the Top 2000.`,
      summaryZeroNearMiss: "There are a few near misses to inspect below.",
      summaryZeroNoNearMiss: "The list is unforgiving this year.",
      statChecked: "Songs checked",
      statHitRate: "Hit rate",
      statSources: "Sources scanned",
      statShare: "Share of the list",
      highestEntry: "Your highest entry",
      noRank:
        "No rank to show yet. A different version or a possible match might still be worth a look.",
    },
    breakdown: {
      eyebrow: "Where your hits live",
      breakdownWord: "playlist breakdown",
      showAll: (n: number) => `Show all ${n} sources`,
      showFewer: "Show fewer sources",
      hitsFrom: (matched: number, total: number) =>
        `${matched === 1 ? "hit" : "hits"} from ${enNumber.format(total)} ${total === 1 ? "song" : "songs"}`,
      cardTitleShow: (label: string) => `Show hits from ${label}`,
      cardTitleClear: "Click again to show all sources",
    },
    tabs: {
      inList: "In the list",
      possible: "Possible matches",
      versions: "Different version",
      notInList: "Not in the list",
      aria: "Result categories",
    },
    searchPlaceholderList: "Search by song, artist or playlist…",
    searchPlaceholderLibrary: "Search your library…",
    searchAria: "Search results",
    clearSearchAria: "Clear search",
    filterAria: "Filter by source",
    allSources: "All sources",
    sourceOption: (label: string, count: number) => `${label} (${count} ${count === 1 ? "hit" : "hits"})`,
    activeFilters: (tabLabel: string, sourceLabel: string | null, query: string | null) =>
      `Showing “${tabLabel}”${sourceLabel ? ` from “${sourceLabel}”` : " across all sources"}${query ? ` matching “${query}”` : ""}`,
    clearFilters: "Clear filters",
    intros: {
      matchesTitle: "These count.",
      matchesBody: (edition: number) =>
        `Each song below is in the ${edition} Top 2000. If one song appears in several sources, it is shown once with all of its sources.`,
      possibleTitle: "Not counted — worth a look.",
      possibleBody:
        "These titles are close to a list entry and the artist is compatible, but the match isn't certain enough to put in your score. Play the songs side by side if you want to be sure.",
      versionsTitle: "Same song, different recording.",
      versionsBody:
        "The list names a specific version — think live, acoustic or remix — and your library has another one. These are left out of your count on purpose.",
      notTitle: (edition: number) => `Not in the ${edition} Top 2000.`,
      notBody: (count: number) =>
        `These ${enNumber.format(count)} ${count === 1 ? "song doesn't" : "songs don't"} appear on the list. Handy for double-checking a favourite that didn't make it.`,
    },
    empty: {
      noHitsTitle: "No songs in the list yet",
      noHitsText:
        "None of the songs you selected made the 2026 list. Check the other tabs for near misses and different versions.",
      filteredHitsTitle: "No hits match these filters",
      filteredHitsBefore: "Try a different search or",
      filteredHitsLink: "clear the filters",
      filteredHitsAfter: (count: number) => `to see all ${enNumber.format(count)} hits.`,
      possibleEmptyTitle: "No uncertain matches",
      possibleEmptyFilteredTitle: "No possible matches under these filters",
      possibleEmptyText:
        "Every counted hit was a confident match, and nothing else landed in the grey area. That's a clean result.",
      possibleEmptyFilteredText: "Clear or change the filters to see everything in this category.",
      versionsEmptyTitle: "No version differences",
      versionsEmptyFilteredTitle: "No version notes under these filters",
      versionsEmptyText:
        "Nothing in your selected sources matched a list song only by a different version.",
      versionsEmptyFilteredText: "Clear or change the filters to see everything in this category.",
      notEmptyTitle: "Nothing left over",
      notEmptyFilteredTitle: "No songs match these filters",
      notEmptyText:
        "You scanned no unmatched songs — or you didn't scan anything. Either way, there's nothing to show here.",
      notEmptyFilteredText: "Try a different search or clear the filters.",
    },
    rows: {
      inYourLibrary: "In your library",
      yourTrack: "Your track",
      rankAria: (rank: number) => `Rank ${rank}`,
    },
    searchMisc: {
      loadMore: "Show 60 more",
      remaining: (n: number) => `${n} remaining`,
    },
    actions: {
      eyebrow: "Changed your mind?",
      title: "Scan a different mix of sources.",
      changeSources: "Change sources",
      disconnect: "Disconnect",
    },
    method: {
      title: "How this score is counted",
      before: "Your headline number counts",
      strong: "unique Top 2000 entries",
      after: (likedLabel: string, edition: number) =>
        `. A song that appears in ${likedLabel} and three playlists counts once, with every source shown. Possible matches and different versions never enter the main count. Every song was compared locally in your browser against the ${edition} list; your streaming library was not saved.`,
    },
  },
  connection: {
    eyebrow: (providerName: string) => `Secure sign-in · ${providerName}`,
    keepOpen: "Keep this tab open",
    appleLoading: "Loading your Apple Music library…",
    appleLoadingDetail: "Reading your Library Songs and editable playlists.",
    appleOpening: "Opening Apple Music…",
    appleOpeningDetail: "Use the Apple sign-in window to continue. Keep this tab open.",
    demoTitle: "Opening the demo library…",
    demoDetail: "Preparing the sample songs and playlists.",
    finishing: "Finishing sign-in…",
    finishingDetail: (providerName: string) =>
      `Securing your ${providerName} session and loading your account.`,
    loading: (providerName: string) => `Loading your ${providerName} library…`,
    loadingDetail: "Reading your saved songs and playlists.",
    redirecting: (providerName: string) => `Taking you to ${providerName}…`,
    redirectingDetail: (providerName: string) =>
      `Sign in on ${providerName}'s secure page. You'll return here automatically.`,
    preparing: (providerName: string) => `Connecting to ${providerName}…`,
    preparingDetail: "Preparing a secure sign-in session. This can take a few seconds.",
  },
  errors: {
    genericProvider: "your streaming service",
    auth: (code: string, providerName: string) => {
      switch (code) {
        case "access_denied":
          return "Sign-in was cancelled. Nothing from your library was read.";
        case "not_configured":
          return `${providerName} isn't available right now. Please try again later or explore the demo library.`;
        case "invalid_state":
        case "missing_code":
          return "That sign-in link expired or couldn't be verified. Please try connecting again.";
        case "reauth_required":
        case "forbidden":
          return `We couldn't finish signing in with ${providerName}. Please try again.`;
        case "provider_error":
          return `Sign-in with ${providerName} didn't go through. Please try again.`;
        case "network_error":
        case "upstream_error":
          return `We couldn't reach ${providerName} to finish signing in. Please try again in a moment.`;
        default:
          return "Sign-in didn't complete. Please try again.";
      }
    },
    overview: (code: string, providerName: string) => {
      switch (code) {
        case "rate_limited":
          return `${providerName} is busy right now. Please try again in a few seconds.`;
        case "reauth_required":
          return `Your ${providerName} session has expired. Please reconnect.`;
        case "forbidden":
          return `${providerName} didn't allow access to your library. Please try again later.`;
        case "not_found":
          return "One of your playlists is no longer available.";
        case "not_configured":
          return `${providerName} isn't available right now.`;
        case "network_error":
        case "upstream_error":
          return `We couldn't reach ${providerName}. Please try again.`;
        default:
          return "We couldn't open your library. Please try again.";
      }
    },
    scan: (code: string, providerName: string) => {
      switch (code) {
        case "rate_limited":
          return `${providerName} is busy right now. Please try again in a few seconds.`;
        case "reauth_required":
          return "Your session has expired. Please reconnect.";
        case "forbidden":
          return `${providerName} didn't allow access to your library.`;
        case "not_found":
          return "A playlist is no longer available.";
        case "network_error":
        case "upstream_error":
          return `The connection to ${providerName} was interrupted. Please try again.`;
        default:
          return "The scan was interrupted. Please try again.";
      }
    },
    apple: (code: string) => {
      switch (code) {
        case "cancelled":
          return "Apple Music sign-in was cancelled.";
        case "unavailable":
          return "Apple Music isn't available right now. Please try again later.";
        case "no_token":
          return "Apple Music didn't return a valid session. Please try again.";
        default:
          return "Apple Music sign-in could not be completed. Make sure you are signed in and have an active Apple Music subscription.";
      }
    },
    startConnect: (providerName: string) =>
      `We couldn't start sign-in with ${providerName}. Please try again.`,
    unexpectedUrl: "The sign-in service returned an unexpected link. Please try again.",
    completionFailed: "We couldn't finish signing in. Please try again.",
    sessionMissing:
      "Sign-in finished, but we couldn't find your session. Make sure cookies are enabled and try connecting again.",
    signInCancelled: "Sign-in was cancelled. You can try again whenever you're ready.",
    reconnectNotice: "Your session expired. Reconnect below to run the check again.",
  },
  privacy: {
    back: "Back to the checker",
    eyebrow: "Privacy & data",
    titleA: "Your library is read.",
    titleEm: "Nothing more.",
    lead: "Top 2000 Checker is a read-only comparison tool. There are no user accounts, no database of songs and no tracking or advertising scripts. This page explains exactly what happens when you connect a streaming service.",
    highlights: [
      { title: "Read-only", text: "We never modify your library, playlists or follows." },
      { title: "Not stored", text: "Your song list is only held in memory in your browser tab." },
      { title: "Disconnect anytime", text: "Clearing the session removes the tokens and the scan immediately." },
    ],
    readTitle: "What we read",
    readList: [
      "Your saved songs: Liked Songs on Spotify, Favourite tracks on Deezer, or Library Songs on Apple Music.",
      "The playlists you own, created or can edit, plus the tracks inside them. Playlists you merely follow are not scanned.",
      "Your basic profile identifier and display name so the app can show whose library is connected.",
    ],
    readNote:
      "We do not request email addresses, friends, listening history, playback control or any permission that can change your account.",
    processTitle: "How your songs are processed",
    processP1:
      "When you start a scan, your browser asks this app's server for one page of songs at a time. The server uses your access token to fetch that page from your streaming provider and immediately passes the song details back to your browser. It does not write them to a database, disk or log.",
    processP2:
      "The comparison with the 2,000 songs of the Top 2000 happens entirely in your browser. The song list and results disappear when you close or refresh the tab, disconnect, or start a new scan.",
    processP3:
      "Song metadata is sent to your streaming provider as part of the normal API requests. Your hosting provider may keep standard server access logs, such as IP address, time and requested URL, to operate and secure the site. Those logs do not contain your library or access tokens.",
    cookiesTitle: "Cookies and browser storage",
    tableHeaders: ["Name", "Where", "Why"],
    cookieRows: [
      {
        name: "t2k_oauth",
        where: "Encrypted, HTTP-only cookie",
        why: "Protects the sign-in round trip. Deleted after sign-in and expires after 10 minutes.",
      },
      {
        name: "t2k_oauth_completion",
        where: "Encrypted, HTTP-only cookie",
        why: "Briefly hands a validated sign-in code to the app while sign-in is completed. Expires after 3 minutes.",
      },
      {
        name: "t2k_session",
        where: "Encrypted, HTTP-only cookie",
        why: "Holds your Spotify or Deezer access token for the current session. Expires after 8 hours or when you disconnect.",
      },
      {
        name: "t2k_apple_music_user_token",
        where: "sessionStorage (Apple Music only)",
        why: "Keeps your Apple Music user token for this browser tab so a page refresh does not ask you to sign in again. Cleared when the tab closes or you disconnect.",
      },
      {
        name: "t2k_locale",
        where: "Cookie and localStorage",
        why: "Remembers whether you prefer the Dutch or English version of the site.",
      },
    ],
    cookiesP:
      "There are no analytics, advertising or preference cookies other than your language choice. The session cookie is encrypted and authenticated so its contents cannot be read or altered by your browser or by third parties.",
    thirdTitle: "Third-party services",
    thirdP:
      "Signing in sends you to Spotify, Deezer or Apple. Those services process your sign-in under their own privacy policies. For Apple Music, the page loads Apple's MusicKit script from Apple's CDN, only when Apple Music is available, so the Apple sign-in window can open. The Top 2000 song list is bundled with the app and no request is made to NPO Radio 2 while you use it.",
    removeTitle: "Removing access",
    removeP:
      "Choose Disconnect in the app to clear the session cookie and any Apple token held in the tab. You can also revoke the app's access from your streaming account's connected-apps settings (for example, Spotify's “Apps with access to your account”). Revoking access there makes the session unusable immediately.",
    sourceTitle: "Source & independence",
    sourceP:
      "The song list comes from the NPO Radio 2 Top 2000 editie 2026 workbook supplied with this app. Top 2000 Checker is an independent project and is not affiliated with, endorsed by or sponsored by NPO Radio 2, Spotify, Deezer or Apple. All trademarks belong to their respective owners.",
    updated: "Last updated: December 2026",
  },
};

export const messages: Record<Locale, Messages> = { nl, en };
