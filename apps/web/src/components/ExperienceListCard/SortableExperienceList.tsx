import { useState } from "react";

import type { FragmentType } from "@gc-digital-talent/graphql";

import type { ExperienceType } from "~/types/experience";

import ExperienceListCard, {
  type ExperienceListCard_Fragment,
} from "./ExperienceListCard";
import ExperienceListSortSelector, {
  type SortValue,
} from "./ExperienceListSortSelector";

const EXPERIENCE_TYPES: ExperienceType[] = [
  "work",
  "education",
  "community",
  "personal",
  "award",
];

interface SortableExperienceListProps {
  experiencesQuery: FragmentType<typeof ExperienceListCard_Fragment>[];
  applicationId?: string;
  showEdit?: boolean;
}

const SortableExperienceList = ({
  experiencesQuery,
  applicationId,
  showEdit,
}: SortableExperienceListProps) => {
  const [sortBy, setSortBy] = useState<SortValue>("type");

  return (
    <>
      <ExperienceListSortSelector sortBy={sortBy} setSortBy={setSortBy} />
      {sortBy === "type" ? (
        <div className="grid gap-6">
          {EXPERIENCE_TYPES.map((type) => (
            <ExperienceListCard
              key={type}
              type={type}
              experiencesQuery={experiencesQuery}
              applicationId={applicationId}
              showEdit={showEdit}
            />
          ))}
        </div>
      ) : (
        <ExperienceListCard
          type="timeline"
          experiencesQuery={experiencesQuery}
          applicationId={applicationId}
          showEdit={showEdit}
        />
      )}
    </>
  );
};

export default SortableExperienceList;
