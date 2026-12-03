'use strict';
// Tiny ANSI helpers; colours switch off when stdout is not a TTY or NO_COLOR is set.
const on = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (on ? `\x1b[${code}m${s}\x1b[0m` : String(s));
module.exports = {
  bold: c('1'), dim: c('2'), red: c('31'), green: c('32'), yellow: c('33'), blue: c('34'), magenta: c('35'), cyan: c('36'),
  strip: (s) => String(s).replace(/<[^>]+>/g, '').replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1'),
};
