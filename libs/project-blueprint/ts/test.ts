// Test file for blueprint library
// This file can be used to test the TypeScript compilation setup

export type TestType = {
	message: string;
	value: number;
};

export function testFunction(): TestType {
	return {
		message: 'Hello from blueprint!',
		value: 42,
	};
}
