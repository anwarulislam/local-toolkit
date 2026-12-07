// Public contact details listed on the maintainer's portfolio at anwar.bd.
export const contactEmail =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "anwaarulislaam@gmail.com"
export const maintainerUrl = "https://anwar.bd/"
export const supportUrl = process.env.NEXT_PUBLIC_SUPPORT_URL || "/contact/"
export const contactTopics = [
  {
    id: "bug",
    title: "Report a bug",
    description:
      "Which tool were you using? Include your browser, the steps you took and what you expected. Please leave private files out of your report.",
    subject: "Local Toolkit bug report",
  },
  {
    id: "request",
    title: "Request a tool",
    description:
      "Describe the job you want to do and the input and output you need. A small, made-up example is helpful.",
    subject: "Local Toolkit tool request",
  },
  {
    id: "hello",
    title: "Say hi",
    description:
      "Share an idea, tell me what worked for you, or send a question about the toolkit.",
    subject: "Hello from Local Toolkit",
  },
] as const
export const emailLink = (subject?: string) =>
  "mailto:" +
  contactEmail +
  (subject ? "?subject=" + encodeURIComponent(subject) : "")
