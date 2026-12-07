// Ghép luật y hệt nút "Quy tắc" trong app giáo viên (ic3main.js → ic3:cloud:rules) để test đúng luật thầy cô dán lên Firebase
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { RULES } = require('../../cloud.js'); const { TEACHER_RULES } = require('../../teachers.js');
writeFileSync(new URL('./database.rules.json', import.meta.url), JSON.stringify({ rules: { ...RULES.rules, ...TEACHER_RULES } }, null, 2));
console.log('database.rules.json OK');
