import { select, toggle, numeric, type Spec, type Field } from "../types"
export const sqlDialects = [
    "PostgreSQL",
    "MySQL / MariaDB",
    "SQLite",
    "SQL Server",
  ],
  quotes = ["Auto", "'Always'", "Never"]
const text = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const sqlExamples = {
  CSV: "id,name,email,signed_up,active\n1,Ada Lovelace,ada@example.com,2024-03-01,true\n2,Alan Turing,alan@example.com,2024-04-12,false\n3,Grace O'Hopper,grace@example.com,2024-05-20,true",
  JSON: '[\n  { "id": 1, "name": "Ada Lovelace", "score": 9.5 },\n  { "id": 2, "name": "Alan Turing", "score": 8 }\n]',
}
export const sqlBuildSpecs: Spec[] = [
  "csv-to-sql",
  "json-to-sql",
  "sql-insert-generator",
  "sql-in-clause",
].map((id) => {
  const clause = id === "sql-in-clause",
    mode = id === "json-to-sql" ? "JSON" : "CSV"
  return {
    id,
    input: "text",
    accept: "text/*,.csv,.json,.txt",
    example: clause ? "1042\n1043\n1050\n1043\n1099" : sqlExamples[mode],
    fields: [
      select("dialect", "Dialect", sqlDialects),
      ...(clause
        ? [
            text("column", "Column", "id"),
            select("quote", "Quoting", quotes),
            toggle("unique", "Remove duplicates", true),
          ]
        : [
            select("mode", "Input format", ["CSV", "JSON"], mode),
            text("table", "Table", "users"),
            numeric("batch", "Rows per INSERT", 1, 10000, 1, 100),
            toggle("ddl", "CREATE TABLE", true),
            toggle("empty", "Empty → NULL", true),
          ]),
    ],
  }
})
