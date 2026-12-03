# MathPath

A static, client-side mathematics learning app designed for GitHub Pages. No account, paid API, API key, build step, or subscription is required.

## Run locally

Open `index.html` in a browser, or serve this directory with any static file server. To publish, enable GitHub Pages for the repository and link to `/mathpath/` (or move the contents to the repository root if MathPath should become the root site).

## Current capabilities

- Step-by-step solving for linear equations and quadratic equations with real roots, including coefficient identification, equation balancing, the discriminant, and the quadratic formula.
- Polynomial parsing for expressions that simplify to degree 0–2, including parentheses, implicit multiplication (`2x`), and division by nonzero constants.
- Interactive graph of polynomial functions up to degree 2, with a pointer readout.
- Generated linear-equation practice with answer checking.
- Topic navigation for algebra, quadratics, functions, calculus, trigonometry, sequences, probability, and statistics.

## Honest limits

The solver intentionally rejects unsupported syntax and equations it cannot reliably solve. It does not currently solve calculus, trigonometry, sequence, probability, or statistics questions; those topics are shown as learning-path sections rather than falsely claiming support. Quadratics with negative discriminant are reported as having no real roots. The current parser supports powers only from 0 to 2 and does not support division by expressions involving `x`.

## Files

- `index.html` — accessible, responsive interface.
- `styles.css` — visual design and responsive layouts.
- `solver.js` — tokenizer, bounded polynomial parser, and equation-solving steps.
- `app.js` — UI behavior, practice questions, topic navigation, and canvas graph.

All computation runs in the browser. The graph uses a native canvas; Google Fonts are an optional visual enhancement, with system-font fallbacks.
