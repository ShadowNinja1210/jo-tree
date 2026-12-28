type Grouped = { group?: string | null };

/** The group names in use, in the order they are listed. */
export const groupNames = (projects: Grouped[]) =>
  [...new Set(projects.flatMap((project) => project.group || []))].sort((a, b) => a.localeCompare(b));

/** How every list of projects is laid out: the groups by name, then the projects on their own. */
export function byGroup<T extends Grouped>(projects: T[]) {
  return {
    groups: groupNames(projects).map((name) => ({
      name,
      projects: projects.filter((project) => project.group === name),
    })),
    alone: projects.filter((project) => !project.group),
  };
}
