// Everything about you that is likely to change is in this file.

export const me = {
  name: 'Ian Paña',
  fullName: 'Ian Bristan Paña',
  /** The address people should write to. It becomes public once the site is online. Empty: the page shows GitHub instead. */
  email: 'ianbristan2005@gmail.com',
  github: 'https://github.com/Papitzyyy',
  githubLabel: 'github.com/Papitzyyy',
  instagram: 'https://www.instagram.com/papitzyyy/',
  instagramLabel: 'instagram.com/papitzyyy',
  timeZone: 'Asia/Manila',
  /** After you publish, put the address here (for example https://example.com) and build again. Link previews need it. */
  siteUrl: 'https://papitzyyy.github.io/ian-pana/',
}

export const intro = [
  'Freelance web and app developer in the Philippines.',
  'I build, deploy, and maintain production apps with React, Node, Postgres, and Supabase—from database design to mobile apps and cloud hosting.',
]

export const links = {
  interntrack: 'https://interntrackevsu.app',
  tankful: 'https://tankful.tech',
  tankfulCode: 'https://github.com/Papitzyyy/tankful',
}

export const built: Array<{ icon: string; title: string; text: string }> = [
  { icon: 'database', title: 'Database', text: 'Supabase Postgres, with migrations, functions and triggers.' },
  { icon: 'package', title: 'Server', text: 'A Node API with 16 routes, in Docker. A push to main builds it and deploys it to Azure. Before that it ran on Google Cloud Run.' },
  { icon: 'plug', title: 'Connected to', text: 'Google Maps, Gemini, Expo push, SMS, email, and App Store Connect, which a job checks every 15 minutes to send TestFlight invites.' },
  { icon: 'key', title: 'Access', text: 'MFA at every sign-in, four roles, sign-ups approved by an admin, and an audit log.' },
  { icon: 'touch', title: 'Phones', text: 'One Expo app for iPhone and Android. It records a time-in without signal, and the supervisor approves it later.' },
  { icon: 'wallet', title: 'AI cost', text: 'Each account gets a daily token allowance, counted in Postgres, so no one person can run up the Gemini bill.' },
  { icon: 'clipboard', title: 'Tests and notes', text: '952 automated tests. The steps for a safe migration are written down, starting with the backup.' },
]

export const installCommand = 'irm https://tankful.tech/install.ps1 | iex'

export type Project = 'interntrack' | 'tankful'

// Skills marked `design` are listed first, under their own heading.
export const skills: Array<{ design?: boolean; icon: string; name: string; proof: string; where: Project[] }> = [
  { design: true, icon: 'pen', name: 'UX and UI design', proof: 'Screens built around one job at a time: time in, hand in a task, check a limit.', where: ['tankful', 'interntrack'] },
  { design: true, icon: 'compass', name: 'Web design', proof: 'InternTrack’s website and tankful.tech, each laid out for phones and for desktops.', where: ['tankful', 'interntrack'] },
  { design: true, icon: 'touch', name: 'App design', proof: 'A bottom bar and pull-up sheets, in one app for iPhone and Android.', where: ['interntrack'] },
  { design: true, icon: 'motion-path', name: 'Motion and interaction', proof: 'Springs on taps, a widget that snaps to any edge, and a theme switch that opens as a circle.', where: ['tankful', 'interntrack'] },
  { design: true, icon: 'light', name: 'Light and dark', proof: 'Both themes in the web app, the phone app and the widget.', where: ['tankful', 'interntrack'] },
  { icon: 'database', name: 'Postgres and Supabase', proof: 'Schema design, versioned migrations, and row-level security.', where: ['interntrack'] },
  { icon: 'terminal', name: 'TypeScript, React and Node', proof: 'A website, its API and a phone app in one language. This page too.', where: ['interntrack'] },
  { icon: 'touch', name: 'React Native and Expo', proof: 'The InternTrack phone app, one codebase for iPhone and Android.', where: ['interntrack'] },
  { icon: 'plug', name: 'PHP and Laravel', proof: 'Web apps with a Laravel API behind them, and mobile apps that use the same API.', where: [] },
  { icon: 'terminal', name: 'Python', proof: 'A desktop gym management system with a Tkinter interface, my second-year object-oriented programming project.', where: [] },
  { icon: 'layers', name: 'SQL', proof: 'Rules the database enforces itself, like when a task can still be handed in.', where: ['interntrack'] },
  { icon: 'package', name: 'Hosting and deploys', proof: 'Docker, GitHub Actions, Azure Container Apps and Static Web Apps. Google Cloud Run before Azure.', where: ['tankful', 'interntrack'] },
  { icon: 'plug', name: 'APIs and integrations', proof: 'Maps, Gemini, push, SMS, email and App Store Connect, with the keys kept on the server.', where: ['interntrack'] },
  { icon: 'compass', name: 'Google Cloud and Maps', proof: 'APIs and services switched on and set up, Maps and Places in the apps, and the website on Cloud Run before the move to Azure.', where: ['interntrack'] },
  { icon: 'lock', name: 'Security and access', proof: 'MFA, roles, approvals, an audit log, and a written list of what each role must never be able to do.', where: ['interntrack'] },
  { icon: 'agents', name: 'Claude Code and Codex', proof: 'Both projects. Tankful went from a Codex draft to 12 releases.', where: ['tankful', 'interntrack'] },
  { icon: 'wallet', name: 'AI limits and cost', proof: 'Tankful shows what is left of each plan. InternTrack gives every account a daily allowance.', where: ['tankful', 'interntrack'] },
  { icon: 'location', name: 'Maps and location', proof: 'Company geofences, a live map and fake-GPS blocking.', where: ['interntrack'] },
  { icon: 'clipboard', name: 'Testing', proof: 'Automated tests for InternTrack, and a check script for the Tankful widget.', where: ['tankful', 'interntrack'] },
]
