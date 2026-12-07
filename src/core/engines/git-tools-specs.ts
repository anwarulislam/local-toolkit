import { select, toggle, type Field, type Spec } from "../types"
import { templates, gitCommands } from "./git-data"
export const field = (key: string, label: string, initial = ""): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const types = [
    "feat",
    "fix",
    "docs",
    "style",
    "refactor",
    "perf",
    "test",
    "build",
    "ci",
    "chore",
    "revert",
  ],
  branchTypes = [
    "feature",
    "fix",
    "bugfix",
    "hotfix",
    "chore",
    "docs",
    "refactor",
    "release",
    "experiment",
    "(none)",
  ],
  defaultTemplates = ["Node.js", "Next.js", "macOS", "VS Code"],
  gitCategories = ["All", ...new Set(gitCommands.map((x) => x[1]))]
export const gitToolSpecs: Spec[] = [
  ...["semver-parser", "semver-calculator"].map((id): Spec => ({
    id,
    input: "text",
    accept: "text/plain",
    example: "1.4.2",
    fields: [
      field("compare", "Compare with", "1.5.0-rc.1"),
      field("range", "Range", "^1.2.0"),
      field("pre", "Pre-release identifier", "beta"),
    ],
  })),
  {
    id: "git-branch-name",
    input: "text",
    accept: "text/plain",
    example: "Add password reset email",
    fields: [
      select("type", "Type", branchTypes),
      field("ticket", "Ticket (optional)", "APP-142"),
    ],
  },
  {
    id: "conventional-commit",
    input: "text",
    accept: "text/plain",
    example: "add dark mode toggle",
    fields: [
      select("type", "Type", types),
      field("scope", "Scope (optional)"),
      field("body", "Body (optional)"),
      toggle("breaking", "Breaking change"),
      field("change", "What breaks"),
      field("issues", "Issues (optional)"),
    ],
  },
  {
    id: "gitignore-generator",
    input: "text",
    accept: "text/plain,.gitignore",
    fields: Object.keys(templates).map((v, i) =>
      toggle("t" + i, v, defaultTemplates.includes(v)),
    ),
  },
  {
    id: "git-commands",
    input: "text",
    accept: "text/plain",
    fields: [select("section", "Category", gitCategories)],
  },
]
