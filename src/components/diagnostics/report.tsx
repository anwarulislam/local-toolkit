import { Card } from "../ui/card"
export function ReportCard({
  name,
  rows,
}: {
  name: string
  rows: Record<string, string>
}) {
  return (
    <Card className="gap-2 p-4">
      <h2 className="text-base font-semibold">{name}</h2>
      <dl className="grid gap-0.5">
        {Object.entries(rows).map(([key, value]) => (
          <div
            className="grid grid-cols-[minmax(6rem,0.85fr)_1.3fr] gap-3 border-b py-1.5 last:border-0"
            key={key}
          >
            <dt className="text-muted-foreground">{key}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
