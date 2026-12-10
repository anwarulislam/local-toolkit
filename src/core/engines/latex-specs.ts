import { select, type Spec } from "../types"
export const initialTex = String.raw`\documentclass[11pt]{article}
\usepackage{amsmath}
\title{A local document}
\author{Your name}
\begin{document}
\maketitle
\section{Introduction}
Edit this file and compile to see the result.
\section{Mathematics}
\[
  e^{i\pi}+1=0
\]
\end{document}`
export const latexSpecs: Spec[] = [
  {
    id: "latex-editor",
    input: "text-or-file",
    accept: ".tex,.zip",
    browser: true,
    example: initialTex,
    fields: [
      select("engine", "TeX engine", ["pdflatex", "xelatex"]),
      { key: "main", label: "Main file", type: "text", initial: "main.tex" },
    ],
  },
]
