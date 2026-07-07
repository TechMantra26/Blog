import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';

const requiredPaths = [
	'dist/index.html',
	'dist/404.html',
	'dist/guides/example/index.html',
	'dist/blog/example/index.html',
];

for (const path of requiredPaths) {
	await access(path, constants.F_OK);
}

console.log(`Verified ${requiredPaths.length} build artifacts.`);
