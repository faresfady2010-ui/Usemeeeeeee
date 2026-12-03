# MathPath

A free static mathematics learning app built with HTML, CSS, and vanilla JavaScript. It works on GitHub Pages with no account, backend, paid API, API key, build step, or subscription.

## Run and publish

Open `index.html` in a browser or run a static file server from this directory. To publish from this repository, enable GitHub Pages and visit `/mathpath/`. The project is split into `index.html`, `styles.css`, `app.js`, and `solver.js`.

## Supported step-by-step topics

- **Algebra:** linear equations; polynomial equations through degree 2; parentheses, implicit multiplication, and constant division.
- **Quadratics:** standard-form coefficients, discriminant, and real roots with the quadratic formula.
- **Functions:** evaluate a polynomial of degree at most 2 using `f(x) = x^2 + 2x; x = 3`.
- **Calculus:** differentiate constant, linear, and quadratic polynomials using the constant and power rules: `d/dx (3x^2 + 2x - 1)`.
- **Trigonometry:** exact sine, cosine, and tangent values at supported special angles, in degrees (for example `sin(30)`).
- **Sequences:** identify arithmetic or geometric sequences and calculate a requested term, e.g. `2, 5, 8, 11; n=10`.
- **Probability:** favorable/total outcomes, e.g. `3/8`, simplified and converted to decimal and percent.
- **Statistics:** mean, median, mode, and range for a finite list of numeric values.

The app also includes a pointer-inspectable polynomial graph, topic/subtopic navigation, example problems, and generated linear-equation practice with answer checking.

## Scope and accuracy

Every supported result is accompanied by rule explanations. Unsupported input is explicitly rejected instead of receiving an invented solution. Algebra/function/graph expressions are limited to polynomials of degree at most 2. Calculus covers polynomial derivatives only; trigonometry covers the exact special-angle table only; sequence recognition only reports arithmetic or geometric patterns when verified. Probability assumes equally likely outcomes. Statistics currently reports descriptive measures without inferential claims. No external math service is used.
