import type { Engine } from "../types"
import { loanIds, activities, freqs } from "./estimate-specs"
export const runEstimate: Engine = (_, o, id) => {
  const principal = +o.principal,
    rate = +o.rate / 100,
    rows: (number | string)[][] = [],
    cards: Record<string, string> = {},
    notes: Record<string, string> = {},
    f = (v: number, d = 2) =>
      v.toLocaleString("en-US", {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
      })
  let columns: string[] = [],
    share = 0,
    status = ""
  if (loanIds.includes(id)) {
    const n = +o.term * (o.unit === "Years" ? 12 : 1)
    if (n > 1200) throw new Error("Choose a term no longer than 1,200 months.")
    const r = rate / 12,
      payment = r
        ? (principal * r) / -Math.expm1(-n * Math.log1p(r))
        : principal / n
    let balance = principal,
      interest = 0
    for (let i = 1; i <= n && balance > 0.00000001; i++) {
      const cost = balance * r,
        repay =
          i === n
            ? balance
            : Math.min(balance, payment + Number(o.extra) - cost)
      balance -= repay
      interest += cost
      rows.push([i, repay + cost, repay, cost, balance])
    }
    const label =
      id === "emi-calculator" ? "EMI (monthly installment)" : "Monthly payment"
    cards[label] = f(payment)
    cards["Total interest"] = f(interest)
    cards["Total paid"] = f(principal + interest)
    if (Number(o.extra) > 0) {
      const term = (m: number) => Math.floor(m / 12) + "y " + (m % 12) + "m"
      notes[label] = f(payment + Number(o.extra)) + " with the extra payment"
      cards["Paid off in"] = term(rows.length)
      notes["Paid off in"] = "instead of " + term(n)
      cards["Interest saved"] = f(payment * n - principal - interest)
    }
    share = principal / (principal + interest)
    columns = ["Month", "Payment", "Principal", "Interest", "Balance"]
    status = label + " " + cards[label]
  } else if (id === "compound-interest") {
    const n = [1, 4, 12, 365][freqs.indexOf(String(o.frequency))],
      monthly = Math.expm1((Math.log1p(rate / n) * n) / 12),
      c = +o.contribution
    let balance = principal,
      paid = principal
    for (let i = 1; i <= 12 * Number(o.years); i++) {
      balance = balance * (1 + monthly) + c
      paid += c
      if (i % 12 === 0) rows.push([i / 12, balance, paid, balance - paid])
    }
    cards["Final balance"] = f(balance)
    cards["Total contributed"] = f(paid)
    cards["Interest earned"] = f(balance - paid)
    notes["Final balance"] = paid
      ? (balance / paid).toFixed(2) + "× what you put in"
      : ""
    columns = ["Year", "Balance", "Contributed", "Interest"]
    share = balance ? paid / balance : 0
    status = "Final balance " + f(balance)
  } else if (id === "bmi-calculator") {
    const metric = o.units === "kg / cm",
      m = +o.height * (metric ? 0.01 : 0.0254),
      kg = +o.weight * (metric ? 1 : 0.45359237),
      b = kg / (m * m)
    cards.BMI = f(b, 1)
    notes.BMI =
      b < 18.5
        ? "Underweight"
        : b < 25
          ? "Healthy weight"
          : b < 30
            ? "Overweight"
            : "Obesity"
    const factor = metric ? 1 : 1 / 0.45359237,
      u = metric ? " kg" : " lb"
    cards["Healthy range for this height"] =
      f(18.5 * m * m * factor, 1) + u + " – " + f(24.9 * m * m * factor, 1) + u
    notes["Healthy range for this height"] = "BMI 18.5–24.9"
    status = "BMI " + f(b, 1)
  } else {
    const w = Number(o.weight),
      h = Number(o.height),
      b = 10 * w + 6.25 * h - 5 * Number(o.age) + (o.sex === "Male" ? 5 : -161),
      t =
        b *
        [1.2, 1.375, 1.55, 1.725, 1.9][activities.indexOf(String(o.activity))]
    if (b <= 0) throw new Error("Check the age, weight and height.")
    cards["Maintenance (TDEE)"] = f(t, 0)
    cards["Basal metabolic rate"] = f(b, 0)
    if (w / (h / 100) ** 2 >= 18.5) {
      if (t - 275 >= 1200)
        cards["Mild weight loss (≈0.25 kg/week)"] = f(t - 275, 0)
      if (t - 550 >= 1200) cards["Weight loss (≈0.5 kg/week)"] = f(t - 550, 0)
    }
    cards["Weight gain (≈0.25 kg/week)"] = f(t + 275, 0)
    for (const k of Object.keys(cards))
      notes[k] =
        k === "Basal metabolic rate" ? "kcal at complete rest" : "kcal per day"
    status = "Maintenance (TDEE) " + f(t, 0)
  }
  return {
    value: JSON.stringify({ cards, notes, share, columns, rows }),
    filename: id + ".json",
    mime: "application/json",
    metrics: { status },
  }
}
