import { config } from '../config.js';

/** Require x-api-key header for write operations */
export function requireAdminAuth(req, res, next) {
	const apiKey = req.header('x-api-key');

	if (!apiKey || apiKey !== config.adminApiKey) {
		return res.status(401).json({
			error: 'Unauthorized',
			message: 'Provide a valid x-api-key header.',
		});
	}

	return next();
}
