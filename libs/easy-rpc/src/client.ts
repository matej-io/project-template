import JsonSocket from 'json-ws/client';

interface Options {
	headers?: HeadersInit;
	isWebsocket?: boolean;
}

export interface ClientOptions {
	headers?: HeadersInit;
}

class RPCError extends Error {
	constructor(message: string, public status: number, public statusText: string) {
		super(message);
		this.name = 'RPCError';
	}
}

interface CreateServiceOptions {
	baseUrl: string;
	headers?: HeadersInit;
	updateHeaders?: (headers: HeadersInit) => Promise<HeadersInit>;
	fetchOptions?: RequestInit;
}

export default function createClient<T extends object>(options: CreateServiceOptions): T {
	const { baseUrl, headers, updateHeaders } = options;

	function createProxy(path: string[] = []) {
		return new Proxy(function () {} as T, {
			get(target, propKey) {
				return createProxy([...path, String(propKey)]);
			},
			async apply(target, thisArg, args) {
				// When called as a function, join the path for the endpoint
				const endpoint = path.join('/');
				const callObject = args.length > 0 ? args[0] : {};
				const callOptions: Options = args.length > 1 ? args[1] : {};
				const isWebsocket = callOptions.isWebsocket;
				if (isWebsocket) {
					return new JsonSocket({ url: `${baseUrl}/${endpoint}`, queryParams: callObject });
				} else {
					let fetchHeaders: HeadersInit = { 'Content-Type': 'application/json' };
					if (headers) {
						fetchHeaders = {
							...fetchHeaders,
							...headers,
						};
					}
					if (updateHeaders) {
						const hs = await updateHeaders(fetchHeaders);
						fetchHeaders = {
							...fetchHeaders,
							...hs,
						};
					}
					if (callOptions.headers) {
						fetchHeaders = {
							...fetchHeaders,
							...callOptions.headers,
						};
					}
					const response = await fetch(`${baseUrl}/${endpoint}`, {
						method: 'POST',
						headers: fetchHeaders,
						body: JSON.stringify(callObject),
					});
					if (!response.ok) {
						throw new RPCError(
							`[Easy RPC] API call failed: ${response.status} ${response.statusText}`,
							response.status,
							response.statusText
						);
					}
					return response.json();
				}
			},
		});
	}
	return createProxy();
}
