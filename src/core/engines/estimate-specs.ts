import { numeric, select, type Spec } from "../types"
export const loanIds = [
    "loan-calculator",
    "emi-calculator",
    "mortgage-calculator",
  ],
  freqs = ["Yearly", "Quarterly", "Monthly", "Daily"],
  activities = [
    "Sedentary (little exercise)",
    "Light (1–3 days/week)",
    "Moderate (3–5 days/week)",
    "Active (6–7 days/week)",
    "Very active (physical job + training)",
  ]
export const estimates: Spec[] = [
  ...loanIds.map((id): Spec => ({
    id,
    input: "none",
    accept: "",
    fields: [
      numeric("principal", "Loan amount", 0.01, 1000000000, 0.01, 250000),
      numeric("rate", "Annual interest rate", 0, 100, 0.01, 6.5),
      numeric("term", "Term", 1, 1200, 1, 30),
      select("unit", "Term unit", ["Years", "Months"]),
      numeric("extra", "Extra monthly payment", 0, 10000000, 0.01, 0),
    ],
  })),
  {
    id: "compound-interest",
    input: "none",
    accept: "",
    fields: [
      numeric("principal", "Starting amount", 0, 1000000000, 0.01, 10000),
      numeric("rate", "Annual interest rate", -50, 100, 0.01, 7),
      numeric("years", "Years", 1, 100, 1, 20),
      numeric("contribution", "Monthly contribution", 0, 1000000, 0.01, 200),
      select("frequency", "Compounding", freqs, "Monthly"),
    ],
  },
  {
    id: "bmi-calculator",
    input: "none",
    accept: "",
    fields: [
      select("units", "Units", ["kg / cm", "lb / in"]),
      numeric("weight", "Weight", 1, 1500, 0.01, 70),
      numeric("height", "Height", 1, 300, 0.01, 175),
    ],
  },
  {
    id: "calorie-calculator",
    input: "none",
    accept: "",
    fields: [
      select("sex", "Sex", ["Female", "Male"]),
      numeric("age", "Age", 20, 100, 1, 30),
      numeric("weight", "Weight", 1, 650, 0.1, 65),
      numeric("height", "Height", 50, 260, 0.1, 168),
      select("activity", "Activity", activities, activities[1]),
    ],
  },
]
