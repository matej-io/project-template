import fs from 'fs';

const config = JSON.parse(
	fs.readFileSync(process.env['CONFIG_PATH'] || '/tmp/net.project/project-api.config.json', { encoding: 'utf8' })
);

export default config;
