import type { ReactElement, ReactNode } from "react";

import type { HeadingRank } from "@gc-digital-talent/ui";

type RenderAction = (title: string) => ReactElement;

interface BaseExperienceItemProps<E> {
  experienceQuery: E;
  index: number;
  listLength: number;
  editPath?: string;
  showEdit?: boolean;
  headingAs?: HeadingRank;
  details?: ReactNode;
}

interface EndActionItemProps<E> extends BaseExperienceItemProps<E> {
  renderAction?: RenderAction;
  renderTimelineAction?: never;
}

interface TimelineActionItemProps<E> extends BaseExperienceItemProps<E> {
  renderAction?: never;
  renderTimelineAction: RenderAction;
}

export type ExperienceItemProps<E> =
  | EndActionItemProps<E>
  | TimelineActionItemProps<E>;
