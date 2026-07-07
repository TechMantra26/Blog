import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

/** Allowed content sections mapped to folders under src/content/docs */
export const SECTIONS = {
	guides: 'guides',
	reference: 'reference',
	blog: 'Blog',
	home: '.',
};

export const config = {
	port: Number(process.env.CMS_PORT) || 3001,
	contentDir: path.join(projectRoot, 'src', 'content', 'docs'),
	adminApiKey: process.env.ADMIN_API_KEY || 'dev-admin-key-change-me',
	publicDir: path.join(__dirname, 'public'),
};

export function isValidSection(section) {
	return Object.prototype.hasOwnProperty.call(SECTIONS, section);
}

export function sectionToDir(section) {
	return path.join(config.contentDir, SECTIONS[section]);
}

export function slugToFilename(slug) {
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
		throw new Error('Invalid slug. Use letters, numbers, and hyphens only.');
	}
	return `${slug}.md`;
}

export function titleToSlug(title) {
	return title
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}
