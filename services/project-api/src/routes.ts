import { version } from '../package.json';
import { FastifyInstance } from 'fastify';

export default async function routes(app: FastifyInstance) {
	app.get('/', async () => {
		return { message: 'EHLO Project API', version };
	});

	app.get('/health', async () => {
		return { status: 'ok' };
	});
}
