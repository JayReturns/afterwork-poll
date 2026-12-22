import type { MessageSchema } from './en'

const de: MessageSchema = {
  app: {
    tagline: 'Date Poll — gemeinsam einen Termin finden',
    version: 'Version {version}',
    newPoll: 'Neue Umfrage',
    language: 'Sprache',
    toLightTheme: 'Zum hellen Design wechseln',
    toDarkTheme: 'Zum dunklen Design wechseln',
  },
  common: {
    loadingPoll: 'Umfrage wird geladen.',
    closed: 'Geschlossen',
    openForVotes: 'Offen für Stimmen',
    results: 'Ergebnisse',
    copy: 'Kopieren',
    copied: 'Kopiert',
    cancel: 'Abbrechen',
  },
  auth: {
    signOut: 'Abmelden',
    signedInAs: 'Angemeldet als {name}',
    ssoNotConfigured:
      'Die Admin-Anmeldung ist auf diesem Server nicht konfiguriert. Setze OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET und OIDC_REDIRECT_URI, um sie zu aktivieren.',
  },
  home: {
    title: 'Terminumfrage erstellen',
    subtitle: 'Wähle ein paar Termine, teile einen Link und lasse alle abstimmen.',
    titleLabel: 'Worum geht es in dieser Umfrage?',
    titlePlaceholder: 'z. B. Teamessen',
    titleRequired: 'Bitte gib der Umfrage einen Titel.',
    descriptionLabel: 'Beschreibung (optional)',
    descriptionPlaceholder: 'Was die Teilnehmer wissen sollten',
    datesHeading: 'Termine zur Abstimmung',
    datesHint:
      'Klicke auf jeden Tag, den du auswählen möchtest. Klicke einen ausgewählten Tag erneut an, um ihn zu entfernen.',
    noDates: 'Noch keine Termine. Klicke oben im Kalender auf den ersten Tag.',
    datesRequired: 'Füge mindestens einen Termin zur Abstimmung hinzu.',
    createFailed: 'Die Umfrage konnte nicht erstellt werden.',
    create: 'Umfrage erstellen',
    linksHint:
      'Du erhältst zwei Links: einen zum Teilen mit den Teilnehmern und einen privaten Admin-Link.',
    createdTitle: 'Umfrage erstellt',
    createdHint:
      'Speichere jetzt den Admin-Link — er ist die einzige Möglichkeit, als Ersteller die Ergebnisse zu sehen oder die Umfrage zu schließen.',
    adminLinkWarning:
      'Der Admin-Link wird nur einmal angezeigt. Wenn du ihn verlierst, kannst du ihn nicht wiederherstellen.',
    shareLink: 'Link zum Teilen',
    shareHint:
      'Sende diesen Link an die Teilnehmer. Sie geben einen Namen ein und stimmen für jeden Termin mit Ja / Vielleicht / Nein ab.',
    adminLink: 'Admin-Link (vertraulich behandeln)',
    adminLinkHint:
      'Über diesen Link siehst du immer die Ergebnisse und kannst die Umfrage schließen.',
    pollLinkLabel: 'Umfrage-Link für Teilnehmer',
    adminLinkLabel: 'Privater Admin-Link',
    copyPollLink: 'Den Umfrage-Link kopieren',
    copyAdminLink: 'Den Admin-Link kopieren',
    copyFailed:
      'Kopieren in die Zwischenablage nicht möglich. Markiere den Link und kopiere ihn manuell.',
    createAnother: 'Weitere Umfrage erstellen',
  },
  poll: {
    notFound: 'Diese Umfrage existiert nicht. Überprüfe den Link und versuche es erneut.',
    loadFailed: 'Die Umfrage konnte nicht geladen werden.',
    votedThanks:
      'Danke für deine Stimme! Deine Stimme ist endgültig. Hier sind die aktuellen Ergebnisse:',
    nameLabel: 'Dein Name',
    nameRequired: 'Bitte gib deinen Namen ein.',
    unanswered: 'Bitte beantworte jeden Termin (noch {count}).',
    submitFailed: 'Deine Stimme konnte nicht abgegeben werden.',
    submit: 'Stimme abgeben',
    hiddenHint:
      'Die Ergebnisse bleiben verborgen, bis du abstimmst, und jede Person kann nur einmal abstimmen.',
    alreadyVoted:
      'Du hast in dieser Umfrage bereits abgestimmt und kannst daher die Ergebnisse sehen.',
    closedInfo: 'Diese Umfrage ist geschlossen. Dies sind die endgültigen Ergebnisse.',
  },
  admin: {
    notFound: 'Diese Umfrage existiert nicht. Überprüfe den Admin-Link.',
    invalidToken: 'Dieser Admin-Link ist ungültig. Überprüfe, ob du ihn vollständig kopiert hast.',
    loadFailed: 'Die Umfrage konnte nicht geladen werden.',
    closeFailed: 'Die Umfrage konnte nicht geschlossen werden.',
    copyFailed: 'Kopieren in die Zwischenablage nicht möglich.',
    voters: 'Teilnehmer',
    voter: 'Teilnehmer',
    manage: 'Verwalten',
    copyParticipantLink: 'Teilnehmer-Link kopieren',
    copyParticipantLinkAria: 'Den Teilnehmer-Link kopieren',
    closePoll: 'Umfrage schließen',
    closeDialogTitle: 'Diese Umfrage schließen?',
    closeDialogText:
      'Nach dem Schließen werden keine weiteren Stimmen akzeptiert und die Ergebnisse sind für alle mit dem Umfrage-Link sichtbar. Dies kann nicht rückgängig gemacht werden.',
  },
  vote: {
    yes: 'Ja',
    maybe: 'Vielleicht',
    no: 'Nein',
    caption: 'Deine Stimme pro Termin',
    date: 'Termin',
    choiceFor: '{choice} für {date}',
  },
  adminOverview: {
    title: 'Alle Umfragen',
    subtitle: 'Alle Umfragen auf diesem Server suchen und verwalten.',
    loading: 'Umfragen werden geladen.',
    searchLabel: 'Umfragen durchsuchen',
    searchPlaceholder: 'Titel, Beschreibung oder Umfrage-ID',
    loadFailed: 'Die Umfragen konnten nicht geladen werden.',
    empty: 'Es wurden noch keine Umfragen erstellt.',
    noResults: 'Keine Umfragen entsprechen deiner Suche.',
    pollFound: '{count} Umfrage gefunden',
    pollsFound: '{count} Umfragen gefunden',
    created: 'Erstellt am {date}',
    dates: 'Termine',
    date: 'Termin',
    votes: 'Stimmen',
    vote: 'Stimme',
    copyVoteLink: 'Umfrage-Link kopieren',
    copyAdminLink: 'Admin-Link kopieren',
    linksHeading: 'Links',
    voteLinkLabel: 'Umfrage-Link (zum Teilen mit Teilnehmern)',
    adminLinkLabel: 'Admin-Link für diese Umfrage',
    backToOverview: 'Zurück zu allen Umfragen',
    notFound: 'Diese Umfrage existiert nicht.',
  },
  results: {
    ariaLabel: 'Abstimmungsergebnisse nach Datum',
    caption: 'Stimmen pro Teilnehmer und Datum',
    participant: 'Teilnehmer',
    totals: 'Ja / Vielleicht / Nein',
    noVotes: 'Noch keine Stimmen.',
    bestSingle: 'Die hervorgehobene Spalte hat derzeit die meisten Ja-Stimmen.',
    bestTie: 'Die hervorgehobenen Spalten liegen derzeit gleichauf bei den meisten Ja-Stimmen.',
  },
}

export default de
