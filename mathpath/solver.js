/* A deliberately small polynomial parser. It accepts equations whose two sides
   reduce to degree <= 2; anything else is rejected rather than guessed. */
(function (root) {
  'use strict';
  const EPS = 1e-10;
  const clean = (n) => Math.abs(n) < EPS ? 0 : n;
  function tokenize(source) {
    const s = source.replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/');
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      if (/\s/.test(s[i])) { i++; continue; }
      const number = s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
      if (number) { tokens.push({ type: 'number', value: Number(number[0]) }); i += number[0].length; continue; }
      if (/[a-z]/i.test(s[i])) { if (s[i].toLowerCase() !== 'x') throw new Error('Use x as the variable.'); tokens.push({ type: 'x' }); i++; continue; }
      if ('+-*/^()'.includes(s[i])) { tokens.push({ type: s[i] }); i++; continue; }
      throw new Error(`I couldn't read “${s[i]}”. Use numbers, x, parentheses, and + − × ÷ ^.`);
    }
    const out = [];
    for (let j = 0; j < tokens.length; j++) {
      const a = tokens[j], b = tokens[j + 1]; out.push(a);
      const ends = a.type === 'number' || a.type === 'x' || a.type === ')';
      const starts = b && (b.type === 'number' || b.type === 'x' || b.type === '(');
      if (ends && starts) out.push({ type: '*' });
    }
    return out;
  }
  const constant = (n) => [clean(n), 0, 0];
  const add = (a,b) => a.map((n,i)=>clean(n+b[i]));
  const scale = (a,k) => a.map(n=>clean(n*k));
  function multiply(a,b) {
    const r=[0,0,0,0,0];
    a.forEach((v,i)=>b.forEach((w,j)=>{if(v && w) r[i+j]+=v*w;}));
    if (Math.abs(r[3])+Math.abs(r[4]) > EPS) throw new Error('This equation expands beyond a quadratic. I can solve equations up to degree 2 for now.');
    return [clean(r[0]),clean(r[1]),clean(r[2])];
  }
  function parsePolynomial(source) {
    const t=tokenize(source); let p=0;
    const peek=()=>t[p]&&t[p].type;
    function expression(){let v=product();while(peek()==='+'||peek()==='-'){const op=t[p++].type,r=product();v=add(v,scale(r,op==='+'?1:-1));}return v;}
    function product(){let v=unary();while(peek()==='*'||peek()==='/'){const op=t[p++].type,r=unary();if(op==='*')v=multiply(v,r);else{if(Math.abs(r[1])+Math.abs(r[2])>EPS)throw new Error('Division by an expression containing x is not supported yet.');if(Math.abs(r[0])<EPS)throw new Error('Division by zero is undefined.');v=scale(v,1/r[0]);}}return v;}
    function unary(){if(peek()==='+'){p++;return unary();}if(peek()==='-'){p++;return scale(unary(),-1);}let v=primary();if(peek()==='^'){p++;const exponent=t[p++];if(!exponent||exponent.type!=='number'||!Number.isInteger(exponent.value)||exponent.value<0||exponent.value>2)throw new Error('Only whole-number powers from 0 to 2 are supported.');const base=v;v=constant(1);for(let n=0;n<exponent.value;n++)v=multiply(v,base);}return v;}
    function primary(){const token=t[p++];if(!token)throw new Error('The expression seems incomplete.');if(token.type==='number')return constant(token.value);if(token.type==='x')return[0,1,0];if(token.type==='('){const v=expression();if(peek()!==')')throw new Error('A closing parenthesis is missing.');p++;return v;}throw new Error('I expected a number, x, or a parenthesized expression.');}
    if(!t.length)throw new Error('Enter an equation to get started.');const result=expression();if(p<t.length)throw new Error('I could not interpret the whole expression. Check the operators and parentheses.');return result;
  }
  function fmt(n){n=clean(n);if(Number.isInteger(n))return String(n);return String(Number(n.toPrecision(8)));}
  function term(coef, variable, first){coef=clean(coef);if(!coef)return '';const sign=coef<0?' − ':' + ';const mag=Math.abs(coef);const body=(variable&&mag===1?'':fmt(mag))+(variable||'');return first?(coef<0?'-':'')+body:sign+body;}
  function formatPoly(p){let s='';s+=term(p[2],'x²',!s);s+=term(p[1],'x',!s);s+=term(p[0],'',!s);return s||'0';}
  function niceSqrt(n){const k=Math.round(Math.sqrt(n));return k*k===n?String(k):`√${fmt(n)}`;}
  function solveEquation(input){
    const parts=input.split('=');if(parts.length!==2)throw new Error('Enter one equation with exactly one equals sign, such as 2x + 5 = 13.');
    const left=parsePolynomial(parts[0]),right=parsePolynomial(parts[1]);const p=add(left,scale(right,-1));const c=p[0],b=p[1],a=p[2];const steps=[];
    steps.push({expression:`${formatPoly(left)} = ${formatPoly(right)}`,rule:'Start with the equation you entered.'});
    steps.push({expression:`${formatPoly(p)} = 0`,rule:'Move every term to the left by subtracting the right-hand side from both sides, then combine like terms.'});
    if(!a&&!b){if(!c)return{answer:'Every real number',steps:[...steps,{expression:'0 = 0',rule:'Both sides are identical, so the equation is true for every real value of x.'}]};return{answer:'No solution',steps:[...steps,{expression:`${fmt(c)} = 0`,rule:'This statement is false, so there is no value of x that solves the equation.'}]};}
    if(!a){const value=-c/b;steps.push({expression:`${fmt(b)}x = ${fmt(-c)}`,rule:'Add or subtract the constant term on both sides to isolate the x-term.'});steps.push({expression:`x = ${fmt(-c)} ÷ ${fmt(b)} = ${fmt(value)}`,rule:`Divide both sides by ${fmt(b)}. Check: substituting this value makes both sides equal.`});return{answer:`x = ${fmt(value)}`,steps};}
    const d=b*b-4*a*c;steps.push({expression:`a = ${fmt(a)},  b = ${fmt(b)},  c = ${fmt(c)}`,rule:'Identify the coefficients in standard form ax² + bx + c = 0.'});steps.push({expression:`D = b² − 4ac = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${fmt(d)}`,rule:'Calculate the discriminant. Its sign tells us how many real roots the quadratic has.'});
    if(d<0){steps.push({expression:`D = ${fmt(d)} < 0`,rule:'A negative discriminant means the equation has no real roots. Complex roots are not displayed in this version.'});return{answer:'No real solutions',steps};}
    const denom=2*a, root=Math.sqrt(Math.max(0,d));const roots=d===0?[-b/denom]:[(-b+root)/denom,(-b-root)/denom];const exact=d===0?`${fmt(-b)} / ${fmt(denom)}`:`(${fmt(-b)} ± ${niceSqrt(d)}) / ${fmt(denom)}`;
    steps.push({expression:`x = (−b ± √D) / 2a = (${fmt(-b)} ± ${niceSqrt(d)}) / ${fmt(denom)}`,rule:'Apply the quadratic formula. The ± gives two candidate roots when the discriminant is positive.'});
    steps.push({expression:d===0?`x = ${fmt(roots[0])}`:`x₁ = ${fmt(roots[0])},  x₂ = ${fmt(roots[1])}`,rule:d===0?'Simplify the repeated root.':'Evaluate both branches of ± and simplify. Values are rounded for display when needed.'});
    return{answer:d===0?`x = ${fmt(roots[0])}`:`x = ${roots.map(fmt).join(' or ')}`,exact,steps};
  }
  function evaluate(p,x){return p[0]+p[1]*x+p[2]*x*x;}
  root.MathPathMath={parsePolynomial,solveEquation,evaluate,formatPoly,formatNumber:fmt};
})(typeof window!=='undefined'?window:globalThis);
