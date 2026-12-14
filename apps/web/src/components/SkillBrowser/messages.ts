import { defineMessages } from "react-intl";

const skillBrowserMessages = defineMessages({
  skillFamilyPlaceholder: {
    defaultMessage: "Select a skill family",
    id: "pCZ1wt",
    description: "Placeholder message when there is no skill family selected",
  },
  skillFamily: {
    defaultMessage: "Filter by skill family",
    id: "K91fwT",
    description: "Label for the skill family filter field",
  },
  skill: {
    defaultMessage: "Skill",
    id: "+K/smr",
    description: "Label for the skill select field",
  },
  skillSelection: {
    defaultMessage: "Skill selection",
    id: "J3o+Aq",
    description: "Label for the multi-select skill field in the skill browser",
  },
  nullSkill: {
    id: "HrRgTT",
    defaultMessage: "Please select a skill to continue.",
    description: "Help text to tell users to select a skill before submitting",
  },
});

export default skillBrowserMessages;
