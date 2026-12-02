import type { AdminDiagnosticsDto } from '../entities/admin.entity.js';
import type { AdminRepositories, PublicRepositories } from '../repositories/index.js';

export interface DiagnosticsDeps {
  public: PublicRepositories;
  admin: AdminRepositories;
}

export async function getAdminDiagnostics(deps: DiagnosticsDeps): Promise<AdminDiagnosticsDto> {
  const environment = process.env.NODE_ENV ?? 'development';
  let database: 'connected' | 'unavailable' = 'connected';
  let projectsTotal = 0;
  let projectsPublished = 0;
  let themesPublished = 0;
  let questionTemplatesPublished = 0;
  let adminUsers = 0;

  try {
    const [categories, themes, templates, total, admins] = await Promise.all([
      deps.public.projects.listPublishedCategories(),
      deps.public.themes.listPublished(),
      deps.public.questions.listPublishedTemplates(),
      deps.public.projects.countAll(),
      deps.admin.admins.count(),
    ]);
    projectsPublished = categories.reduce((sum, entry) => sum + entry.count, 0);
    themesPublished = themes.length;
    questionTemplatesPublished = templates.length;
    projectsTotal = total;
    adminUsers = admins;
  } catch {
    database = 'unavailable';
  }

  return {
    status: database === 'connected' ? 'ok' : 'degraded',
    service: 'project-universe-api',
    environment,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
    metrics: {
      projectsTotal,
      projectsPublished,
      themesPublished,
      questionTemplatesPublished,
      adminUsers,
    },
  };
}
