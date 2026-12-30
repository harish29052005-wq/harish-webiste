// Shape of the site's content (src/data/portfolio.ts).

export interface Profile {
  fullName: string
  headline: string | null
  tagline: string | null
  intro: string | null
  bio: string[]
  coreStack: string[]
  location: string | null
  email: string | null
  phone: string | null
  isOpenToWork: boolean
  avatar: string | null
  avatarAlt: string | null
}

export interface Stat {
  placement: 'hero' | 'about'
  label: string
  value: string
  caption: string | null
}

export interface SocialLink {
  platform: string
  username: string | null
  url: string
  label: string | null
}

export interface Skill {
  id: number
  slug: string
  name: string
  kind: string
  proficiency: number | null
  level: string | null
  icon: string | null
  color: string | null
  isFeatured: boolean
}

export interface SkillCategory {
  id: number
  slug: string
  name: string
  description: string | null
  icon: string | null
  skills: Skill[]
}

export interface Education {
  institution: string
  degree: string
  field: string | null
  location: string | null
  start_year: number | null
  end_year: number
  is_ongoing: boolean
  score: string | null
  note: string | null
}

export interface Experience {
  company: string
  company_url: string | null
  role: string
  employment_type: string
  location: string | null
  work_mode: string | null
  start_date: string
  end_date: string | null
  is_current: number
  summary: string | null
  highlights: string[]
  document_url: string | null
  document_label: string | null
}

export interface Project {
  slug: string
  title: string
  tagline: string | null
  description: string | null
  techStack: string[]
  status: string
  live_url: string | null
  app_url: string | null
  repo_url: string | null
  video_url: string | null
  cover: string | null
  isFeatured: boolean
  skills: { slug: string; name: string }[]
}

export interface Achievement {
  title: string
  category: string
  position: string | null
  issuer: string | null
  description: string | null
  achieved_on: string | null
  credential_url: string | null
  image: string | null
  isFeatured: boolean
}

export interface Portfolio {
  profile: Profile
  stats: Stat[]
  socials: SocialLink[]
  resume: { title: string; url: string | null } | null
  skillCategories: SkillCategory[]
  education: Education[]
  experiences: Experience[]
  projects: Project[]
  achievements: Achievement[]
  /** Generated images per section slot; a missing slot means none uploaded yet. */
  images: Partial<Record<ImageSlot, { url: string; alt: string }>>
}

export type ImageSlot = 'hero' | 'about' | 'experience' | 'projects' | 'skills' | 'achievements' | 'education' | 'contact'
