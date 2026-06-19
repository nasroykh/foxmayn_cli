#!/usr/bin/env node

const fs = require("fs");
const os = require("os");
const path = require("path");
const degit = require("degit");

const AVAILABLE_TEMPLATES = {
	website: "nasroykh/website_template",
	app: "nasroykh/app_template",
};

const USAGE = `Usage: foxmayn <template> [dir] [--force]

Templates:
${Object.keys(AVAILABLE_TEMPLATES)
	.map((t) => `  ${t}`)
	.join("\n")}

Options:
  --force   Scaffold even if [dir] already contains files (overwrites)

Examples:
  foxmayn website my-site
  foxmayn app`;

const argv = process.argv.slice(2);
const force = argv.includes("--force");
const positional = argv.filter((arg) => !arg.startsWith("--"));
const templateName = positional[0];
const targetDir = positional[1] || ".";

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

// Validate the target directory: keep it inside the current working directory.
const resolvedTarget = path.resolve(targetDir);
const cwd = process.cwd();
const relativeToCwd = path.relative(cwd, resolvedTarget);

if (
	path.isAbsolute(targetDir) ||
	relativeToCwd === ".." ||
	relativeToCwd.startsWith(`..${path.sep}`)
) {
	console.error(
		`Invalid directory "${targetDir}". Choose a path inside the current directory.`,
	);
	process.exit(1);
}

// Guard against clobbering an existing, non-empty directory unless --force.
if (!force && fs.existsSync(resolvedTarget)) {
	const entries = fs.readdirSync(resolvedTarget);
	if (entries.length > 0) {
		console.error(
			`Directory "${targetDir}" is not empty. Re-run with --force to overwrite its contents.`,
		);
		process.exit(1);
	}
}

// Remove any tarball degit has cached for this repo before cloning.
//
// degit caches downloaded archives under ~/.degit. With `cache: false` it
// re-resolves the git ref every time, but it still reuses an existing tarball
// file on disk if one is present — it only checks that the file exists, not
// that it is a valid archive. A download interrupted partway (Ctrl-C, dropped
// connection) leaves a truncated `.tar.gz` behind, and every later run then
// reuses that corrupt file and fails at extraction with:
//   Error: zlib: unexpected end of file
// Purging the cached copy first guarantees a fresh download.
function clearTemplateCache(repoPath) {
	const [user, name] = repoPath.split("/");
	if (!user || !name) return;
	const base = os.homedir() || os.tmpdir();
	const cacheDir = path.join(base, ".degit", "github", user, name);
	try {
		fs.rmSync(cacheDir, { recursive: true, force: true });
	} catch (_err) {
		// Best effort — a stale cache that can't be removed will surface as a
		// normal clone error below, which is already handled.
		void _err;
	}
}

function clone() {
	return degit(repo, { cache: false, force, verbose: true }).clone(targetDir);
}

console.log(`Cloning "${templateName}" template into "${targetDir}"...`);

clearTemplateCache(repo);

clone()
	.catch((err) => {
		// One retry after purging the cache, in case the archive was corrupted
		// during this run's download.
		console.error(`Clone failed (${err.message}). Retrying with a fresh download...`);
		clearTemplateCache(repo);
		return clone();
	})
	.then(() => {
		console.log("Done! Next steps:");
		console.log(`  cd ${targetDir}`);
		console.log("  Install dependencies and start the dev server (see the");
		console.log("  template's README for the exact commands).");

		process.exit();
	})
	.catch((err) => {
		console.error("Error:", err.message);
		console.error(
			`Make sure the "${templateName}" template repository (${repo}) exists and is accessible.`,
		);
		process.exit(1);
	});
