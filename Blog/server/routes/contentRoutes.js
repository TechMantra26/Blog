import { Router } from 'express';
import { isValidSection } from '../config.js';
import { requireAdminAuth } from '../middleware/auth.js';
import * as contentService from '../services/contentService.js';

const router = Router();

function validateSection(req, res, next) {
	const { section } = req.params;

	if (!isValidSection(section)) {
		return res.status(400).json({
			error: 'Invalid section',
			message: 'Use one of: home, guides, reference, blog.',
		});
	}

	return next();
}

function validatePayload(req, res, next) {
	const { title, body } = req.body ?? {};

	if (!title?.trim()) {
		return res.status(400).json({ error: 'Validation failed', message: 'title is required.' });
	}

	if (body === undefined || body === null) {
		return res.status(400).json({ error: 'Validation failed', message: 'body is required.' });
	}

	return next();
}

function handleError(res, error) {
	if (error.code === 'ENOENT') {
		return res.status(404).json({ error: 'Not found', message: 'Content not found.' });
	}

	const status = error.message.includes('already exists') ? 409 : 400;
	return res.status(status).json({ error: 'Request failed', message: error.message });
}

/** GET /api/content — list all pages */
router.get('/', async (_req, res) => {
	try {
		const items = await contentService.listAllContent();
		res.json({ items, count: items.length });
	} catch (error) {
		handleError(res, error);
	}
});

/** GET /api/content/sections/:section — list pages in a section */
router.get('/sections/:section', validateSection, async (req, res) => {
	try {
		const items = await contentService.listContentBySection(req.params.section);
		res.json({ section: req.params.section, items, count: items.length });
	} catch (error) {
		handleError(res, error);
	}
});

/** GET /api/content/sections/:section/:slug — read one page */
router.get('/sections/:section/:slug', validateSection, async (req, res) => {
	try {
		const item = await contentService.getContent(req.params.section, req.params.slug);
		res.json(item);
	} catch (error) {
		handleError(res, error);
	}
});

/** POST /api/content/sections/:section — create a page */
router.post('/sections/:section', requireAdminAuth, validateSection, validatePayload, async (req, res) => {
	try {
		const item = await contentService.createContent(req.params.section, req.body);
		res.status(201).json(item);
	} catch (error) {
		handleError(res, error);
	}
});

/** PUT /api/content/sections/:section/:slug — update a page */
router.put(
	'/sections/:section/:slug',
	requireAdminAuth,
	validateSection,
	async (req, res) => {
		try {
			const item = await contentService.updateContent(req.params.section, req.params.slug, req.body);
			res.json(item);
		} catch (error) {
			handleError(res, error);
		}
	},
);

/** DELETE /api/content/sections/:section/:slug — delete a page */
router.delete('/sections/:section/:slug', requireAdminAuth, validateSection, async (req, res) => {
	try {
		const result = await contentService.deleteContent(req.params.section, req.params.slug);
		res.json(result);
	} catch (error) {
		handleError(res, error);
	}
});

export default router;
