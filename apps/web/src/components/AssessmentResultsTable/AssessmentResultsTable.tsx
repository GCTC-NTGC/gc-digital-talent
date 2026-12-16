import type { ColumnDef } from "@tanstack/react-table";
import { createColumnHelper } from "@tanstack/react-table";
import uniqueId from "lodash/uniqueId";
import { useIntl } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import {
  AssessmentResultType,
  getFragment,
  graphql,
  PoolSkillType,
} from "@gc-digital-talent/graphql";
import { notEmpty, unpackMaybes } from "@gc-digital-talent/helpers";
import { localizedString } from "@gc-digital-talent/i18n";
import { Notice } from "@gc-digital-talent/ui";

import Table from "~/components/Table/ResponsiveTable/ResponsiveTable";
import adminMessages from "~/messages/adminMessages";
import processMessages from "~/messages/processMessages";
import { getOrderedSteps } from "~/utils/poolCandidate";

import cells from "../Table/cells";
import type { AssessmentTableRow } from "./types";
import { buildColumn, columnHeader, columnStatus } from "./utils";

const columnHelper = createColumnHelper<AssessmentTableRow>();

export const AssessmentResultsTable_Fragment = graphql(/* GraphQL */ `
  fragment AssessmentResultsTable on PoolCandidate {
    id
    profileSnapshot
    educationRequirementOption {
      value
      label {
        localized
      }
    }
    educationRequirementExperiences {
      id
    }
    screeningQuestionResponses {
      id
      answer
      screeningQuestion {
        id
        question {
          localized
        }
      }
    }
    assessmentStatus {
      overallAssessmentStatus
    }
    assessmentResults {
      id
      assessmentDecision {
        value
        label {
          localized
        }
      }
      assessmentDecisionLevel {
        value
        label {
          localized
        }
      }
      assessmentResultType
      assessmentStep {
        id
        type {
          value
          label {
            localized
          }
        }
        title {
          localized
        }
      }
      justifications {
        value
        label {
          localized
        }
      }
      assessmentDecisionLevel {
        value
        label {
          localized
        }
      }
      skillDecisionNotes
      poolSkill {
        id
        type {
          value
          label {
            localized
          }
        }
        requiredLevel
        skill {
          id
          category {
            value
            label {
              localized
            }
          }
          key
          name {
            localized
          }
          description {
            localized
          }
        }
      }
    }
    pool {
      id
      name {
        localized
      }
      assessmentSteps {
        id
        title {
          localized
        }
        type {
          value
          label {
            localized
          }
        }
        sortOrder
        poolSkills {
          id
        }
      }
      poolSkills {
        id
        type {
          value
          label {
            localized
          }
        }
        skill {
          id
          category {
            value
            label {
              localized
            }
          }
          key
          name {
            localized
          }
        }
      }
    }
    ...ScreeningDecisionDialog
  }
`);

interface AssessmentResultsTableProps {
  poolCandidateQuery: FragmentType<typeof AssessmentResultsTable_Fragment>;
}

const AssessmentResultsTable = ({
  poolCandidateQuery,
}: AssessmentResultsTableProps) => {
  const intl = useIntl();
  const poolCandidate = getFragment(
    AssessmentResultsTable_Fragment,
    poolCandidateQuery,
  );

  // Get assessment steps from pool
  const assessmentSteps = unpackMaybes(poolCandidate?.pool?.assessmentSteps);

  if (!assessmentSteps.length) {
    return (
      <Notice.Root>
        <Notice.Content>
          <p>{intl.formatMessage(processMessages.noAssessmentPlan)}</p>
        </Notice.Content>
      </Notice.Root>
    );
  }

  // Get pool skills from pool
  const poolSkills = unpackMaybes(poolCandidate?.pool?.poolSkills);

  // Get assessment results from pool candidate
  const assessmentResultsMaybes = unpackMaybes(
    poolCandidate?.assessmentResults,
  );
  const assessmentResults = assessmentResultsMaybes.filter(notEmpty);

  // Create data for table containing pool skill with matching results and sort pool skills
  const assessmentTableRows: AssessmentTableRow[] = poolSkills
    .map((poolSkill) => {
      const matchingAssessmentResults = assessmentResults.filter(
        (result) => result.poolSkill?.id === poolSkill.id,
      );
      return {
        poolSkill,
        assessmentResults: matchingAssessmentResults,
      };
    })
    .sort((a, b) => {
      if (
        a.poolSkill.type?.value === PoolSkillType.Essential &&
        b.poolSkill.type?.value === PoolSkillType.Nonessential
      ) {
        return -1;
      }

      if (
        a.poolSkill.type?.value === PoolSkillType.Nonessential &&
        b.poolSkill.type?.value === PoolSkillType.Essential
      ) {
        return 1;
      }

      return Intl.Collator().compare(
        localizedString(a.poolSkill.skill?.name?.localized, {
          intl,
          fallback: "",
        }),
        localizedString(b.poolSkill.skill?.name?.localized, {
          intl,
          fallback: "",
        }),
      );
    });

  const educationResults = assessmentResults.filter(
    (assessmentResult) =>
      assessmentResult.assessmentResultType === AssessmentResultType.Education,
  );

  // Create the education requirement assessment table row
  const educationTableRow: AssessmentTableRow = {
    poolSkill: undefined,
    assessmentResults: educationResults ?? [],
  };

  // Sort the pools assessment steps then build columns for the poolCandidates assessment results
  const sortedAssessmentSteps = getOrderedSteps(assessmentSteps);
  const assessmentStepColumns = sortedAssessmentSteps.reduce(
    (accumulator: ColumnDef<AssessmentTableRow>[], assessmentStep) => {
      const type = assessmentStep.type?.value ?? null;
      const id = uniqueId("results-table-column");
      const status = columnStatus(
        { id: assessmentStep.id },
        poolCandidate?.assessmentStatus,
      );

      const typeName = localizedString(assessmentStep.type?.label?.localized, {
        intl,
      });
      const header = columnHeader(typeName, status, type, intl);

      return [
        ...accumulator,
        buildColumn({
          id,
          header,
          altHeader: typeName,
          intl,
          dialogProps: {
            query: poolCandidate,
            stepId: assessmentStep.id,
          },
        }),
      ];
    },
    [],
  );

  // Insert skills header at top of columns order
  const requirementsColumn = columnHelper.accessor(
    ({ poolSkill }) =>
      localizedString(poolSkill?.skill?.name?.localized, { intl }),
    {
      id: "requirement",
      header: intl.formatMessage({
        defaultMessage: "Requirement",
        id: "jAWP0X",
        description:
          "Header for requirement section of assessment results table",
      }),
      cell: ({ row: { original } }) =>
        cells.jsx(
          <span>
            {original.poolSkill ? (
              <>
                {intl.formatMessage(
                  {
                    defaultMessage: "{skill} ({type})",
                    id: "PUYiNT",
                    description: "Formatted skill name and type",
                  },
                  {
                    skill: localizedString(
                      original.poolSkill?.skill?.name?.localized,
                      { intl },
                    ),
                    type: localizedString(
                      original.poolSkill.type?.label?.localized,
                      { intl },
                    ),
                  },
                )}
              </>
            ) : (
              <span>
                {intl.formatMessage(processMessages.educationRequirement)}
              </span>
            )}
          </span>,
        ),
    },
  ) as ColumnDef<AssessmentTableRow>;

  const data = [educationTableRow, ...assessmentTableRows];
  const columns = [requirementsColumn, ...assessmentStepColumns];

  return (
    <Table<AssessmentTableRow>
      data={data}
      caption={intl.formatMessage(adminMessages.assessmentResults)}
      columns={columns}
    />
  );
};

export default AssessmentResultsTable;
