/* tools/js-lex.js: rewrites the string literals and the comments of a JavaScript source, and
   nothing else, so a tool can change what the code says (a key in a string) without touching code or
   layout, and without a parser (the repo has no dependencies).
     mapSource(text, { string(body, at), comment(text, at) }) → the new text
   `string` gets the text between the quotes of a '…' or "…" literal and the text parts of a `…`
   template (the ${…} code inside is read as code, its own strings included); `comment` gets a whole
   // line (without its newline) or a block comment. Each returns the text to put there (or undefined to
   keep it); `at` is the offset in the source, to name a line. A regex literal is skipped whole.
   Only as exact as the repo's own sources need: a "/" is a regex after an operator, a bracket or a
   keyword like return, a division after a name, a number or a closing bracket. */
'use strict';

const BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do']);
const NAME = /[\w$]/;

function mapSource(text, { string, comment } = {}) {
  const n = text.length;
  const out = [];
  let i = 0;
  let regexOk = true;                     // whether a "/" here starts a regex

  const put = (kind, from, to) => {      // text.slice(from, to), through the callback if any
    const raw = text.slice(from, to), fn = kind === 'comment' ? comment : string;
    const r = fn ? fn(raw, from) : undefined;
    out.push(r === undefined ? raw : r);
  };

  function template() {                   // i is after the opening backtick; leaves i after the closing one
    let from = i;
    while (i < n) {
      const c = text[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { put('string', from, i); out.push('`'); i++; return; }
      if (c === '$' && text[i + 1] === '{') {
        put('string', from, i);
        out.push('${');
        i += 2;
        code(true);                       // leaves i on the closing brace
        out.push('}');
        i++;
        from = i;
        continue;
      }
      i++;
    }
    throw new Error('js-lex: a template literal is never closed');
  }

  function code(inTemplate) {
    let depth = 0;
    while (i < n) {
      const c = text[i], d = text[i + 1];
      if (c === '/' && d === '/') {
        let j = text.indexOf('\n', i); if (j < 0) j = n;
        put('comment', i, j); i = j; continue;
      }
      if (c === '/' && d === '*') {
        const j = text.indexOf('*/', i + 2);
        if (j < 0) throw new Error('js-lex: a block comment is never closed');
        put('comment', i, j + 2); i = j + 2; continue;
      }
      if (c === "'" || c === '"') {
        let j = i + 1;
        while (j < n && text[j] !== c) { if (text[j] === '\\') j++; if (text[j] === '\n') throw new Error(`js-lex: a string is left open at offset ${i}`); j++; }
        if (j >= n) throw new Error(`js-lex: a string is left open at offset ${i}`);
        out.push(c); put('string', i + 1, j); out.push(c);
        i = j + 1; regexOk = false; continue;
      }
      if (c === '`') { out.push('`'); i++; template(); regexOk = false; continue; }
      if (c === '/' && regexOk) {          // a regex literal: copied whole
        let j = i + 1, cls = false;
        while (j < n && (cls || text[j] !== '/')) {
          if (text[j] === '\\') j++;
          else if (text[j] === '[') cls = true;
          else if (text[j] === ']') cls = false;
          else if (text[j] === '\n') throw new Error(`js-lex: a regex is left open at offset ${i}`);
          j++;
        }
        j++;
        while (j < n && NAME.test(text[j])) j++;   // the flags
        out.push(text.slice(i, j)); i = j; regexOk = false; continue;
      }
      if (inTemplate) {
        if (c === '{') depth++;
        else if (c === '}') { if (depth === 0) return; depth--; }
      }
      if (NAME.test(c)) {
        let j = i + 1;
        while (j < n && NAME.test(text[j])) j++;
        const word = text.slice(i, j);
        out.push(word); i = j; regexOk = BEFORE_REGEX.has(word); continue;
      }
      out.push(c); i++;
      if (c === ')' || c === ']') regexOk = false;
      else if (!/\s/.test(c)) regexOk = true;
    }
    if (inTemplate) throw new Error('js-lex: a ${…} is never closed');
  }

  code(false);
  return out.join('');
}

module.exports = { mapSource };
