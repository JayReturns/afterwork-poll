const en = {
  app: {
    tagline: 'Date Poll — pick a date together',
    newPoll: 'New poll',
    language: 'Language',
    toLightTheme: 'Switch to light theme',
    toDarkTheme: 'Switch to dark theme',
  },
  common: {
    loadingPoll: 'Loading poll.',
    closed: 'Closed',
    openForVotes: 'Open for votes',
    results: 'Results',
    copy: 'Copy',
    copied: 'Copied',
    cancel: 'Cancel',
  },
  home: {
    title: 'Create a date poll',
    subtitle: 'Pick a few dates, share one link, and let everyone vote.',
    titleLabel: 'What is this poll about?',
    titlePlaceholder: 'e.g. Team dinner',
    titleRequired: 'Please give the poll a title.',
    descriptionLabel: 'Description (optional)',
    descriptionPlaceholder: 'Anything participants should know',
    datesHeading: 'Dates to vote on',
    datesHint: 'Click every day you want to include. Click a selected day again to remove it.',
    noDates: 'No dates yet. Click the first one on the calendar above.',
    datesRequired: 'Add at least one date to vote on.',
    createFailed: 'Could not create the poll.',
    create: 'Create poll',
    linksHint:
      'You will get two links: one to share with participants and one private admin link.',
    createdTitle: 'Poll created',
    createdHint:
      'Save the admin link now — it is the only way to see results as the creator or close the poll.',
    adminLinkWarning:
      'The admin link is shown only once. If you lose it, you cannot recover it.',
    shareLink: 'Share link',
    shareHint:
      'Send this link to the participants. They enter a name and vote yes / maybe / no for each date.',
    adminLink: 'Admin link (keep private)',
    adminLinkHint: 'This link always shows the results and lets you close the poll.',
    pollLinkLabel: 'Poll link for participants',
    adminLinkLabel: 'Private admin link',
    copyPollLink: 'Copy the poll link',
    copyAdminLink: 'Copy the admin link',
    copyFailed: 'Could not copy to clipboard. Select the link and copy it manually.',
    createAnother: 'Create another poll',
  },
  poll: {
    notFound: 'This poll does not exist. Check the link and try again.',
    loadFailed: 'Could not load the poll.',
    votedThanks:
      'Thanks for voting! Your vote is final. Here are the current results:',
    nameLabel: 'Your name',
    nameRequired: 'Please enter your name.',
    unanswered: 'Please answer every date ({count} left).',
    submitFailed: 'Could not submit your vote.',
    submit: 'Submit vote',
    hiddenHint:
      'Results stay hidden until you vote, and each person can vote only once.',
    alreadyVoted: 'You have already voted in this poll, so you can see the results.',
    closedInfo: 'This poll is closed. These are the final results.',
  },
  admin: {
    notFound: 'This poll does not exist. Check the admin link.',
    invalidToken: 'This admin link is invalid. Check that you copied it fully.',
    loadFailed: 'Could not load the poll.',
    closeFailed: 'Could not close the poll.',
    copyFailed: 'Could not copy to clipboard.',
    voters: 'voters',
    voter: 'voter',
    manage: 'Manage',
    copyParticipantLink: 'Copy participant link',
    copyParticipantLinkAria: 'Copy the participant link',
    closePoll: 'Close poll',
    closeDialogTitle: 'Close this poll?',
    closeDialogText:
      'Once closed, no further votes are accepted and the results become visible to everyone with the poll link. This cannot be undone.',
  },
  vote: {
    yes: 'Yes',
    maybe: 'Maybe',
    no: 'No',
    answerFor: 'Answer for {date}',
  },
  results: {
    ariaLabel: 'Vote results by date',
    caption: 'Votes per participant and date',
    participant: 'Participant',
    totals: 'Yes / Maybe / No',
    noVotes: 'No votes yet.',
    bestSingle: 'Highlighted column currently has the most yes votes.',
    bestTie: 'Highlighted columns currently tie for the most yes votes.',
  },
}

export type MessageSchema = typeof en

export default en
