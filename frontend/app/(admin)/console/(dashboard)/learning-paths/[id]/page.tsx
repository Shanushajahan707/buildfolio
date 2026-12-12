import { LearningPathEditor } from "@/components/admin/learning-paths/LearningPathEditor";

export const instant = false;

export default async function LearningPathEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LearningPathEditor pathId={id} />;
}
