"use client";

import Link from "next/link";
import {
  ArrowRight,
  GitCompareArrows,
  X,
} from "lucide-react";
import type {
  EcosystemNode,
  EcosystemProjectDetail,
  EcosystemRelationship,
} from "@/types/ecosystem";
import {
  ECOSYSTEM_RELATIONSHIP_LABELS,
  type EcosystemRelationshipType,
} from "@/types/ecosystem";
import {
  approachLabel,
  complexityLabel,
  projectCategoryLabel,
} from "../explore/labels";
import { AddToCompareButton } from "../compare/AddToCompareButton";
import { trackEvent } from "@/lib/analytics";
import { relationshipColor } from "./EcosystemLegend";

function humanize(value: string): string {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function TypeChips({ types }: { types: EcosystemRelationshipType[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {types.map((type) => (
        <span
          key={type}
          className="rounded-full border px-2 py-0.5 font-mono text-[10px]"
          style={{
            borderColor: `${relationshipColor(type)}55`,
            color: relationshipColor(type),
          }}
        >
          {ECOSYSTEM_RELATIONSHIP_LABELS[type]}
        </span>
      ))}
    </span>
  );
}

function StrengthBar({ strength }: { strength: number }) {
  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={`Relationship strength ${strength}/100`}
      aria-label={`Relationship strength ${strength} out of 100`}
    >
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-raised">
        <span
          className="block h-full rounded-full bg-accent"
          style={{ width: `${strength}%` }}
        />
      </span>
      <span className="font-mono text-[10px] text-muted">{strength}</span>
    </span>
  );
}

function RelationshipRow({
  relationship,
  otherTitle,
  onSelect,
}: {
  relationship: EcosystemRelationship;
  otherTitle: string;
  onSelect: (id: string) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(relationship.id)}
        className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-left transition-colors hover:border-accent/60"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {otherTitle}
          </span>
          <StrengthBar strength={relationship.strength} />
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2">
          <TypeChips types={relationship.types} />
        </span>
        <span className="mt-1.5 block text-xs text-muted">
          {relationship.explanation}
        </span>
      </button>
    </li>
  );
}

export function ProjectRelationshipPanel({
  node,
  relationships,
  nodeBySlug,
  selectedRelationship,
  detail,
  onClear,
  onSelectRelationship,
  onTechnologySelect,
}: {
  node: EcosystemNode | null;
  relationships: EcosystemRelationship[];
  nodeBySlug: Map<string, EcosystemNode>;
  selectedRelationship: EcosystemRelationship | null;
  detail: EcosystemProjectDetail | null;
  onClear: () => void;
  onSelectRelationship: (id: string | null) => void;
  onTechnologySelect: (name: string) => void;
}) {
  const effectiveNode = node ?? detail?.node ?? null;

  if (selectedRelationship) {
    const source = nodeBySlug.get(selectedRelationship.sourceSlug);
    const target = nodeBySlug.get(selectedRelationship.targetSlug);
    const sourceTitle =
      source?.title ??
      detail?.connectedProjects.find(
        (n) => n.slug === selectedRelationship.sourceSlug,
      )?.title ??
      selectedRelationship.sourceSlug;
    const targetTitle =
      target?.title ??
      detail?.connectedProjects.find(
        (n) => n.slug === selectedRelationship.targetSlug,
      )?.title ??
      selectedRelationship.targetSlug;
    return (
      <div className="rounded-2xl border border-border bg-surface/60 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
              Relationship
            </p>
            <h3 className="mt-1 text-base font-semibold text-foreground">
              {sourceTitle} ↔ {targetTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear selection"
            className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-accent hover:text-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <TypeChips types={selectedRelationship.types} />
          <StrengthBar strength={selectedRelationship.strength} />
        </div>
        <p className="mt-3 text-sm text-muted">
          {selectedRelationship.explanation}
        </p>
        {selectedRelationship.sharedAttributes.technologies?.length ? (
          <div className="mt-3">
            <p className="text-xs font-medium text-muted">Shared technologies</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {selectedRelationship.sharedAttributes.technologies.map((tech) => (
                <button
                  key={tech}
                  type="button"
                  onClick={() => onTechnologySelect(tech)}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  {tech}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/projects/${selectedRelationship.sourceSlug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            {sourceTitle} <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            href={`/projects/${selectedRelationship.targetSlug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            {targetTitle} <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  if (!effectiveNode) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-5">
        <p className="text-sm text-muted">
          Select a project node or a relationship in the graph to see how
          projects connect — shared technologies, categories, approaches,
          complexity, and architecture styles.
        </p>
      </div>
    );
  }

  const slug = effectiveNode.slug;
  const nodeRelationships = (
    node !== null ? relationships : (detail?.relationships ?? [])
  ).filter((rel) => rel.sourceSlug === slug || rel.targetSlug === slug);
  const connected = nodeRelationships.map((rel) => {
    const otherSlug = rel.sourceSlug === slug ? rel.targetSlug : rel.sourceSlug;
    const other =
      nodeBySlug.get(otherSlug) ??
      detail?.connectedProjects.find((n) => n.slug === otherSlug);
    return { rel, otherTitle: other?.title ?? otherSlug };
  });

  return (
    <div className="rounded-2xl border border-border bg-surface/60 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
            Project
          </p>
          <h3 className="mt-1 truncate text-base font-semibold text-foreground">
            {effectiveNode.title}
          </h3>
          <p className="mt-0.5 truncate text-sm text-muted">
            {effectiveNode.tagline}
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear selection"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-muted">Category</dt>
          <dd className="text-foreground">
            {projectCategoryLabel(effectiveNode.category)}
          </dd>
        </div>
        {effectiveNode.approach ? (
          <div>
            <dt className="text-muted">Approach</dt>
            <dd className="text-foreground">
              {approachLabel(effectiveNode.approach)}
            </dd>
          </div>
        ) : null}
        {effectiveNode.complexity ? (
          <div>
            <dt className="text-muted">Complexity</dt>
            <dd className="text-foreground">
              {complexityLabel(effectiveNode.complexity)}
            </dd>
          </div>
        ) : null}
        {effectiveNode.architectureStyle ? (
          <div>
            <dt className="text-muted">Architecture</dt>
            <dd className="text-foreground">
              {humanize(effectiveNode.architectureStyle)}
            </dd>
          </div>
        ) : null}
        <div className="col-span-2 sm:col-span-3">
          <dt className="text-muted">Technologies</dt>
          <dd className="mt-1 flex flex-wrap gap-1.5">
            {effectiveNode.technologies.slice(0, 10).map((tech) => (
              <button
                key={`${tech.name}-${tech.category}`}
                type="button"
                onClick={() => onTechnologySelect(tech.name)}
                className="rounded-full border border-border px-2 py-0.5 text-[11px] text-foreground transition-colors hover:border-accent hover:text-accent"
                title={`Filter ecosystem by ${tech.name}`}
              >
                {tech.name}
              </button>
            ))}
            {effectiveNode.technologies.length > 10 ? (
              <span className="px-1 py-0.5 text-[11px] text-muted">
                +{effectiveNode.technologies.length - 10} more
              </span>
            ) : null}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={effectiveNode.href}
          onClick={() =>
            trackEvent({
              eventType: "ecosystem_project_opened",
              projectSlug: effectiveNode.slug,
              metadata: { sourceComponent: "ecosystem-panel" },
            })
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
        >
          Open project <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <AddToCompareButton slug={effectiveNode.slug} />
        {effectiveNode.technologies.length > 0 ? (
          <Link
            href={`/projects/technology/${encodeURIComponent(
              effectiveNode.technologies[0]!.name,
            )}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            Technology projects
          </Link>
        ) : null}
      </div>

      <div className="mt-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
          Connected projects ({connected.length})
        </p>
        {connected.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            No documented relationships in the current view.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {connected.map(({ rel, otherTitle }) => (
              <RelationshipRow
                key={rel.id}
                relationship={rel}
                otherTitle={otherTitle}
                onSelect={onSelectRelationship}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
