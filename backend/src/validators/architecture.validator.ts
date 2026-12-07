import { z } from 'zod';
import {
  ARCHITECTURE_CARDINALITIES,
  ARCHITECTURE_DIAGRAM_TYPES,
  ARCHITECTURE_EDGE_DIRECTIONS,
  ARCHITECTURE_NODE_CATEGORIES,
  ARCHITECTURE_RELATIONSHIP_TYPES,
  ARCHITECTURE_STYLES,
} from '../entities/architecture.entity.js';
import type { JsonMetadataValue } from '../entities/architecture.entity.js';
import { DOC_VISIBILITIES } from '../entities/documentation.entity.js';
import { PROJECT_COMPLEXITIES } from '../entities/project.entity.js';
import { galleryItemSchema } from './admin.validator.js';

const archIdSchema = z.string().trim().min(1).max(80);

export const diagramSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(120);

export const architectureDiagramParamsSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(120),
  diagramSlug: diagramSlugSchema,
});

const MAX_METADATA_LENGTH = 20000;

const metadataValueSchema: z.ZodType<JsonMetadataValue> = z.lazy(() =>
  z.union([
    z.string().max(2000),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(metadataValueSchema).max(100),
    z.record(z.string().max(120), metadataValueSchema),
  ]),
);

const nodeMetadataSchema = z
  .record(z.string().max(120), metadataValueSchema)
  .superRefine((value, ctx) => {
    try {
      const serialized = JSON.stringify(value);
      if (serialized && serialized.length > MAX_METADATA_LENGTH) {
        ctx.addIssue({
          code: 'custom',
          message: `Node metadata exceeds ${MAX_METADATA_LENGTH} characters`,
        });
      }
    } catch {
      ctx.addIssue({ code: 'custom', message: 'Metadata must be JSON-serializable' });
    }
  });

const nodeFieldSchema = z.object({
  name: z.string().trim().min(1).max(120),
  type: z.string().trim().min(1).max(60),
  required: z.boolean().optional(),
  primaryKey: z.boolean().optional(),
  references: z.string().trim().min(1).max(200).optional(),
});

const nodePositionSchema = z.object({
  x: z.number().finite().min(-100000).max(100000),
  y: z.number().finite().min(-100000).max(100000),
});

const architectureNodeSchema = z.object({
  id: archIdSchema,
  label: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  category: z.enum(ARCHITECTURE_NODE_CATEGORIES),
  technology: z.string().trim().min(1).max(120).optional(),
  icon: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{1,60}$/, 'Expected a lowercase icon identifier')
    .optional(),
  image: galleryItemSchema.optional(),
  position: nodePositionSchema,
  metadata: nodeMetadataSchema.optional(),
  docPageSlug: diagramSlugSchema.optional(),
  apiEndpointId: archIdSchema.optional(),
  fields: z.array(nodeFieldSchema).max(100).optional(),
  visibility: z.enum(DOC_VISIBILITIES),
});

const architectureEdgeSchema = z.object({
  id: archIdSchema,
  source: archIdSchema,
  target: archIdSchema,
  label: z.string().max(200).optional(),
  type: z.enum(ARCHITECTURE_RELATIONSHIP_TYPES),
  direction: z.enum(ARCHITECTURE_EDGE_DIRECTIONS),
  animated: z.boolean().optional(),
  description: z.string().max(2000).optional(),
  cardinality: z.enum(ARCHITECTURE_CARDINALITIES).optional(),
});

const legendItemSchema = z.object({
  id: archIdSchema,
  label: z.string().trim().min(1).max(120),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Expected a hex color')
    .optional(),
  description: z.string().max(500).optional(),
});

const annotationSchema = z.object({
  id: archIdSchema,
  text: z.string().trim().min(1).max(2000),
  nodeId: archIdSchema.optional(),
});

const flowStepSchema = z.object({
  nodeId: archIdSchema,
  edgeId: archIdSchema.optional(),
  explanation: z.string().trim().min(1).max(2000),
});

const flowSchema = z.object({
  id: archIdSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().max(1000).optional(),
  steps: z.array(flowStepSchema).min(1).max(100),
});

export const architectureDiagramSchema = z
  .object({
    id: archIdSchema,
    slug: diagramSlugSchema,
    title: z.string().trim().min(1).max(200),
    description: z.string().max(2000).optional(),
    type: z.enum(ARCHITECTURE_DIAGRAM_TYPES),
    order: z.number().int().min(0).max(100000).optional(),
    visibility: z.enum(DOC_VISIBILITIES),
    templateId: z.string().trim().min(1).max(80).optional(),
    nodes: z.array(architectureNodeSchema).max(200),
    edges: z.array(architectureEdgeSchema).max(400),
    legend: z.array(legendItemSchema).max(50).optional(),
    annotations: z.array(annotationSchema).max(100).optional(),
    flows: z.array(flowSchema).max(50).optional(),
  })
  .superRefine((diagram, ctx) => {
    const nodeIds = new Set<string>();
    for (const [index, node] of diagram.nodes.entries()) {
      if (nodeIds.has(node.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['nodes', index, 'id'],
          message: `Duplicate node id "${node.id}"`,
        });
      }
      nodeIds.add(node.id);
    }

    const edgeIds = new Set<string>();
    for (const [index, edge] of diagram.edges.entries()) {
      if (edgeIds.has(edge.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['edges', index, 'id'],
          message: `Duplicate edge id "${edge.id}"`,
        });
      }
      edgeIds.add(edge.id);
      if (!nodeIds.has(edge.source)) {
        ctx.addIssue({
          code: 'custom',
          path: ['edges', index, 'source'],
          message: `Edge "${edge.id}" references unknown source node "${edge.source}"`,
        });
      }
      if (!nodeIds.has(edge.target)) {
        ctx.addIssue({
          code: 'custom',
          path: ['edges', index, 'target'],
          message: `Edge "${edge.id}" references unknown target node "${edge.target}"`,
        });
      }
    }

    const legendIds = new Set<string>();
    for (const [index, item] of (diagram.legend ?? []).entries()) {
      if (legendIds.has(item.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['legend', index, 'id'],
          message: `Duplicate legend id "${item.id}"`,
        });
      }
      legendIds.add(item.id);
    }

    const annotationIds = new Set<string>();
    for (const [index, annotation] of (diagram.annotations ?? []).entries()) {
      if (annotationIds.has(annotation.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['annotations', index, 'id'],
          message: `Duplicate annotation id "${annotation.id}"`,
        });
      }
      annotationIds.add(annotation.id);
      if (annotation.nodeId && !nodeIds.has(annotation.nodeId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['annotations', index, 'nodeId'],
          message: `Annotation "${annotation.id}" references unknown node "${annotation.nodeId}"`,
        });
      }
    }

    const flowIds = new Set<string>();
    for (const [flowIndex, flow] of (diagram.flows ?? []).entries()) {
      if (flowIds.has(flow.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['flows', flowIndex, 'id'],
          message: `Duplicate flow id "${flow.id}"`,
        });
      }
      flowIds.add(flow.id);
      for (const [stepIndex, step] of flow.steps.entries()) {
        if (!nodeIds.has(step.nodeId)) {
          ctx.addIssue({
            code: 'custom',
            path: ['flows', flowIndex, 'steps', stepIndex, 'nodeId'],
            message: `Flow "${flow.id}" references unknown node "${step.nodeId}"`,
          });
        }
        if (step.edgeId && !edgeIds.has(step.edgeId)) {
          ctx.addIssue({
            code: 'custom',
            path: ['flows', flowIndex, 'steps', stepIndex, 'edgeId'],
            message: `Flow "${flow.id}" references unknown edge "${step.edgeId}"`,
          });
        }
      }
    }

    if (diagram.type === 'database-relationship') {
      for (const [index, node] of diagram.nodes.entries()) {
        const fieldNames = new Set<string>();
        for (const field of node.fields ?? []) {
          if (fieldNames.has(field.name)) {
            ctx.addIssue({
              code: 'custom',
              path: ['nodes', index, 'fields'],
              message: `Duplicate field "${field.name}" on node "${node.id}"`,
            });
          }
          fieldNames.add(field.name);
        }
      }
      for (const [index, edge] of diagram.edges.entries()) {
        if (!edge.cardinality) {
          ctx.addIssue({
            code: 'custom',
            path: ['edges', index, 'cardinality'],
            message: `Database relationship edge "${edge.id}" requires a cardinality`,
          });
        }
      }
    }
  });

export const architectureSchema = z
  .object({
    enabled: z.boolean(),
    title: z.string().max(200).optional(),
    summary: z.string().max(1000).optional(),
    description: z.string().max(20000).optional(),
    style: z.enum(ARCHITECTURE_STYLES).optional(),
    complexity: z.enum(PROJECT_COMPLEXITIES).optional(),
    lastUpdated: z
      .string()
      .trim()
      .regex(
        /^\d{4}-\d{2}-\d{2}([T ].*)?$/,
        'Expected an ISO date or datetime',
      )
      .max(40)
      .nullish(),
    visibility: z.enum(DOC_VISIBILITIES),
    diagrams: z.array(architectureDiagramSchema).max(100),
  })
  .superRefine((value, ctx) => {
    const slugs = new Set<string>();
    const ids = new Set<string>();
    for (const [index, diagram] of value.diagrams.entries()) {
      if (slugs.has(diagram.slug)) {
        ctx.addIssue({
          code: 'custom',
          path: ['diagrams', index, 'slug'],
          message: `Duplicate diagram slug "${diagram.slug}"`,
        });
      }
      slugs.add(diagram.slug);
      if (ids.has(diagram.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['diagrams', index, 'id'],
          message: `Duplicate diagram id "${diagram.id}"`,
        });
      }
      ids.add(diagram.id);
    }
  });

export type ArchitectureDiagramInput = z.infer<typeof architectureDiagramSchema>;
export type ArchitectureProfileInput = z.infer<typeof architectureSchema>;
