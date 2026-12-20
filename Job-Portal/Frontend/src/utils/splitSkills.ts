// Splits a comma-separated skills field and discards blank entries.
export function splitSkills(skills: string | null | undefined): string[] {
  return skills
    ? skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean)
    : []
}
