'use strict';
// Roda os testes com o executor nativo do Node: node tools/run-tests.cjs
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const dir = path.join(__dirname, '..', 'tests');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.test.cjs')).map((f) => path.join(dir, f));
const r = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);
