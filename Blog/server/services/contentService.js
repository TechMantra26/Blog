import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import {
	config,
	isValidSection,
	sectionToDir,
	slugToFilename,
	titleToSlug,
} from '../config.js';

function resolveFilePath(section, slug) {
	if (!isValidSection(section)) {
		throw new Error(`Unknown section "${section}". Use: guides, reference, blog, home.`);
	}

	if (section === 'home') {
		return path.join(config.contentDir, 'index.md');
	}

	const filename = slugToFilename(slug);
	const filePath = path.join(sectionToDir(section), filename);

	if (!filePath.startsWith(config.contentDir)) {
		throw new Error('Invalid file path.');
	}

	return filePath;
}

function toPublicUrl(section, slug) {
	if (section === 'home') return '/';
	return `/${section === 'blog' ? 'blog' : section}/${slug}/`;
}

function toListItem(section, slug, filePath, data) {
	return {
		section,
		slug,
		title: data.title ?? slug,
		description: data.description ?? '',
		template: data.template ?? 'doc',
		path: path.relative(config.contentDir, filePath).replace(/\\/g, '/'),
		url: toPublicUrl(section, slug),
		updatedAt: null,
	};
}

async function readMarkdownFile(filePath) {
	const raw = await fs.readFile(filePath, 'utf-8');
	const { data, content } = matter(raw);
	const stat = await fs.stat(filePath);

	return {
		data,
		body: content.trim(),
		updatedAt: stat.mtime.toISOString(),
	};
}

async function listSectionFiles(section) {
	if (section === 'home') {
		const filePath = resolveFilePath('home', 'index');
		try {
			const { data } = await readMarkdownFile(filePath);
			return [toListItem('home', 'index', filePath, data)];
		} catch {
			return [];
		}
	}

	const dir = sectionToDir(section);
	let entries;

	try {
		entries = await fs.readdir(dir);
	} catch {
		return [];
	}

	const items = [];

	for (const entry of entries) {
		if (!entry.endsWith('.md') && !entry.endsWith('.mdx')) continue;

		const slug = path.basename(entry, path.extname(entry));
		const filePath = path.join(dir, entry);
		const { data } = await readMarkdownFile(filePath);
		items.push(toListItem(section, slug, filePath, data));
	}

	return items.sort((a, b) => a.title.localeCompare(b.title));
}

export async function listAllContent() {
	const sections = ['home', 'guides', 'reference', 'blog'];
	const results = await Promise.all(sections.map((section) => listSectionFiles(section)));
	return results.flat();
}

export async function listContentBySection(section) {
	return listSectionFiles(section);
}

export async function getContent(section, slug) {
	const filePath = resolveFilePath(section, slug);
	const { data, body, updatedAt } = await readMarkdownFile(filePath);

	return {
		...toListItem(section, slug, filePath, data),
		body,
		frontmatter: data,
		updatedAt,
	};
}

export async function createContent(section, payload) {
	const slug = payload.slug?.trim() || titleToSlug(payload.title);
	if (!slug) throw new Error('Title or slug is required.');

	const filePath = resolveFilePath(section, slug);

	try {
		await fs.access(filePath);
		throw new Error(`Content "${slug}" already exists in ${section}.`);
	} catch (error) {
		if (error.code !== 'ENOENT') throw error;
	}

	const frontmatter = {
		title: payload.title,
		description: payload.description ?? '',
	};

	if (payload.template) frontmatter.template = payload.template;

	const fileContents = matter.stringify(payload.body ?? '', frontmatter);
	await fs.mkdir(path.dirname(filePath), { recursive: true });
	await fs.writeFile(filePath, fileContents, 'utf-8');

	return getContent(section, slug);
}

export async function updateContent(section, slug, payload) {
	const filePath = resolveFilePath(section, slug);
	const existing = await readMarkdownFile(filePath);

	const frontmatter = {
		...existing.data,
		title: payload.title ?? existing.data.title,
		description: payload.description ?? existing.data.description ?? '',
	};

	if (payload.template) frontmatter.template = payload.template;

	const body = payload.body ?? existing.body;
	const fileContents = matter.stringify(body, frontmatter);
	await fs.writeFile(filePath, fileContents, 'utf-8');

	return getContent(section, slug);
}

export async function deleteContent(section, slug) {
	if (section === 'home') {
		throw new Error('The homepage cannot be deleted.');
	}

	const filePath = resolveFilePath(section, slug);
	await fs.unlink(filePath);
	return { section, slug, deleted: true };
}

export async function contentExists(section, slug) {
	try {
		await fs.access(resolveFilePath(section, slug));
		return true;
	} catch {
		return false;
	}
}
