import type { PublicProjectSummary, PublicProjectTechnologyCount } from "@/types/project";
import type { PublicLearningPathSummary } from "@/types/learning-path";
import type { WorldDestination } from "./destinations";
import type { GuideSuggestion } from "./guide-data";
import { GUIDE_NAME } from "./guide-data";

export interface GuideReply {
  text: string;
  /** Follow-up chips the visitor can tap. */
  suggestions: GuideSuggestion[];
  /** When set, the canvas should immediately fly to / open this target. */
  autoPick?: GuideSuggestion | undefined;
}

export interface GuideContext {
  projects: PublicProjectSummary[];
  technologies: PublicProjectTechnologyCount[];
  learningPaths: PublicLearningPathSummary[];
  destinations: WorldDestination[];
  suggestions: GuideSuggestion[];
}

const norm = (value: string) => value.toLowerCase().trim();

function projectSuggestion(project: PublicProjectSummary): GuideSuggestion {
  return {
    id: `project:${project.slug}`,
    label: project.title,
    detail: project.tagline || project.shortDescription || project.category,
    kind: "project",
    ref: project.slug,
  };
}

function techSuggestion(tech: { name: string; category: string; count: number }): GuideSuggestion {
  return {
    id: `tech:${tech.name}`,
    label: tech.name,
    detail: `${tech.category} · used in ${tech.count} project${tech.count === 1 ? "" : "s"}`,
    kind: "technology",
    ref: tech.name,
  };
}

function pathSuggestion(path: PublicLearningPathSummary): GuideSuggestion {
  return {
    id: `path:${path.slug}`,
    label: path.title,
    detail: path.subtitle ?? `${path.itemCount} learning items`,
    kind: "path",
    ref: path.slug,
  };
}

function districtSuggestion(destination: WorldDestination): GuideSuggestion {
  return {
    id: `district:${destination.id}`,
    label: destination.label,
    detail: destination.description,
    kind: "district",
    ref: destination.id,
  };
}

function findProject(ctx: GuideContext, query: string): PublicProjectSummary | undefined {
  const q = norm(query);
  return ctx.projects.find(
    (p) =>
      norm(p.title).includes(q) ||
      norm(p.slug).includes(q) ||
      p.technologies.some((t) => norm(t.name).includes(q)),
  );
}

function describeProject(project: PublicProjectSummary): string {
  const techs = project.technologies.slice(0, 5).map((t) => t.name).join(", ");
  const parts = [
    `${project.title} is a ${project.category.toLowerCase()} project${project.status ? ` currently ${project.status}` : ""}.`,
    project.tagline || project.shortDescription || "",
    techs ? `Built with ${techs}${project.technologies.length > 5 ? ` and ${project.technologies.length - 5} more` : ""}.` : "",
    "Say “open it” and I'll take you to its building.",
  ];
  return parts.filter(Boolean).join(" ");
}

const NAV_VERBS = /^(take me|go to|goto|open|show me|visit|navigate|fly to|bring me|walk me)\b/;

/**
 * Rule-based guide brain. Understands greetings, capabilities, project /
 * technology / path / district lookups, "take me to X" navigation, and
 * free-text search. Every answer is derived from real public data —
 * a real LLM backend can replace `respond` later without UI changes.
 */
export function respond(input: string, ctx: GuideContext): GuideReply {
  const q = norm(input);
  if (!q) {
    return {
      text: "I didn't catch that. Try asking about a project, a technology, or say “help”.",
      suggestions: ctx.suggestions.slice(0, 4),
    };
  }

  // Navigation commands: "take me to rentals", "open tech galaxy"
  const navMatch = q.match(NAV_VERBS);
  const whereMatch = q.match(/^(where is|where's|find)\s+/);
  const navQuery = (
    navMatch
      ? q.slice(navMatch[0].length)
      : whereMatch
        ? q.slice(whereMatch[0].length)
        : q
  )
    .trim()
    .replace(/^((to|the|a|an|some|any)\s+)+/, "");
  const GENERIC_TARGETS = new Set([
    "project",
    "projects",
    "a project",
    "building",
    "buildings",
    "a building",
    "somewhere",
    "anywhere",
    "thing",
    "stuff",
    "world",
  ]);
  if (navMatch || /^(where is|where's|find)\b/.test(q)) {
    if (GENERIC_TARGETS.has(navQuery) && ctx.projects.length > 0) {
      const featured = ctx.projects.find((p) => p.isFeatured) ?? ctx.projects[0];
      const suggestion = projectSuggestion(featured);
      return {
        text: `No specific destination named — taking you to ${featured.title} instead. Ask me for any project by name.`,
        suggestions: [suggestion],
        autoPick: suggestion,
      };
    }
    if (GENERIC_TARGETS.has(navQuery)) {
      const archipelago = ctx.destinations.find((d) => d.id === "archipelago");
      if (archipelago) {
        const suggestion = districtSuggestion(archipelago);
        return {
          text: "The Project Archipelago holds every building — heading there now.",
          suggestions: [suggestion],
          autoPick: suggestion,
        };
      }
    }
    const target =
      ctx.destinations.find((d) => norm(d.label).includes(navQuery) || norm(d.id) === navQuery) ??
      (() => {
        const p = findProject(ctx, navQuery);
        return p ? null : undefined;
      })();
    if (target) {
      const suggestion = districtSuggestion(target);
      return {
        text: `On it — flying you to ${target.label}.`,
        suggestions: [],
        autoPick: suggestion,
      };
    }
    const techFirst =
      navQuery.length >= 3 &&
      ctx.technologies.some((t) => norm(t.name).includes(navQuery));
    const project = techFirst ? undefined : findProject(ctx, navQuery);
    if (project) {
      const suggestion = projectSuggestion(project);
      return {
        text: `Found it — heading to ${project.title}'s building.`,
        suggestions: [suggestion],
        autoPick: suggestion,
      };
    }
    const tech = ctx.technologies.find((t) => norm(t.name).includes(navQuery));
    if (tech) {
      const suggestion = techSuggestion(tech);
      return {
        text: `On it — taking you to ${tech.name} in the Technology Galaxy.`,
        suggestions: [suggestion],
        autoPick: suggestion,
      };
    }
    const path = ctx.learningPaths.find((p) => norm(p.title).includes(navQuery));
    if (path) {
      const suggestion = pathSuggestion(path);
      return {
        text: `On it — heading to ${path.title}.`,
        suggestions: [suggestion],
        autoPick: suggestion,
      };
    }
    return {
      text: `I couldn't find anything called “${input.trim()}” in this universe. Try a project name, technology, or district — or say “help”.`,
      suggestions: ctx.suggestions.slice(0, 4),
    };
  }

  // "what is / tell me about X"
  const aboutMatch = q.match(/^(what is|what's|tell me about|describe|explain|who is|info on|about)\s+(.+)/);
  if (aboutMatch) {
    const subject = aboutMatch[2];
    const project = findProject(ctx, subject);
    if (project) {
      return {
        text: describeProject(project),
        suggestions: [projectSuggestion(project)],
      };
    }
    const tech = ctx.technologies.find((t) => norm(t.name).includes(subject));
    if (tech) {
      return {
        text: `${tech.name} is a ${tech.category} technology used across ${tech.count} project${tech.count === 1 ? "" : "s"} in this universe. Say “show me” to visit its node in the Technology Galaxy.`,
        suggestions: [techSuggestion(tech)],
      };
    }
    const destination = ctx.destinations.find((d) => norm(d.label).includes(subject));
    if (destination) {
      return {
        text: `${destination.label}: ${destination.description}`,
        suggestions: [districtSuggestion(destination)],
      };
    }
  }

  // Categories
  if (/\b(projects|portfolio|buildings|showcase)\b/.test(q) && !/featured|featured/.test(q)) {
    const picks = ctx.projects.slice(0, 4).map(projectSuggestion);
    return {
      text: `This universe has ${ctx.projects.length} published project${ctx.projects.length === 1 ? "" : "s"}, each with its own building. Here are a few — tap one and I'll fly you there.`,
      suggestions: picks.length ? picks : ctx.suggestions.slice(0, 4),
    };
  }
  if (/\bfeatured\b/.test(q)) {
    const featured = ctx.projects.filter((p) => p.isFeatured);
    const pool = featured.length ? featured : ctx.projects;
    return {
      text: featured.length
        ? `These are the featured projects — the ones chosen for product complexity or interesting constraints.`
        : `No projects are flagged as featured yet, so here are the most recent instead.`,
      suggestions: pool.slice(0, 4).map(projectSuggestion),
    };
  }
  const category = ctx.projects
    .map((p) => p.category)
    .find((c) => q.includes(norm(c)));
  if (category) {
    const matches = ctx.projects.filter((p) => p.category === category);
    return {
      text: `${matches.length} project${matches.length === 1 ? "" : "s"} in the ${category} category.`,
      suggestions: matches.slice(0, 4).map(projectSuggestion),
    };
  }

  // Technologies
  if (/\b(technolog|framework|stack|language)\w*\b/.test(q)) {
    const top = [...ctx.technologies].sort((a, b) => b.count - a.count).slice(0, 4);
    return {
      text: top.length
        ? `The Technology Galaxy holds ${ctx.technologies.length} technologies. The most used:`
        : "The Technology Galaxy is still empty — technologies appear here as projects use them.",
      suggestions: top.map(techSuggestion),
    };
  }
  const techHit = ctx.technologies.find((t) => norm(t.name).includes(q));
  if (techHit && /\b(use|using|built with|made with|tech)\b/.test(q)) {
    return {
      text: `${techHit.name} appears in ${techHit.count} project${techHit.count === 1 ? "" : "s"}.`,
      suggestions: [techSuggestion(techHit)],
    };
  }

  // Learning paths
  if (/\b(learn|course|path|tutorial|study)\w*\b/.test(q)) {
    return {
      text: ctx.learningPaths.length
        ? `The Knowledge Sanctuary has ${ctx.learningPaths.length} learning path${ctx.learningPaths.length === 1 ? "" : "s"}.`
        : "No learning paths are published yet — they will appear in the Knowledge Sanctuary.",
      suggestions: ctx.learningPaths.slice(0, 4).map(pathSuggestion),
    };
  }

  // Controls / how to explore
  if (/\b(how|controls|move|camera|explore|navigate|lost|help|what can you do|guide me)\b/.test(q)) {
    return {
      text:
        "Drag to orbit and scroll to zoom in God mode. Switch to Explore or First person for walk-around controls — WASD moves, Shift sprints, click the canvas to capture the mouse, Esc releases. Use Search (top right) to find anything, ◎ Centre to return here, or just tell me where to take you.",
      suggestions: ctx.suggestions.slice(0, 4),
    };
  }

  // Ecosystem / community
  if (/\b(ecosystem|relationship|community|feedback|discussion)\b/.test(q)) {
    return {
      text:
        "The Ecosystem Observatory maps how projects relate to each other, and the Community District links to feedback on each project page. Say “take me to ecosystem” or “take me to community”.",
      suggestions: ctx.destinations
        .filter((d) => ["ecosystem", "community"].includes(d.id))
        .map(districtSuggestion),
    };
  }

  // Greetings
  if (/^(hi|hello|hey|yo|hiya|good (morning|afternoon|evening))\b/.test(q)) {
    return {
      text: `Hello! I'm ${GUIDE_NAME}. Ask me about any project, technology, or district — or say “help” to see what I can do.`,
      suggestions: ctx.suggestions.slice(0, 4),
    };
  }
  if (/\b(thank|thanks|bye|goodbye|see you)\b/.test(q)) {
    return {
      text: `Anytime. I'll be right here at the hub whenever you need directions.`,
      suggestions: [],
    };
  }

  // Free-text: try matching any project/tech/path title substring
  const looseProject = ctx.projects.find(
    (p) =>
      norm(p.title).includes(q) ||
      norm(p.tagline ?? "").includes(q) ||
      norm(p.shortDescription ?? "").includes(q),
  );
  if (looseProject) {
    return {
      text: describeProject(looseProject),
      suggestions: [projectSuggestion(looseProject)],
    };
  }

  return {
    text: `I'm not sure about “${input.trim()}”. I can tell you about any project, technology or district — try “show me projects”, “what is ${ctx.projects[0]?.title ?? "a project"}”, or “help”.`,
    suggestions: ctx.suggestions.slice(0, 4),
  };
}
