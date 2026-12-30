// Which content fields get translated. Names (people, companies, schools, projects, tools)
// stay in their original form. Translations live in src/data/translations.
import type { Portfolio } from '../lib/types'

type Fn = (s: string) => string

function walk(data: Portfolio, f: Fn): Portfolio {
  const s = (v: string | null) => (v ? f(v) : v)
  const p = data.profile
  return {
    ...data,
    profile: { ...p, headline: s(p.headline), tagline: s(p.tagline), intro: s(p.intro), bio: p.bio.map(f), location: s(p.location) },
    stats: data.stats.map((x) => ({ ...x, label: f(x.label), value: f(x.value), caption: s(x.caption) })),
    skillCategories: data.skillCategories.map((c) => ({ ...c, name: f(c.name), description: s(c.description) })),
    education: data.education.map((e) => ({ ...e, degree: f(e.degree), field: s(e.field), note: s(e.note), location: s(e.location) })),
    experiences: data.experiences.map((e) => ({
      ...e, role: f(e.role), summary: s(e.summary), highlights: e.highlights.map(f), document_label: s(e.document_label), location: s(e.location),
    })),
    projects: data.projects.map((x) => ({ ...x, tagline: s(x.tagline), description: s(x.description) })),
    achievements: data.achievements.map((a) => ({ ...a, title: f(a.title), position: s(a.position), description: s(a.description) })),
  }
}

/** Replace translatable text with the given language's translations (English where missing). */
export const localize = (data: Portfolio, map: Record<string, string>) => walk(data, (v) => map[v] ?? v)
