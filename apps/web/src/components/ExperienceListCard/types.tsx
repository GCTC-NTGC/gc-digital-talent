import type { ReactElement, ReactNode } from "react";

import type { HeadingRank } from "@gc-digital-talent/ui";

export interface ExperienceItemProps<E> {
  experienceQuery: E;
  index: number;
  listLength: number;
  editPath?: string;
  showEdit?: boolean;
  headingAs?: HeadingRank;
  renderAction?: (title: string) => ReactElement;
  details?: ReactNode;
}
