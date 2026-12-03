'use strict';
const data = require('./data.json');
const makeCore = require('./core.js');
const core = makeCore(data);
module.exports = Object.assign({ data, version: data.meta.version }, core);
