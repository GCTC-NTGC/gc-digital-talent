import { FAR_FUTURE_DATE } from "@gc-digital-talent/date-helpers";
import type {
  AssessmentStep,
  AssessmentStepInput,
  CreatePoolSkillInput,
  LocalizedStringInput,
  Pool,
  PoolSkill,
  UpdatePoolInput,
  UpdateProcessAreaOfSelectionInput,
  UpdateProcessCoreRequirementsInput,
} from "@gc-digital-talent/graphql/schema-types";
import {
  AreaOfSelectionScope,
  AssessmentStepType,
  IndeterminateType,
  PoolAreaOfSelection,
  PoolLanguage,
  PoolOpportunityLength,
  PoolSkillType,
  PositionDuration,
  ProcessIntent,
  SecurityStatus,
  SelectionScope,
  SkillCategory,
  SkillLevel,
} from "@gc-digital-talent/graphql/schema-types";

import { getClassifications } from "./classification";
import { getCommunities } from "./communities";
import { getDepartments } from "./departments";
import type {
  GraphQLContext,
  GraphQLRequestFunc,
  GraphQLResponse,
} from "./graphql";
import { getSkills } from "./skills";
import { getWorkStreams } from "./workStreams";

const defaultPool: Partial<UpdatePoolInput> = {
  closingDate: `${FAR_FUTURE_DATE} 00:00:00`,
  yourImpact: {
    en: "test impact EN",
    fr: "test impact FR",
  },
  keyTasks: { en: "key task EN", fr: "key task FR" },
  language: PoolLanguage.Various,
  securityClearance: SecurityStatus.Secret,
  opportunityLength: PoolOpportunityLength.Various,
  location: {
    en: "test location EN",
    fr: "test location FR",
  },
  isRemote: true,
  areaOfSelection: PoolAreaOfSelection.Public,
  selectionLimitations: [],
  contactEmail: "test@email.com",
};

const Test_CreatePoolMutationDocument = /* GraphQL */ `
  mutation Test_CreatePool($communityId: ID!, $pool: CreatePoolInput!) {
    createPool(communityId: $communityId, pool: $pool) {
      id
      name {
        en
        fr
      }
      community {
        id
      }
    }
  }
`;

interface CreatePoolArgs {
  teamId?: string;
  communityId?: string;
  classificationId?: string;
  departmentId?: string;
}

export const createPool: GraphQLRequestFunc<Pool, CreatePoolArgs> = async (
  ctx,
  opts,
) => {
  const communities = await getCommunities(ctx, {});
  const firstCommunity =
    communities.find((c) => c?.name?.en?.includes("Digital")) ?? communities[0];

  const teamId = opts.teamId ?? firstCommunity?.teamIdForRoleAssignment ?? "";
  const communityId = opts.communityId ?? firstCommunity.id ?? "";

  let classificationId = opts.classificationId;
  if (!classificationId) {
    const classifications = await getClassifications(ctx, {});
    classificationId = classifications[0].id;
  }

  let departmentId = opts.departmentId;
  if (!departmentId) {
    const departments = await getDepartments(ctx, {});
    departmentId = departments[0].id;
  }

  return ctx
    .post<GraphQLResponse<"createPool", Pool>>(
      Test_CreatePoolMutationDocument,
      {
        isPrivileged: true,
        variables: {
          teamId,
          communityId,
          pool: {
            classification: { connect: classificationId },
            department: { connect: departmentId },
          },
        },
      },
    )
    .then((res) => res.createPool);
};

const Test_UpdatePoolMutationDocument = /* GraphQL */ `
  mutation Test_UpdatePool($poolId: ID!, $pool: UpdatePoolInput!) {
    updatePool(id: $poolId, pool: $pool) {
      id
    }
  }
`;

interface UpdatePoolArgs {
  poolId: string;
  pool: UpdatePoolInput;
}

export const updatePool: GraphQLRequestFunc<Pool, UpdatePoolArgs> = async (
  ctx,
  { poolId, pool },
) => {
  return ctx
    .post<GraphQLResponse<"updatePool", Pool>>(
      Test_UpdatePoolMutationDocument,
      {
        isPrivileged: true,
        variables: {
          poolId,
          pool,
        },
      },
    )
    .then((res) => {
      return res.updatePool;
    });
};

const Test_UpdateProcessCoreRequirementsMutationDocument = /* GraphQL */ `
  mutation Test_UpdateProcessCoreRequirements(
    $poolId: UUID!
    $pool: UpdateProcessCoreRequirementsInput!
  ) {
    updateProcessCoreRequirements(id: $poolId, pool: $pool) {
      id
    }
  }
`;

interface UpdateProcessCoreRequirementsArgs {
  poolId: string;
  pool: UpdateProcessCoreRequirementsInput;
}

export const updateProcessCoreRequirements: GraphQLRequestFunc<
  Pool,
  UpdateProcessCoreRequirementsArgs
> = async (ctx, { poolId, pool }) => {
  return ctx
    .post<GraphQLResponse<"updateProcessCoreRequirements", Pool>>(
      Test_UpdateProcessCoreRequirementsMutationDocument,
      {
        isPrivileged: true,
        variables: {
          poolId,
          pool,
        },
      },
    )
    .then((res) => {
      return res.updateProcessCoreRequirements;
    });
};

const Test_UpdateProcessAreaOfSelectionMutationDocument = /* GraphQL */ `
  mutation Test_UpdateProcessAreaOfSelection(
    $poolId: UUID!
    $pool: UpdateProcessAreaOfSelectionInput!
  ) {
    updateProcessAreaOfSelection(id: $poolId, pool: $pool) {
      id
    }
  }
`;

interface UpdateProcessAreaOfSelectionArgs {
  poolId: string;
  pool?: UpdateProcessAreaOfSelectionInput;
}

export const defaultAreaOfSelection: UpdateProcessAreaOfSelectionInput = {
  selectionScope: SelectionScope.External,
  areaOfSelectionScope: AreaOfSelectionScope.National,
  positionDuration: [PositionDuration.Permanent],
  indeterminateType: [IndeterminateType.Appointment],
};

export const updateProcessAreaOfSelection: GraphQLRequestFunc<
  Pool,
  UpdateProcessAreaOfSelectionArgs
> = async (ctx, { poolId, pool }) => {
  return ctx
    .post<GraphQLResponse<"updateProcessAreaOfSelection", Pool>>(
      Test_UpdateProcessAreaOfSelectionMutationDocument,
      {
        isPrivileged: true,
        variables: {
          poolId,
          pool: { ...defaultAreaOfSelection, ...pool },
        },
      },
    )
    .then((res) => {
      return res.updateProcessAreaOfSelection;
    });
};

const Test_CreatePoolSkillMutationDocument = /* GraphQL */ `
  mutation Test_CreatePoolSkill($poolSkill: CreatePoolSkillInput!) {
    createPoolSkill(poolSkill: $poolSkill) {
      id
    }
  }
`;

interface CreatePoolSkillArgs {
  poolSkill: CreatePoolSkillInput;
}

export const createPoolSkill: GraphQLRequestFunc<
  PoolSkill,
  CreatePoolSkillArgs
> = async (ctx, { poolSkill }) => {
  let skillId: string | undefined = poolSkill.skillId;
  if (!skillId) {
    const technicalSkill = await getSkills(ctx, {}).then((skills) => {
      return skills.find(
        (skill) => skill.category.value === SkillCategory.Technical,
      );
    });
    skillId = technicalSkill?.id;
  }

  return ctx
    .post<GraphQLResponse<"createPoolSkill", PoolSkill>>(
      Test_CreatePoolSkillMutationDocument,
      {
        isPrivileged: true,
        variables: {
          poolSkill,
        },
      },
    )
    .then((res) => {
      return res.createPoolSkill;
    });
};

const Test_PublishPoolMutationDocument = /* GraphQL */ `
  mutation Test_PublishPool($id: ID!) {
    publishPool(id: $id) {
      id
      publishedAt
    }
  }
`;

export const publishPool: GraphQLRequestFunc<Pool, string> = async (
  ctx,
  id,
) => {
  return ctx
    .post<GraphQLResponse<"publishPool", Pool>>(
      Test_PublishPoolMutationDocument,
      {
        isPrivileged: true,
        variables: { id },
      },
    )
    .then((res) => res.publishPool);
};

const Test_AddAssessmentStepMutationDocument = /* GraphQL */ `
  mutation Test_AddAssessmentStep(
    $poolId: UUID!
    $assessmentStep: AssessmentStepInput!
  ) {
    createAssessmentStep(poolId: $poolId, assessmentStep: $assessmentStep) {
      id
    }
  }
`;
interface AddAssessmentPlanToPoolArgs {
  poolId: string;
  assessmentStep: AssessmentStepInput;
}

export const createAssessmentStep: GraphQLRequestFunc<
  AssessmentStep,
  AddAssessmentPlanToPoolArgs
> = async (ctx, { poolId, assessmentStep }) => {
  return ctx
    .post<GraphQLResponse<"createAssessmentStep", AssessmentStep>>(
      Test_AddAssessmentStepMutationDocument,
      {
        isPrivileged: true,
        variables: {
          poolId,
          assessmentStep,
        },
      },
    )
    .then((res) => {
      return res.createAssessmentStep;
    });
};

const Test_PoolSkillsQueryDocument = /* GraphQL */ `
  query PoolSkills($poolId: UUID!) {
    pool(id: $poolId) {
      id
      poolSkills {
        id
        skill {
          id
          name {
            en
            fr
          }
          category {
            value
          }
        }
      }
    }
  }
`;

interface GetPoolSkillsArgs {
  poolId: string;
  categories?: SkillCategory[];
}

/**
 * Get Pool Skills
 *
 * Get all pool skills for a specific pool.
 */
export const getPoolSkills: GraphQLRequestFunc<
  PoolSkill[],
  GetPoolSkillsArgs
> = async (ctx, { poolId, categories }) => {
  const poolSkills = await ctx
    .post<GraphQLResponse<"pool", { id: string; poolSkills: PoolSkill[] }>>(
      Test_PoolSkillsQueryDocument,
      {
        isPrivileged: true,
        variables: { poolId },
      },
    )
    .then((res) => res.pool.poolSkills);
  return poolSkills.filter(
    (ps) =>
      ps.skill?.category?.value !== undefined &&
      (!categories || categories.includes(ps.skill.category.value)),
  );
};

interface CreateAndPublishPoolArgs {
  userId: string;
  teamId?: string;
  communityId?: string;
  name?: LocalizedStringInput;
  classificationId?: string;
  departmentId?: string;
  workStreamId?: string;
  skillIds?: string[];
  input?: UpdatePoolInput;
}

export const createAndPublishPool: GraphQLRequestFunc<
  Pool,
  CreateAndPublishPoolArgs
> = async (
  ctx,
  {
    skillIds,
    name,
    teamId,
    communityId,
    classificationId,
    departmentId,
    workStreamId,
    input,
  },
) => {
  return createPool(ctx, {
    teamId,
    communityId,
    classificationId,
    departmentId,
  }).then(async (pool) => {
    let selectedWorkStreamId = workStreamId;
    if (!selectedWorkStreamId) {
      const workStreams = await getWorkStreams(ctx, {});
      selectedWorkStreamId = workStreams.find(
        (ws) => ws.community?.id == pool.community?.id,
      )?.id;
    }
    if (!selectedWorkStreamId) {
      throw new Error("Failed to pick a work stream for the new pool.");
    }

    await updatePool(ctx, {
      poolId: pool.id,
      pool: {
        ...defaultPool,
        name: name ?? {
          en: `Playwright Test Pool EN ${Date.now().valueOf()}`,
          fr: `Playwright Test Pool FR ${Date.now().valueOf()}`,
        },
        ...input,
        workStream: { connect: selectedWorkStreamId },
      },
    });

    await updateProcessCoreRequirements(ctx, {
      poolId: pool.id,
      pool: { processIntent: ProcessIntent.PoolCandidates },
    });

    await updateProcessAreaOfSelection(ctx, {
      poolId: pool.id,
      pool: {
        selectionScope:
          (input?.areaOfSelection ?? defaultPool.areaOfSelection) ===
          PoolAreaOfSelection.Employees
            ? SelectionScope.Internal
            : SelectionScope.External,
      },
    });

    if (skillIds) {
      await Promise.all(
        skillIds.map(async (skillId) => {
          await createPoolSkill(ctx, {
            poolSkill: {
              poolId: pool.id,
              skillId,
              type: PoolSkillType.Essential,
              requiredLevel: SkillLevel.Beginner,
            },
          });
        }),
      );
    } else {
      const technicalSkill = await getSkills(ctx, {}).then((skills) => {
        return skills.find(
          (skill) => skill.category.value === SkillCategory.Technical,
        );
      });
      const skillId = technicalSkill?.id;
      if (skillId) {
        await createPoolSkill(ctx, {
          poolSkill: {
            poolId: pool.id,
            skillId,
            type: PoolSkillType.Essential,
            requiredLevel: SkillLevel.Beginner,
          },
        });
      }
    }
    const poolSkillsID = await getPoolSkills(ctx, { poolId: pool.id }).then(
      (poolSkills) => poolSkills.map((ps) => ps.id),
    );
    await createAssessmentStep(ctx, {
      poolId: pool.id,
      assessmentStep: {
        type: AssessmentStepType.InterviewIndividual,
        title: {
          en: "Test Individual Interview [EN]",
          fr: "Test Individual Interview [FR]",
        },
        poolSkills: {
          sync: poolSkillsID,
        },
      },
    });
    return await publishPool(ctx, pool.id);
  });
};

const Test_DeletePoolMutationDocument = /* GraphQL */ `
  mutation Test_DeletePool($id: ID!) {
    deletePool(id: $id) {
      id
    }
  }
`;

interface DeletePoolArgs {
  id: string;
}

export const deletePool: GraphQLRequestFunc<Pool, DeletePoolArgs> = async (
  ctx,
  { id },
) => {
  return await ctx
    .post<GraphQLResponse<"deletePool", Pool>>(
      Test_DeletePoolMutationDocument,
      {
        isPrivileged: true,
        variables: { id },
      },
    )
    .then((res) => res.deletePool);
};

export const createAndPublishInternalPool: GraphQLRequestFunc<
  Pool,
  CreateAndPublishPoolArgs
> = async (ctx, args) => {
  return createAndPublishPool(ctx, {
    ...args,
    input: {
      ...args.input,
      areaOfSelection: PoolAreaOfSelection.Employees,
    },
  });
};

const Test_ChangePoolClosingDateMutationDocument = /* GraphQL */ `
  mutation Test_ChangePoolClosingDate($id: ID!, $closingDate: DateTime!) {
    changePoolClosingDate(id: $id, closingDate: $closingDate) {
      id
    }
  }
`;

interface ChangePoolClosingDateArgs {
  id: string;
  closingDate: string;
}

export const changePoolClosingDate: GraphQLRequestFunc<
  Pool,
  ChangePoolClosingDateArgs
> = async (ctx, { id, closingDate }) => {
  return await ctx
    .post<GraphQLResponse<"changePoolClosingDate", Pool>>(
      Test_ChangePoolClosingDateMutationDocument,
      {
        isPrivileged: true,
        variables: { id, closingDate },
      },
    )
    .then((res) => res.changePoolClosingDate);
};

const Test_ClosePoolMutationDocument = /* GraphQL */ `
  mutation Test_ClosePool($id: ID!, $reason: String!) {
    closePool(id: $id, reason: $reason) {
      id
    }
  }
`;

interface ClosePoolArgs {
  id: string;
}

export const closePool: GraphQLRequestFunc<Pool, ClosePoolArgs> = async (
  ctx,
  { id },
) => {
  return await ctx
    .post<GraphQLResponse<"closePool", Pool>>(Test_ClosePoolMutationDocument, {
      isPrivileged: true,
      variables: { id, reason: "Playwright test cleanup" },
    })
    .then((res) => res.closePool);
};

const Test_ArchivePoolMutationDocument = /* GraphQL */ `
  mutation Test_ArchivePool($id: ID!) {
    archivePool(id: $id) {
      id
    }
  }
`;

interface ArchivePoolArgs {
  id: string;
}

/**
 * Close and archive a published pool so it drops out of the
 * PUBLISHED-status listing (e.g. /en/jobs) that future test runs query.
 * Published pools can't be deleted outright (deletePool only allows drafts).
 */
export const archivePool: GraphQLRequestFunc<Pool, ArchivePoolArgs> = async (
  ctx,
  { id },
) => {
  return await ctx
    .post<GraphQLResponse<"archivePool", Pool>>(
      Test_ArchivePoolMutationDocument,
      {
        isPrivileged: true,
        variables: { id },
      },
    )
    .then((res) => res.archivePool);
};

export const retirePublishedPool = async (ctx: GraphQLContext, id: string) => {
  await closePool(ctx, { id });
  await archivePool(ctx, { id });
};

const Test_PublishedPoolsQueryDocument = /* GraphQL */ `
  query Test_PublishedPools {
    poolsPaginated(
      first: 100
      where: { statuses: [PUBLISHED], canAdmin: true }
    ) {
      data {
        id
        poolCandidatesCount
      }
    }
  }
`;

/**
 * Get a published process the user manages that has at least one candidate
 */
export const getPublishedPoolWithCandidates: GraphQLRequestFunc<Pool> = async (
  ctx,
) => {
  const pool = await ctx
    .post<GraphQLResponse<"poolsPaginated", { data: Pool[] }>>(
      Test_PublishedPoolsQueryDocument,
      { isPrivileged: true },
    )
    .then((res) =>
      res.poolsPaginated.data.find(
        ({ poolCandidatesCount }) => (poolCandidatesCount ?? 0) > 0,
      ),
    );
  if (!pool) {
    throw new Error("No published process with candidates");
  }
  return pool;
};

const Test_GetPoolsDocument = /* GraphQL */ `
  query Test_GetClosedPools {
    poolsPaginated(
      where: { statuses: [CLOSED], isHidden: false }
      first: 10
      orderBy: { column: CLOSING_DATE, order: DESC }
    ) {
      data {
        id
        name {
          en
          fr
        }
        closingDate
        classification {
          group
          groupAndLevel
          minSalary
          maxSalary
        }
        department {
          name {
            en
            fr
          }
        }
        workStream {
          name {
            en
            fr
          }
        }
        opportunityLength {
          label {
            en
            fr
          }
        }
        positionDuration {
          value
        }
        indeterminateType {
          label {
            en
            fr
          }
        }
        specificStaffingType {
          label {
            en
            fr
          }
        }
        employmentLengthYears
        employmentLengthMonths
        isRemote
        location {
          en
          fr
        }
        language {
          label {
            en
            fr
          }
        }
        securityClearance {
          label {
            en
            fr
          }
        }
        processIntent {
          value
          label {
            en
            fr
          }
        }
        numberOfPositions
        knownNumberOfPositions {
          label {
            en
            fr
          }
        }
        exceedsLocationLimit
        locations {
          name {
            en
            fr
          }
          provinceTerritory {
            label {
              en
              fr
            }
          }
          isMainOffice
        }
        officePresence {
          label {
            en
            fr
          }
        }
        processNumber
        contactEmail
        specialNote {
          en
          fr
        }
        yourImpact {
          en
          fr
        }
        keyTasks {
          en
          fr
        }
        aboutUs {
          en
          fr
        }
        whatToExpect {
          en
          fr
        }
        whatToExpectAdmission {
          en
          fr
        }
        poolSkills {
          type {
            value
          }
          requiredLevel
          skill {
            name {
              en
              fr
            }
            description {
              en
              fr
            }
            category {
              value
            }
          }
        }
      }
    }
  }
`;

// Closed pools are archived by a daily job, so skip pools closed in the last day
export const getClosedPool: GraphQLRequestFunc<
  Pool,
  { classificationGroup: string }
> = async (ctx, { classificationGroup }) => {
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const pool = await ctx
    .post<GraphQLResponse<"poolsPaginated", { data: Pool[] }>>(
      Test_GetPoolsDocument,
      {},
    )
    .then((res) =>
      res.poolsPaginated.data.find(
        (p) =>
          p.classification?.group === classificationGroup &&
          Date.parse(`${p.closingDate}Z`) < oneDayAgo,
      ),
    );
  if (!pool)
    throw new Error(`No ${classificationGroup} pool closed over a day ago`);
  return pool;
};
