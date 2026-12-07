import { ActionArrow } from "@/components/action-arrow"
import type { Metadata } from "next"
import Link from "next/link"
import { Bug, Lightbulb, Mail, MessageCircle, UserRound } from "lucide-react"
import {
  contactEmail,
  contactTopics,
  emailLink,
  maintainerUrl,
} from "@/core/contact"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
export const metadata: Metadata = {
  title: "Contact",
  description:
    "Report a bug, request a tool or reach the maintainer of Local Toolkit.",
}
const icons = { bug: Bug, request: Lightbulb, hello: MessageCircle }
export default function Contact() {
  return (
    <main id="main" className="preference-page">
      <header className="preference-intro">
        <h1>Contact</h1>
        <p>
          Local Toolkit is built by Anwarul Islam. Get in touch by email or
          visit my website.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href={maintainerUrl}
            className={buttonVariants({ variant: "outline" })}
          >
            <UserRound />
            anwar.bd
          </a>
          <a
            className={buttonVariants({ variant: "outline" })}
            href={emailLink()}
          >
            <Mail />
            {contactEmail}
          </a>
        </div>
      </header>
      <div className="grid gap-4 py-7 md:grid-cols-3">
        {contactTopics.map(({ id, title, description, subject }) => {
          const Icon = icons[id]
          return (
            <Card key={id}>
              <CardHeader>
                <Icon aria-hidden="true" />
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto">
                <a
                  className={buttonVariants({ variant: "outline" })}
                  href={emailLink(subject)}
                  aria-label={title + " by email"}
                >
                  Email me
                  <ActionArrow />
                </a>
              </CardFooter>
            </Card>
          )
        })}
      </div>
      <p>
        These links open your email app. You can review your message before
        sending it.{" "}
        <Link className="underline" href="/privacy/">
          Read about file privacy
        </Link>
        .
      </p>
    </main>
  )
}
