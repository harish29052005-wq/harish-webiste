// Every fixed piece of interface text, shown through t(). A new text also needs its
// translation in each file of src/data/translations.
export const UI = {
  navHome: 'Home', navAbout: 'About', navExperience: 'Experience', navProjects: 'Projects', navSkills: 'Skills',
  navEducation: 'Education', navContact: 'Contact', language: 'Language',
  openMenu: 'Open menu', closeMenu: 'Close menu',

  loading: 'Loading portfolio',

  seeProjects: 'See my projects', heroGreeting: "Hey, I'm", emailMe: 'Email me',

  aboutStatement: 'Building real software for real people, from secure backends to live cloud infrastructure.',
  viewResume: 'View resume',

  expertiseTitle: 'Systems, security and craft', expertiseLede: 'Pick a group to see the tools I use for it.',
  tools: 'tools', spinHint: 'Drag to spin. Tap a tool to see its group.',
  allRepos: 'All repositories', openProject: 'Open project',

  school: 'School', college: 'College', degree: 'Degree',

  recognitionTitle: 'Wins, ranks and recognition', ranksTitle: 'Ranks and competitions', certificatesTitle: 'Certifications',


  experienceTitle: "Where I've worked", dateTo: 'to', present: 'present', months: 'months', years: 'yr',
  fullTime: 'Full-time', partTime: 'Part-time', internship: 'Internship', contract: 'Contract',
  freelance: 'Freelance', volunteer: 'Volunteer', onsite: 'On-site', remote: 'Remote', hybrid: 'Hybrid',
  viewDocument: 'View document',

  projectsTitle: 'Things I have built',
  shipped: 'Shipped', inProgress: 'In progress', maintained: 'Maintained', archived: 'Archived', planned: 'Planned',
  closeProject: 'Close project', builtWith: 'Built with', openLive: 'Open live site', getApp: 'Get the app',
  viewCode: 'View code on GitHub', watchYoutube: 'Watch on YouTube', demoVideo: 'demo video',

  skillGroups: 'Skill groups', allSkills: 'All', showMore: 'Load more', showLess: 'Show less',

  award: 'Award', certification: 'Certification', hackathon: 'Hackathon',
  competition: 'Competition', publication: 'Publication', scholarship: 'Scholarship', openSource: 'Open source',
  milestone: 'Milestone', viewCredential: 'View credential',

  educationTitle: 'From school to engineering', ongoing: '(in progress)',

  contactTitle: "Let's build the next one together",
  contactOpen: 'Open to internships, freelance work and collaborations.',

  copied: 'Copied', emailCopied: 'Email address copied', resumePdf: 'Resume (PDF)',
} as const

export type UiKey = keyof typeof UI
