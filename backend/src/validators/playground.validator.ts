import { z } from 'zod';
import {
  PLAYGROUND_LIMITS,
  PLAYGROUND_MODULE_TYPES,
  PLAYGROUND_SANDBOX_PROVIDERS,
  PLAYGROUND_STATUSES,
  PLAYGROUND_TYPES,
} from '../entities/playground.entity.js';
import { DOC_VISIBILITIES } from '../entities/documentation.entity.js';
import { TOUR_AUDIENCES, TOUR_DIFFICULTIES } from '../entities/tour.entity.js';
import { galleryItemSchema } from './admin.validator.js';
import { projectSlugSchema } from './public.validator.js';

const L = PLAYGROUND_LIMITS;

const idSchema = z.string().trim().min(1).max(80);
const slugSchema = projectSlugSchema;
const httpUrl = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((value) => /^https?:\/\//i.test(value), {
    message: 'URL must use http or https',
  });
const httpsUrl = httpUrl.refine((value) => /^https:\/\//i.test(value), {
  message: 'URL must use https',
});

const durationMinutes = z
  .number()
  .int()
  .min(1)
  .max(L.maxEstimatedDurationMinutes)
  .optional();

const itemId = z.string().trim().min(1).max(80);

const playgroundItemSchema = z.object({
  id: itemId,
  name: z.string().trim().min(1).max(L.itemNameMaxLength),
  description: z.string().max(L.itemDescriptionMaxLength).optional(),
  priceCents: z.number().int().min(0).max(100_000_000).optional(),
  category: z.string().trim().max(80).optional(),
  imageUrl: httpUrl.optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
});

function refineUniqueItemIds(
  items: { id: string }[] | undefined,
  ctx: z.RefinementCtx,
): void {
  if (!items) return;
  const ids = items.map((item) => item.id);
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({
      code: 'custom',
      message: 'Item ids must be unique',
    });
  }
}

const optionParamSchema = z.object({
  name: z.string().trim().min(1).max(L.paramNameMaxLength),
  type: z.enum(['string', 'number', 'boolean']),
  required: z.boolean().optional(),
  description: z.string().max(L.paramDescriptionMaxLength).optional(),
  defaultValue: z.union([z.string().max(500), z.number(), z.boolean()]).optional(),
});

const responseHeadersSchema = z
  .record(z.string().max(80), z.string().max(500))
  .refine((headers) => Object.keys(headers).length <= 12, {
    message: 'At most 12 response headers',
  })
  .optional();

/** Arbitrary JSON value with a serialized size cap — never executable. */
const jsonValueSchema = z
  .unknown()
  .refine(
    (value) => {
      try {
        return JSON.stringify(value ?? null).length <= L.responseBodyMaxBytes;
      } catch {
        return false;
      }
    },
    { message: 'Value exceeds maximum serialized size' },
  );

const jsonObjectSchema = z
  .record(z.string().max(120), jsonValueSchema)
  .refine(
    (value) =>
      JSON.stringify(value).length <= L.requestBodyMaxBytes,
    { message: 'Body template exceeds maximum size' },
  )
  .optional();

const apiEndpointSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(L.endpointNameMaxLength),
  description: z.string().max(L.endpointDescriptionMaxLength).optional(),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']),
  path: z
    .string()
    .trim()
    .min(1)
    .max(L.endpointPathMaxLength)
    .regex(/^\/[A-Za-z0-9\-._~%!$&'()*+,;=:@/]*$/, {
      message: 'Path must be a relative API path starting with /',
    }),
  params: z.array(optionParamSchema).max(L.maxParamsPerEndpoint),
  bodyTemplate: jsonObjectSchema,
  response: z.object({
    status: z.number().int().min(100).max(599),
    headers: responseHeadersSchema,
    body: jsonValueSchema,
    latencyMs: z
      .number()
      .int()
      .min(0)
      .max(L.mockLatencyMaxMs)
      .optional(),
  }),
});

const SANDBOX_HOST_SUFFIXES: Record<string, string[]> = {
  codepen: ['codepen.io'],
  codesandbox: ['codesandbox.io'],
  stackblitz: ['stackblitz.com'],
};

const interactiveUiConfigSchema = z
  .object({
    type: z.literal('interactive-ui'),
    datasetLabel: z.string().trim().max(120).optional(),
    items: z.array(playgroundItemSchema).min(1).max(L.maxItemsPerModule),
    options: z
      .object({
        searchable: z.boolean().optional(),
        categoryFilter: z.boolean().optional(),
        sortable: z.boolean().optional(),
        pageSize: z.number().int().min(1).max(48).optional(),
        cart: z.boolean().optional(),
      })
      .default({}),
  })
  .superRefine((config, ctx) => {
    refineUniqueItemIds(config.items, ctx);
    const hasPrice = config.items.some((item) => item.priceCents !== undefined);
    if (config.options.cart && !hasPrice) {
      ctx.addIssue({
        code: 'custom',
        path: ['options', 'cart'],
        message: 'Cart requires at least one item with a price',
      });
    }
  });

const apiPlaygroundConfigSchema = z
  .object({
    type: z.literal('api-playground'),
    endpoints: z.array(apiEndpointSchema).min(1).max(L.maxEndpointsPerModule),
  })
  .superRefine((config, ctx) => {
    const ids = config.endpoints.map((endpoint) => endpoint.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['endpoints'],
        message: 'Endpoint ids must be unique within a module',
      });
    }
    config.endpoints.forEach((endpoint, index) => {
      const names = endpoint.params.map((param) => param.name);
      if (new Set(names).size !== names.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['endpoints', index, 'params'],
          message: 'Parameter names must be unique per endpoint',
        });
      }
    });
  });

const couponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  kind: z.enum(['percent', 'fixed']),
  value: z.number().int().min(1).max(100_000),
  minSubtotalCents: z.number().int().min(0).max(100_000_000).optional(),
});

const ecommerceConfigSchema = z
  .object({
    type: z.literal('simulated-app'),
    appKind: z.literal('ecommerce'),
    currency: z.string().trim().min(3).max(8).default('USD'),
    taxPercent: z.number().min(0).max(50).optional(),
    shipping: z.object({
      flatCents: z.number().int().min(0).max(1_000_000),
      freeOverCents: z.number().int().min(0).max(100_000_000).optional(),
    }),
    products: z
      .array(
        playgroundItemSchema.extend({
          priceCents: z.number().int().min(0).max(100_000_000),
        }),
      )
      .min(1)
      .max(L.maxItemsPerModule),
    coupons: z.array(couponSchema).max(20).default([]),
  })
  .superRefine((config, ctx) => {
    refineUniqueItemIds(config.products, ctx);
    config.products.forEach((product, index) => {
      if (!product.id || !product.name) {
        ctx.addIssue({
          code: 'custom',
          path: ['products', index],
          message: 'Products require id and name',
        });
      }
    });
    const codes = config.coupons.map((coupon) => coupon.code.toUpperCase());
    if (new Set(codes).size !== codes.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['coupons'],
        message: 'Coupon codes must be unique',
      });
    }
    config.coupons.forEach((coupon, index) => {
      if (coupon.kind === 'percent' && coupon.value > 100) {
        ctx.addIssue({
          code: 'custom',
          path: ['coupons', index, 'value'],
          message: 'Percent coupons cannot exceed 100',
        });
      }
    });
  });

const datasetCellSchema = z.union([z.string().max(200), z.number()]);

const dataVizConfigSchema = z
  .object({
    type: z.literal('data-visualization'),
    columns: z.array(
      z.object({
        key: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(120),
        type: z.enum(['string', 'number', 'date']),
      }),
    ).min(1).max(L.maxDatasetColumns),
    rows: z
      .array(z.record(z.string().max(60), datasetCellSchema))
      .min(1)
      .max(L.maxRowsPerDataset),
    charts: z
      .array(
        z.object({
          id: idSchema,
          title: z.string().trim().min(1).max(L.moduleTitleMaxLength),
          description: z.string().max(500).optional(),
          chartType: z.enum(['bar', 'line', 'area', 'pie']),
          x: z.string().trim().min(1).max(60),
          y: z.string().trim().min(1).max(60),
          groupBy: z.string().trim().min(1).max(60).optional(),
          aggregation: z
            .enum(['sum', 'avg', 'count', 'min', 'max'])
            .optional(),
        }),
      )
      .min(1)
      .max(L.maxChartsPerModule),
  })
  .superRefine((config, ctx) => {
    const columnKeys = new Set(config.columns.map((column) => column.key));
    config.columns.forEach((column, index) => {
      if (config.columns.findIndex((c) => c.key === column.key) !== index) {
        ctx.addIssue({
          code: 'custom',
          path: ['columns', index, 'key'],
          message: 'Column keys must be unique',
        });
      }
    });
    config.rows.forEach((row, rowIndex) => {
      for (const key of Object.keys(row)) {
        if (!columnKeys.has(key)) {
          ctx.addIssue({
            code: 'custom',
            path: ['rows', rowIndex],
            message: `Row contains undeclared column "${key}"`,
          });
          return;
        }
      }
    });
    const chartIds = config.charts.map((chart) => chart.id);
    if (new Set(chartIds).size !== chartIds.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['charts'],
        message: 'Chart ids must be unique within a module',
      });
    }
    config.charts.forEach((chart, index) => {
      if (!columnKeys.has(chart.x) || !columnKeys.has(chart.y)) {
        ctx.addIssue({
          code: 'custom',
          path: ['charts', index],
          message: 'Chart x/y must reference declared columns',
        });
      }
      if (chart.groupBy && !columnKeys.has(chart.groupBy)) {
        ctx.addIssue({
          code: 'custom',
          path: ['charts', index, 'groupBy'],
          message: 'Chart groupBy must reference a declared column',
        });
      }
      const yColumn = config.columns.find((column) => column.key === chart.y);
      if (chart.aggregation && chart.aggregation !== 'count' && yColumn?.type !== 'number') {
        ctx.addIssue({
          code: 'custom',
          path: ['charts', index, 'y'],
          message: 'Aggregated charts require a numeric y column',
        });
      }
    });
  });

const guidedDemoConfigSchema = z
  .object({
    type: z.literal('guided-demo'),
    steps: z
      .array(
        z.object({
          id: idSchema,
          title: z.string().trim().min(1).max(L.moduleTitleMaxLength),
          description: z.string().max(1000).optional(),
          content: z.string().max(4000).optional(),
          checklist: z
            .array(z.string().trim().min(1).max(300))
            .max(L.maxChecklistItems)
            .optional(),
        }),
      )
      .min(1)
      .max(L.maxGuidedSteps),
  })
  .superRefine((config, ctx) => {
    const ids = config.steps.map((step) => step.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['steps'],
        message: 'Step ids must be unique within a module',
      });
    }
  });

const externalSandboxConfigSchema = z
  .object({
    type: z.literal('external-sandbox'),
    provider: z.enum(PLAYGROUND_SANDBOX_PROVIDERS),
    embedUrl: httpsUrl,
    title: z.string().trim().min(1).max(L.moduleTitleMaxLength),
    height: z.number().int().min(200).max(1200).optional(),
    allowFullscreen: z.boolean().optional(),
  })
  .superRefine((config, ctx) => {
    if (config.provider === 'generic') return;
    const suffixes = SANDBOX_HOST_SUFFIXES[config.provider] ?? [];
    let host = '';
    try {
      host = new URL(config.embedUrl).hostname.toLowerCase();
    } catch {
      host = '';
    }
    const allowed = suffixes.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`),
    );
    if (!allowed) {
      ctx.addIssue({
        code: 'custom',
        path: ['embedUrl'],
        message: `embedUrl host must belong to ${config.provider}`,
      });
    }
  });

export const playgroundModuleConfigSchema = z.discriminatedUnion('type', [
  interactiveUiConfigSchema,
  apiPlaygroundConfigSchema,
  ecommerceConfigSchema,
  dataVizConfigSchema,
  guidedDemoConfigSchema,
  externalSandboxConfigSchema,
]);

const playgroundModuleSchema = z
  .object({
    id: idSchema,
    title: z.string().trim().min(1).max(L.moduleTitleMaxLength),
    description: z.string().max(L.moduleDescriptionMaxLength).optional(),
    type: z.enum(PLAYGROUND_MODULE_TYPES),
    order: z.number().int().min(0).max(100000),
    enabled: z.boolean(),
    instructions: z.string().max(L.instructionsMaxLength).optional(),
    config: playgroundModuleConfigSchema,
  })
  .superRefine((module, ctx) => {
    if (module.config.type !== module.type) {
      ctx.addIssue({
        code: 'custom',
        path: ['config', 'type'],
        message: 'Module type must match its configuration type',
      });
    }
  });

const playgroundWriteBase = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(L.titleMaxLength),
  subtitle: z.string().trim().max(L.subtitleMaxLength).optional(),
  description: z.string().max(L.descriptionMaxLength).optional(),
  coverImage: galleryItemSchema.optional(),
  playgroundType: z.enum(PLAYGROUND_TYPES),
  visibility: z.enum(DOC_VISIBILITIES),
  featured: z.boolean(),
  order: z.number().int().min(0).max(100000),
  estimatedDurationMinutes: durationMinutes,
  difficulty: z.enum(TOUR_DIFFICULTIES),
  audience: z.enum(TOUR_AUDIENCES),
  audienceLabel: z.string().trim().max(120).optional(),
  demoNotice: z.string().trim().max(500).optional(),
  modules: z.array(playgroundModuleSchema).max(L.maxModulesPerPlayground),
});

function refinePlaygroundModules(
  modules: { id: string; order: number }[] | undefined,
  ctx: z.RefinementCtx,
): void {
  if (!modules) return;
  const moduleIds = modules.map((module) => module.id);
  if (new Set(moduleIds).size !== moduleIds.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['modules'],
      message: 'Module ids must be unique within a playground',
    });
  }
  const orders = modules.map((module) => module.order);
  if (new Set(orders).size !== orders.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['modules'],
      message: 'Module order values must be unique within a playground',
    });
  }
}

export const playgroundWriteSchema = playgroundWriteBase.superRefine(
  (playground, ctx) => refinePlaygroundModules(playground.modules, ctx),
);

export const playgroundPatchSchema = playgroundWriteBase
  .partial()
  .superRefine((patch, ctx) => refinePlaygroundModules(patch.modules, ctx));

export const playgroundParamsSchema = z.object({
  slug: slugSchema,
  playgroundSlug: slugSchema,
});

export const playgroundIdParamsSchema = z.object({
  slug: slugSchema,
  playgroundId: z.string().trim().min(8).max(80),
});

export const playgroundReorderSchema = z.object({
  order: z
    .array(z.string().trim().min(1).max(80))
    .max(L.maxPlaygroundsPerProject),
});

export const playgroundStatusSchema = z.object({
  status: z.enum(PLAYGROUND_STATUSES),
});

export const playgroundExecuteSchema = z.object({
  moduleId: idSchema,
  endpointId: idSchema,
  params: z.record(z.string().max(L.paramNameMaxLength), jsonValueSchema).optional(),
  body: jsonObjectSchema,
});
