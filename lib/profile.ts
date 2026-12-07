// ---------------------------------------------------------------------------
// EDIT THIS FILE FIRST.
// Everything on the homepage that is not a database entry comes from here.
// Replace the sample values below with your real details.
// ---------------------------------------------------------------------------

export const profile = {
  name: "Arunesh",
  role: "Cyber Enthusiast",
  location: "India",
  email: "aruneshwarnagendearan@gmail.com",
  intro:
    "I build web applications with TypeScript, React and PostgreSQL. This site is my working notebook: the projects I have shipped, the notes I keep, and the puzzles I write for fun.",
  links: {
    // TODO: replace with your real profile URLs
    github: "https://github.com/",
    linkedin: "https://www.linkedin.com/",
  },

  // TODO: edit or extend. Group label + list of skills.
  skills: [
    { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "SQL"] },
    { group: "Frontend", items: ["React", "Next.js", "Tailwind CSS", "HTML/CSS"] },
    { group: "Backend & data", items: ["Node.js", "Supabase", "PostgreSQL", "REST APIs"] },
    { group: "Tooling", items: ["Git", "GitHub", "VS Code", "Vercel / Cloudflare Pages"] },
  ],

  // TODO: add your internships and jobs. Delete the sample entry.
  experience: [
    {
      role: "Your role",
      org: "Company or organisation",
      period: "Month YYYY - Month YYYY",
      points: [
        "One line on what you built.",
        "One line on the result or metric.",
      ],
    },
  ],

  // TODO: add your degree(s).
  education: [
    {
      qualification: "Your degree",
      institution: "Your college or university",
      period: "YYYY - YYYY",
    },
  ],
};

export type Profile = typeof profile;
