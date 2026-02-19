#!/usr/bin/env node

const degit = require("degit");

const AVAILABLE_TEMPLATES = {
	website: "nasroykh/website_template",
	app: "nasroykh/app_template",
};

const USAGE = `Usage: foxmayn <template> [dir]

Templates:
${Object.keys(AVAILABLE_TEMPLATES)
	.map((t) => `  ${t}`)
	.join("\n")}

Examples:
  foxmayn website my-site
  foxmayn app`;

const args = process.argv.slice(2);
const templateName = args[0];
const targetDir = args[1] || ".";

if (!templateName) {
	console.log(USAGE);
	process.exit(0);
}

const repo = AVAILABLE_TEMPLATES[templateName];

if (!repo) {
	console.error(
		`Unknown template "${templateName}". Available: ${Object.keys(AVAILABLE_TEMPLATES).join(", ")}`,
	);
	process.exit(1);
}

console.log(`Cloning "${templateName}" template into "${targetDir}"...`);

degit(repo, { cache: false, force: true, verbose: true })
	.clone(targetDir)
	.then(() => {
		console.log("Done! Run:");
		console.log(`cd ${targetDir} && pnpm install && pnpm dev`);

		process.exit();
	})
	.catch((err) => {
		console.error("Error:", err.message);
		process.exit(1);
	});
