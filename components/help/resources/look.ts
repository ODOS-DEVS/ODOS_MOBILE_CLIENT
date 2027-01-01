import type { IconName } from "@/components/ui";
import type { ResourceKind, ResourceSummary } from "@/types/resources";

/** One mark per format. */
export const KIND_ICON: Record<ResourceKind, IconName> = {
  video: "play",
  guide: "list",
  spotlight: "star",
  tip: "lightbulb",
  update: "megaphone",
  story: "book-open",
  faq: "messages-square",
};

/** Topic icons, by the name an editor picks. */
const TOPIC_ICONS: Record<string, IconName> = {
  compass: "compass",
  "shopping-bag": "shopping-bag",
  store: "store",
  briefcase: "briefcase",
  sparkles: "layers",
  layers: "layers",
  megaphone: "megaphone",
  lightbulb: "lightbulb",
  "book-open": "book-open",
};

export const topicIcon = (name: string | null | undefined): IconName => (name && TOPIC_ICONS[name]) || "folder";

/** A real picture, or null. Only secure addresses load on a phone. */
export function resourceImage(resource: Pick<ResourceSummary, "coverImageUrl" | "video">): string | null {
  return [resource.coverImageUrl, resource.video?.thumbnailUrl].find((url) => url?.startsWith("https://")) ?? null;
}
