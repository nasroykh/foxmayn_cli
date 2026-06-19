"use strict";

// Lightweight smoke tests for the argument handling and safety guards.
// These never reach the network: every case here exits before degit clones.

const assert = require("assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CLI = path.join(__dirname, "..", "cli.js");

function run(args, cwd) {
	try {
		const stdout = execFileSync("node", [CLI, ...args], {
			cwd: cwd || process.cwd(),
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		});
		return { code: 0, stdout };
	} catch (err) {
		return {
			code: err.status,
			stdout: err.stdout ? err.stdout.toString() : "",
			stderr: err.stderr ? err.stderr.toString() : "",
		};
	}
}

const tests = [];
function test(name, fn) {
	tests.push({ name, fn });
}

test("no arguments prints usage and exits 0", () => {
	const { code, stdout } = run([]);
	assert.strictEqual(code, 0);
	assert.ok(stdout.includes("Usage: foxmayn"));
});

test("unknown template exits 1", () => {
	const { code, stderr } = run(["nope"]);
	assert.strictEqual(code, 1);
	assert.ok(stderr.includes("Unknown template"));
});

test("absolute target directory is rejected", () => {
	const { code, stderr } = run(["app", "/tmp/foxmayn-abs"]);
	assert.strictEqual(code, 1);
	assert.ok(stderr.includes("Invalid directory"));
});

test("path escaping the cwd is rejected", () => {
	const { code, stderr } = run(["app", "../escape"]);
	assert.strictEqual(code, 1);
	assert.ok(stderr.includes("Invalid directory"));
});

test("non-empty directory without --force is rejected", () => {
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "foxmayn-test-"));
	try {
		// A non-empty subdirectory inside the cwd should trip the guard
		// before any network access happens.
		fs.mkdirSync(path.join(tmp, "sub"));
		fs.writeFileSync(path.join(tmp, "sub", "keep.txt"), "x");
		const { code, stderr } = run(["app", "sub"], tmp);
		assert.strictEqual(code, 1);
		assert.ok(stderr.includes("not empty"));
	} finally {
		fs.rmSync(tmp, { recursive: true, force: true });
	}
});

let failures = 0;
for (const { name, fn } of tests) {
	try {
		fn();
		console.log(`ok - ${name}`);
	} catch (err) {
		failures++;
		console.error(`not ok - ${name}`);
		console.error(`  ${err.message}`);
	}
}

if (failures > 0) {
	console.error(`\n${failures} test(s) failed.`);
	process.exit(1);
}
console.log(`\nAll ${tests.length} tests passed.`);
