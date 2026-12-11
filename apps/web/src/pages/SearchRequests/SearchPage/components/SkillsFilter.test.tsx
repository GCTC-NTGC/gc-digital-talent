import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Provider as GraphqlProvider } from "urql";
import { fromValue } from "wonka";

import { renderWithProviders } from "@gc-digital-talent/vitest-helpers";

import type { FormValues } from "~/types/talentRequestForm";

import SkillsFilter from "./SkillsFilter";

const skills = [
  { id: "skill-1", name: { localized: "JavaScript" } },
  { id: "skill-2", name: { localized: "Software architecture" } },
];

const createExecuteQuery = () => vi.fn(() => fromValue({ data: { skills } }));

type ExecuteQuery = ReturnType<typeof createExecuteQuery>;

interface HarnessProps {
  initialSkills: string[];
  children: ReactNode;
}

const Harness = ({ initialSkills, children }: HarnessProps) => {
  const methods = useForm<FormValues>({
    defaultValues: { skills: initialSkills },
  });

  return <FormProvider {...methods}>{children}</FormProvider>;
};

const renderSkillsFilter = (
  initialSkills: string[],
  executeQuery: ExecuteQuery = createExecuteQuery(),
) =>
  renderWithProviders(
    <GraphqlProvider value={{ executeQuery }}>
      <Harness initialSkills={initialSkills}>
        <SkillsFilter />
      </Harness>
    </GraphqlProvider>,
  );

describe("SkillsFilter", () => {
  it("shows the null state and skips the query without selected skills", () => {
    const executeQuery = createExecuteQuery();
    renderSkillsFilter([], executeQuery);

    expect(
      screen.getByText(/you haven.t selected any skills yet/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /add or remove skills/i }),
    ).toBeInTheDocument();
    expect(executeQuery).not.toHaveBeenCalled();
  });

  it("shows chips for selected skills and removes one on click", async () => {
    renderSkillsFilter(["skill-1", "skill-2"]);

    const chip = await screen.findByRole("button", { name: /javascript/i });
    expect(
      screen.getByRole("button", { name: /software architecture/i }),
    ).toBeInTheDocument();

    await userEvent.click(chip);

    expect(
      screen.queryByRole("button", { name: /javascript/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /software architecture/i }),
    ).toBeInTheDocument();
  });
});
