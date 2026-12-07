import { select, numeric, toggle, type Spec } from "../types"
export const dialects: Record<string, string> = {
  "Standard SQL": "sql",
  PostgreSQL: "postgresql",
  MySQL: "mysql",
  MariaDB: "mariadb",
  SQLite: "sqlite",
  "SQL Server (T-SQL)": "transactsql",
  "Oracle PL/SQL": "plsql",
  BigQuery: "bigquery",
  Snowflake: "snowflake",
  Redshift: "redshift",
  "Spark SQL": "spark",
  DuckDB: "duckdb",
  "Trino / Presto": "trino",
}
export const sampleSql =
  "select team, count(*) as total from tools where active = true group by team order by total desc;"
export const formatSamples: Record<string, string> = {
  HTML: "<!doctype html><html><head><title>Local Toolkit</title></head><body><main><h1>Quick notes</h1><p>All files stay on <strong>your device</strong>.</p></main></body></html>",
  CSS: ".card{background:#fff;border:2px solid #111}.card:hover{transform:translate(-2px,-2px)}@media (max-width:600px){.card,.panel{padding:12px;margin:0 auto}}",
  YAML: "# Service configuration\nservice:\n  name: local-toolkit\n  replicas: 3\n  ports: [80, 443]\n",
  XML: '<?xml version="1.0"?><library><item id="1"><name>Audio editor</name></item><item id="2"><name>Image editor</name></item></library>',
  JSON: '{"service":{"name":"local-toolkit","replicas":3}}',
}
export const yamlModes = ["Format YAML", "YAML → JSON", "JSON → YAML"],
  xmlModes = ["Format", "Minify", "Validate"],
  markupIds = [
    "html-formatter",
    "html-minifier",
    "css-formatter",
    "css-minifier",
  ],
  sourceIds = [
    "sql-formatter",
    "sql-minifier",
    "yaml-formatter",
    "yaml-json",
    "xml-formatter",
    "xml-validator",
    ...markupIds,
  ]
export const sourceFormatSpecs: Spec[] = sourceIds.map((id) => {
  const sql = id.startsWith("sql"),
    yaml = id.startsWith("yaml"),
    xml = id.startsWith("xml"),
    lang = id.startsWith("css") ? "CSS" : "HTML",
    ext = id.split("-")[0]
  return {
    id,
    input: "text",
    accept: "." + ext + (yaml ? ",.yml" : ""),
    example: sql ? "" : formatSamples[yaml ? "YAML" : xml ? "XML" : lang],
    fields: sql
      ? [
          select(
            "mode",
            "Mode",
            ["Format", "Minify"],
            id === "sql-minifier" ? "Minify" : "Format",
          ),
          select("dialect", "Dialect", Object.keys(dialects)),
          select("keyword", "Keyword case", ["UPPER", "lower", "Preserve"]),
          numeric("width", "Indent width", 1, 8, 1, 2),
          toggle("tabs", "Indent with tabs"),
          toggle("dense", "Dense operators (a=b)"),
        ]
      : yaml
        ? [
            select(
              "mode",
              "Operation",
              yamlModes,
              id === "yaml-json" ? yamlModes[1] : yamlModes[0],
            ),
            select("indent", "Indent", ["2", "4"]),
            toggle("sort", "Sort keys"),
          ]
        : xml
          ? [
              select(
                "mode",
                "Operation",
                xmlModes,
                id === "xml-validator" ? "Validate" : "Format",
              ),
              select("indent", "Indent", ["2", "4", "Tab"]),
            ]
          : [
              select("language", "Language", ["HTML", "CSS"], lang),
              select(
                "mode",
                "Mode",
                ["Beautify", "Minify"],
                id.endsWith("-minifier") ? "Minify" : "Beautify",
              ),
              select("indent", "Indent", ["2", "4", "Tab"]),
            ],
  }
})
