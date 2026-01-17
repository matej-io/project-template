import { FastifyReply, FastifyRequest } from 'fastify';

export default function notFoundHandler(request: FastifyRequest, reply: FastifyReply) {
	reply.status(404).send({ message: 'Not Found' });
}
