import { resolve, dirname } from "path";

import type { StorybookConfig } from "@storybook/react-vite";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

const webStories = "../apps/web/src/**/*.stories.@(js|jsx|ts|tsx|mdx)";
const designFormsStories =
  "../packages/forms/src/**/*.stories.@(js|jsx|ts|tsx|mdx)";
const designToastStories =
  "../packages/toast/src/**/*.stories.@(js|jsx|ts|tsx|mdx)";
const designUiStories = "../packages/ui/src/**/*.stories.@(js|jsx|ts|tsx|mdx)";
const stories = [
  webStories,
  designFormsStories,
  designToastStories,
  designUiStories,
  "!**/node_modules/**",
];

dotenv.config({ path: "./apps/web/.env", quiet: true });

const main: StorybookConfig = {
  stories,
  staticDirs: ["../apps/web/src/assets"],
  addons: [
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("@storybook/addon-designs"),
    getAbsolutePath("@storybook/addon-themes"),
    getAbsolutePath("storybook-react-intl"),
    getAbsolutePath("@storybook/addon-vitest"),
  ],
  core: {
    builder: getAbsolutePath("@storybook/builder-vite"),
  },
  framework: getAbsolutePath("@storybook/react-vite"),
  async viteFinal(config) {
    const { mergeConfig } = await import("vite");
    return mergeConfig(config, {
      plugins: [
        // Weird thing to get tailwind working with storybook
        (await import("@tailwindcss/vite")).default(),
      ],
      define: {
        // Hardcode vars for stable snapshots
        BUILD_DATE: JSON.stringify("1970-01-01"),
        VERSION: JSON.stringify("v1.0.0"),
      },
      resolve: {
        extensions: [".ts", ".tsx", ".json", ".js"],
        alias: {
          "~": resolve(import.meta.dirname, "..", "apps/web/src"),
        },
      },
    });
  },
  storySorts: [{ method: "alphabetical" }],
};

export default main;

/**
 * This function is used to resolve the absolute path of a package.
 * It is needed in projects that are set up within a monorepo.
 */
function getAbsolutePath(value: string): any {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
