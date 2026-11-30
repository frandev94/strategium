import refusedByMain from "./guard.main-refused.json";
import { describe, expect, test } from "bun:test";
import { bashBlock, checkSlices, editTargets, endedAgents, remoteBlock, remoteTargets, sliceWarnings, voxBlock } from "./index";

// The edit tool has five wire contracts; the guard must see the file in every one of them,
// or the Captain edits the repository it is not allowed to touch.
describe("files a tool call would write", () => {
	test("hashline headers", () => {
		const input = { input: "[src/a.ts#1A2B]\nPUT 1.=1:\n+x\n[src/b.ts#C3D4]\nPUT 1*:\n+y" };
		expect(editTargets("edit", input)).toEqual(["src/a.ts", "src/b.ts"]);
	});

	test("replace and patch take a path", () => {
		expect(editTargets("edit", { path: "src/a.ts", old_string: "a", new_string: "b" })).toEqual(["src/a.ts"]);
		expect(editTargets("edit", { path: "src/a.ts", edits: [{ op: "update" }] })).toEqual(["src/a.ts"]);
	});

	test("apply_patch sections, including the move destination", () => {
		const input = {
			input: [
				"*** Begin Patch",
				"*** Add File: src/new.ts",
				"+x",
				"*** Update File: src/old.ts",
				"*** Move to: src/moved.ts",
				"@@",
				"-a",
				"+b",
				"*** Delete File: src/gone.ts",
				"*** End Patch",
			].join("\n"),
		};
		expect(editTargets("edit", input)).toEqual(["src/new.ts", "src/old.ts", "src/gone.ts", "src/moved.ts"]);
	});

	test("the apply_patch custom tool is the edit tool under another name", () => {
		const input = { input: "*** Begin Patch\n*** Update File: src/a.ts\n@@\n-a\n+b\n*** End Patch" };
		expect(editTargets("apply_patch", input)).toEqual(["src/a.ts"]);
	});

	test("sloppy edit sections", () => {
		const input = { input: "*** Edit File: src/a.ts\n*** Find\na\n*** Replace\nb" };
		expect(editTargets("edit", input)).toEqual(["src/a.ts"]);
	});

	test("write takes a path and other tools write nothing", () => {
		expect(editTargets("write", { path: "src/a.ts", content: "x" })).toEqual(["src/a.ts"]);
		expect(editTargets("read", { path: "src/a.ts" })).toEqual([]);
		expect(editTargets("edit", {})).toEqual([]);
	});
});

describe("bash during a run", () => {
	const allowed = [
		"git log --oneline origin/main..HEAD",
		'git commit -m "make it build"',
		'bun "$(realpath skill://strategium)/todo.ts" --glyphs <<\'EOF\'\nMuster\n  captain: run bun test\nEOF',
		"git diff --stat 2>&1 | tail -3",
		"ls x > /dev/null",
		'git show HEAD > "$TEMP/agent-previews/x.diff"',
		"omp config set task.isolation.enabled true",
		"git worktree add ../r-worktrees/k-s1 -b b",
	];
	test.each(allowed)("allows %s", cmd => expect(bashBlock(cmd)).toBeUndefined());

	test.each(["bun test", "cd x && npm run build", "pnpm test", "npx tsc", "pytest -q"])("blocks the runner %s", cmd =>
		expect(bashBlock(cmd)).toContain("runs no builds or test suites"),
	);

	const writes = [
		"rm -f README.md",
		"echo x > src/a.ts",
		"cat a | tee b",
		"sed -i s/a/b/ f",
		"git checkout -- f",
		"git restore f",
		"git reset --hard",
		"git clean -fd",
		"git stash",
	];
	test.each(writes)("blocks the write %s", cmd => expect(bashBlock(cmd)).toContain("writes no files through bash"));
});

const RUNNER_MSG = "runs no builds or test suites";
const WRITE_MSG = "writes no files through bash";

describe("bash runners, every alternative", () => {
	const runners = [
		"bun test", "bun run build", "bunx tsc", "npx jest", "npm test", "npm t", "npm run x", "npm run-script x", "npm exec x", "npm build",
		"pnpm test", "yarn build", "tsc -p .", "jest", "vitest run", "pytest", "cargo test", "cargo build", "go test ./...", "go build",
		"gradle build", "mvn package", "dotnet test", "dotnet build", "playwright test",
		"a&&bun test", "(bun test)", "`bun test`", "x; bun test", "x | bun test",
		"bun.cmd test", "npm.cmd test", "pnpm.exe test", "npx.exe x", "bunx.exe x", "cargo.exe test", "go.exe test", "dotnet.exe build",
		"bun.exe test", "./node_modules/.bin/jest", "node_modules/.bin/tsc -p .", "/usr/bin/pytest", "C:\\tools\\bun.exe test", "node_modules\\.bin\\vitest.cmd run",
		"CI=1 bun test", "FOO=a BAR=b npx jest", "env NODE_ENV=test bun test", "time bun test", "exec pytest", "if bun test; then x; fi", "x\nbun test",
		"echo $(bun test)", "xargs jest", "timeout 60 bun test", "sudo npm test",
		"time -p bun test", "env -i bun test", "xargs -n1 jest",
		"while true; do bun test; done", "{ bun test; }", "! bun test", "nohup bun test", "if x; then bun test; fi",
		"if x; then :; else bun test; fi", "if x; then :; elif bun test; then :; fi", "until bun test; do :; done",
		"timeout -k 5 60 bun test", "xargs -I{} bun test",
		"nice bun test", "nice -n 5 bun test", "stdbuf -oL bun test", "setsid bun test", "doas npm test", "watch bun test",
	];
	test.each(runners)("blocks %s", cmd => expect(bashBlock(cmd)).toContain(RUNNER_MSG));

	test("a runner name inside a word or a quoted string is not a runner", () => {
		expect(bashBlock("echo tsconfig")).toBeUndefined();
		expect(bashBlock('git commit -m "run bun test"')).toBeUndefined();
		expect(bashBlock("echo 'a > b'")).toBeUndefined();
	});

	test("a runner name that is only an argument, a path component or a pattern is not a runner", () => {
		for (const cmd of [
			"cat jest.config.js", "grep -rn jest src", "rg tsc extensions", "git log -- src/tsc.ts", "cat src/tsc.ts", "git log -S tsc",
			"cat .github/workflows/playwright.yml", "head -5 ./jest", "ls node_modules/.bin/tsc", "echo bun test > /dev/null",
			"git show HEAD:src/tsc.ts", "git ls-files src/tsc", "ls tests/pytest", "cat ../x/mvn", "grep -n pytest README.md",
			"git log --grep jest", "find . -name 'jest*'", "cat docs/npm test.md", "ls vitest.config.ts", "git diff -- test/jest/a.ts", "bun.lock test",
			"command -v jest", "which tsc", "type pytest",
		]) expect([cmd, bashBlock(cmd)]).toEqual([cmd, undefined]);
	});
});

describe("bash writes, every pattern", () => {
	const writes = [
		"mv a b", "cp a b", "touch a", "truncate -s0 a", "ln -s a b", "rmdir d", "tee f",
		"x; rm a", "x & rm a", "(rm a)", "x\nrm a", "echo $(rm a)", "echo `rm a`", "x && mv a b", "x | tee f",
		"perl -i -pe s/a/b/ f", "perl -pi -e s/a/b/ f", "sed -ni p f", "sed --in-place s/a/b/ f",
		"git apply p.diff", "git am p.mbox", "git rm f", "git mv a b", "git checkout HEAD -- f",
		"cat <<EOF > src/a.ts\nx\nEOF", "echo x >& src/a.ts", "echo x >> src/a.ts", "echo x 2> src/a.ts",
		"git -C ../r reset --hard", "git -c core.x=1 clean -fd", "git -C d -c k=v stash", "git -C d restore f",
		"git --no-pager reset --hard", "git -p clean -fd",
		"git checkout .", "git checkout -- .",
		"git --git-dir=x reset --hard",
		'echo x > "src/a.ts"', "echo x >> 'src/a.ts'", "cp agent://x local://K-plan.md",
	];
	test.each(writes)("blocks %s", cmd => expect(bashBlock(cmd)).toContain(WRITE_MSG));

	const allowed = [
		"git add -A", "git switch main", "git merge --no-ff b", "git branch -D b", "git reset --soft origin/main", "git reset -q", "git reset",
		"git checkout main", "git checkout -b x", "git -C ../r log", "git -c k=v status", "git commit -m 'x'",
		'echo x > "${TEMP}/x"', "echo x > $TMP/x", "echo x > $TMPDIR/x", "echo x > /tmp/x", "echo x > %TEMP%/x", "echo x > out://x", "echo x > local://x", "cat agent://x > local://K-plan.md",
		"echo x >> /dev/null", "ls 2>&1", "ls 2>&1 >/dev/null", "ls 2>&-",
		"cat <<-EOF\n\tbun test > a\n\tEOF",
		"cat <<EOF\nrm -rf x > y\nEOF",
		"git checkout --detach",
		"cat <<EOF\nEOFX\nrm f\nEOF",
		"cat <<EOF\nx\nEOFX\nrm f\nEOF",
	];
	test.each(allowed)("allows %s", cmd => expect(bashBlock(cmd)).toBeUndefined());
});

describe("heredoc scan reads like the regex it replaced", () => {
	test.each([
		// the word shrinks to a terminator that exists: <<EOFX ends at the line EO, so the later bun test is a command
		'cat <<EOFX\nEOFX\necho "<<Z"\nEO\nbun test\nZ', "cat <<'EOF\nbun test\nEOF", "cat <<EOF\n\nEOF\nbun test\n", "cat <<'EOF\nx\nbun test\nEOF",
	])("refuses %j", cmd => expect(bashBlock(cmd)).toContain(RUNNER_MSG));
	test("allows a spaced opener word", () => expect(bashBlock("cat << EOF\nbun test\nEOF")).toBeUndefined());
});

describe("heredoc gaps (#191)", () => {
	test.each(['echo "<<Z"\nbun test\nZ', "echo '<<Z'\nbun test\nZ", "cat <<EOF\nEOF\nbun test\nEOF", 'echo "a\\"<<Z"\nbun test\nZ'])(
		"refuses runner in %j", cmd => expect(bashBlock(cmd)).toContain(RUNNER_MSG));
	test.each(['echo "<<Z"\nrm f\nZ', "echo '<<Z'\nrm f\nZ", "cat <<EOF\nEOF\nrm f\nEOF"])(
		"refuses write in %j", cmd => expect(bashBlock(cmd)).toContain(WRITE_MSG));
	test.each(['echo "<<Z"', "echo '<<Z'", "cat <<EOF\nEOF", 'echo "a\\"" <<Z\nbun test > a\nZ'])(
		"allows %j", cmd => expect(bashBlock(cmd)).toBeUndefined());
	// the quote tracker cannot read $'\'' or "$(echo "'")": the quote-blind reading of main is checked too
	test.each(["echo $'\\'' <<Z\n\"\nZ\nbun test\n\"x\"", 'echo "$(echo "\'")" <<Z\n"\nZ\nbun test\n"x"'])(
		"still refuses runner in %j", cmd => expect(bashBlock(cmd)).toContain(RUNNER_MSG));
	test("still refuses write in an ANSI-C quote case", () => expect(bashBlock("echo $'\\'' <<Z\n\"\nZ\nrm f\n\"x\"")).toContain(WRITE_MSG));
});

// #216: bash runs the line after these (they open no heredoc), so its lines are commands, not a body
const RUNS = ["echo 1\\<<Z", "echo $((1<<Z))", "echo $[1<<Z]", "((x=1<<Z))", "x=a; echo ${x//<<Z/}", "echo $(( (1+2)<<Z ))", "echo $((1<<$((2<<Z))))", "[[ a == <<Z ]]", "echo \\\\\\<<Z"];
describe("heredoc openers bash does not open (#216)", () => {
	test.each(RUNS)("refuses runner after %j", h => expect(bashBlock(`${h}\nbun test\nZ`)).toContain(RUNNER_MSG));
	test.each(RUNS)("refuses write after %j", h => expect(bashBlock(`${h}\nrm f\nZ`)).toContain(WRITE_MSG));
	test.each(["cat <<Z\nbun test\nZ", "cat <<-Z\n\tbun test\n\tZ", "cat <<'Z'\nbun test\nZ", "x=$(cat <<Z\nbun test\nZ\n)", "echo $((1+2)) <<Z\nbun test\nZ", "echo \\\\<<Z\nbun test\nZ", "cat <<<Z"])(
		"still allows %j", cmd => expect(bashBlock(cmd)).toBeUndefined());
});

// penance: the span model belongs to the scan reading only; line and blind stay as main read them
describe("heredoc openers after unclosed spans (#216 penance)", () => {
	test.each(["echo [[ x", "echo ${x:-(}", "echo ${x:-'}", "echo $[ (", "echo \\"])("refuses runner after %j", h =>
		expect(bashBlock(`${h}\ncat <<Z\n"\nZ\nbun test; echo "x"`)).toContain(RUNNER_MSG));
	test.each(["echo [[ x", "echo ${x:-(}", "echo ${x:-'}"])("refuses write after %j", h =>
		expect(bashBlock(`${h}\ncat <<Z\n"\nZ\nrm f; echo "x"`)).toContain(WRITE_MSG));
	test("a real heredoc on a later line after ${x:-(} still strips its body", () =>
		expect(bashBlock("echo ${x:-(}\ncat <<Z\nbun test\nZ")).toBeUndefined());
});
describe("span reading is an extra reading (#216 penance 1)", () => {
	test.each(["echo ${x/(/}; cat <<EOF\nit's\nEOF\nbun test\necho 'ok'", "x=$((cd a; ls) ); cat <<EOF\nit's\nEOF\nbun test\necho 'ok'",
		"echo $(( (1+(2)) <<Z ))\nbun test\nZ", "a=(1 2); echo $((a[1]<<Z))\nbun test\nZ", "echo $((1+\n2<<Z))\nbun test\nZ"])(
		"refuses runner in %j", cmd => expect(bashBlock(cmd)).toContain(RUNNER_MSG));
	test.each(["(cd .); cat <<Z\nbun test\nZ", 'echo "$(("; cat <<Z\nbun test\nZ'])("allows %j", cmd => expect(bashBlock(cmd)).toBeUndefined());
});
describe("checkSlices", () => {
	const s = (id: string, files: string[], parallel = true) => ({ id, parallel, files });
	test("a folder overlaps its files, a name prefix does not", () => {
		expect(checkSlices([s("A", ["src"]), s("B", ["src/a.ts"])])).toContain("both change src/a.ts (inside src).");
		expect(checkSlices([s("A", ["src/a.ts"]), s("B", ["src"])])).toContain("both change src/a.ts (inside src).");
		expect(checkSlices([s("A", ["src/a"]), s("B", ["src/ab"])])).toBeUndefined();
	});
	test("paths are normalised", () => {
		for (const f of ["./a", "a/", " a", "a\\"]) expect(checkSlices([s("A", ["a"]), s("B", [f])])).toContain("both change a.");
	});
	test("every shared file is named", () => {
		expect(checkSlices([s("A", ["x", "y", "w"]), s("B", ["z", "y", "w"])])).toContain("both change y, w.");
	});
	test("the error explains the risk and shows the list fixed", () => {
		const err = checkSlices([s("A", ["a"]), s("B", ["a", "b"])]);
		expect(err).toContain("overwrite each other's changes");
		expect(err).toContain('e.g. slices: [{"id":"A","parallel":true,"files":["a"]},{"id":"B","parallel":false,"files":["a","b"]}]');
		expect(err).toContain("If one of them has already finished, remove it from the list");
	});
	test("a squad whose agent stopped collides with nothing", () => {
		expect(checkSlices([s("A", ["a"]), s("B", ["a"])], [s("A", ["a"])])).toBeUndefined();
		expect(checkSlices([s("A", ["a"]), s("B", ["a"]), s("C", ["a"])], [s("A", ["a"])])).toContain("squads B and C");
	});
	test("sequential squads may share files", () => {
		expect(checkSlices([s("A", ["a"], false), s("B", ["a"])])).toBeUndefined();
		expect(checkSlices([s("A", ["a"], false), s("B", ["a"], false)])).toBeUndefined();
	});
	test("overlap is found between non-adjacent parallel squads", () => {
		expect(checkSlices([s("A", ["a"]), s("M", ["m"], false), s("B", ["a"])])).toContain("squads A and B");
	});
	test("overlap is found between non-adjacent parallel squads that are not neighbours in the parallel list either", () => {
		expect(checkSlices([s("A", ["a"]), s("B", ["b"]), s("C", ["a"])])).toContain("squads A and C");
	});
	test("the first error in the plan's order wins", () => {
		expect(checkSlices([])).toBe("declare at least one squad");
		expect(checkSlices([s(" ", [])])).toBe("every squad needs an id");
		expect(checkSlices([s("A", []), s("A", ["a"])])).toBe("squad A lists no files");
		expect(checkSlices([s("A", ["a"]), s("A", [])])).toBe("duplicate squad id A");
		expect(checkSlices([s("A", ["a"]), s("A", ["a"])])).toBe("duplicate squad id A");
	});
	test.skipIf(process.platform === "linux")("case folds off Linux", () => {
		expect(checkSlices([s("A", ["Alarm/Vox.ts"]), s("B", ["alarm/vox.ts"])])).toContain("both change alarm/vox.ts.");
	});
});

describe("sliceWarnings", () => {
	const s = (id: string, files: string[], parallel = true) => ({ id, parallel, files });
	test("no stopped slice, no warning", () => {
		expect(sliceWarnings([s("A", ["a"]), s("B", ["a"])], [])).toEqual([]);
	});
	test("a stopped squad still listed is to be removed, with the list fixed", () => {
		expect(sliceWarnings([s("A", ["a"]), s("B", ["a", "b"])], [s("A", ["a"])])).toEqual([
			'squad A is no longer active (its agent has stopped); sharing a with B is not a conflict. Remove it from the list, e.g. slices: [{"id":"B","parallel":true,"files":["a","b"]}].',
		]);
	});
	test("a new squad on the files of a stopped one is told to build on that work, and only that squad", () => {
		expect(sliceWarnings([s("B", ["a"]), s("C", ["c"])], [s("A", ["a"])])).toEqual([
			"squad B changes a, which squad A already changed and its agent has stopped. Tell B's agent what A changed there, so it builds on that work instead of undoing it.",
		]);
	});
	test("every live squad that shares files with a stopped one is named, each in its own warning", () => {
		expect(sliceWarnings([s("B", ["a"]), s("C", ["b"]), s("D", ["d"])], [s("A", ["a", "b"])])).toEqual([
			"squad B changes a, which squad A already changed and its agent has stopped. Tell B's agent what A changed there, so it builds on that work instead of undoing it.",
			"squad C changes b, which squad A already changed and its agent has stopped. Tell C's agent what A changed there, so it builds on that work instead of undoing it.",
		]);
	});
	test("a stopped squad still listed names every live squad it shares with", () => {
		expect(sliceWarnings([s("A", ["a", "b"]), s("B", ["a"]), s("C", ["b"])], [s("A", ["a", "b"])])).toEqual([
			'squad A is no longer active (its agent has stopped); sharing a with B and b with C is not a conflict. Remove it from the list, e.g. slices: [{"id":"B","parallel":true,"files":["a"]},{"id":"C","parallel":true,"files":["b"]}].',
		]);
	});
	test("with nothing live there is no example list", () => {
		expect(sliceWarnings([s("A", ["a"])], [s("A", ["a"])])).toEqual(["squad A is no longer active (its agent has stopped). Remove it from the list."]);
	});
	test("a stopped squad that shares nothing has no sharing note", () => {
		expect(sliceWarnings([s("A", ["a"]), s("B", ["b"])], [s("A", ["a"])])).toEqual([
			'squad A is no longer active (its agent has stopped). Remove it from the list, e.g. slices: [{"id":"B","parallel":true,"files":["b"]}].',
		]);
	});
});

describe("endedAgents", () => {
	test("reads task jobs that ended from completion messages and wait results, not running or other jobs", () => {
		const messages = [
			{ role: "custom", customType: "async-result", details: { jobs: [{ jobId: "j1", type: "task", status: "completed", label: "S1" }] } },
			{ role: "toolResult", details: { jobs: [{ id: "j2", type: "task", status: "failed", label: "S2-2" }, { id: "j3", type: "task", status: "running", label: "S3" }] } },
			{ role: "custom", details: { jobs: [{ jobId: "j4", type: "bash", status: "completed", label: "ls" }] } },
			{ role: "user", content: "hi" },
		];
		expect(endedAgents(messages)).toEqual(["S1", "S2-2"]);
	});
	test("a job without a text label and a missing message list end nothing", () => {
		const jobs = [{ jobId: "j1", type: "task", status: "completed" }, { jobId: "j2", type: "task", status: "completed", label: 5 }];
		expect(endedAgents([{ details: { jobs } }])).toEqual([]);
		expect(endedAgents(undefined)).toEqual([]);
	});
});

describe("runner binaries by path", () => {
	test.each(["./node_modules/.bin/jest", "node_modules/.bin/tsc -p .", "/usr/bin/pytest", "bun.exe test", "C:\\tools\\bun.exe test", "node_modules\\.bin\\vitest.cmd run", "./node_modules/.bin/npx.cmd tsc"])(
		"blocks %s",
		cmd => expect(bashBlock(cmd)).toContain(RUNNER_MSG),
	);
});

describe("checkSlices, a trailing slash", () => {
	test("a folder written with a trailing slash overlaps the files in it", () => {
		const s = (id: string, files: string[]) => ({ id, parallel: true, files });
		expect(checkSlices([s("A", ["src/"]), s("B", ["src/a.ts"])])).toContain("both change src/a.ts (inside src).");
	});
});

// #102: forms that hide a command from the list; each is refused like its bare command.
describe("bash forms that hide a command", () => {
	const runners = [
		"A+=x bun test", "A[0]=x bun test", "A[k]+=x bun test",
		"{fd}>/dev/null bun test", "<<< x bun test", "2>/dev/null bun test", "0<f bun test", "2>&1 bun test", "x; <<< y bun test",
		"timeout .5 bun test", "timeout 0.5s bun test", "timeout -k .5 1 bun test",
		"case x in x) bun test;; esac", "case $x in\n a|b) npm test ;;\n *) : ;;\nesac", "f() { bun test; }; f", "coproc bun test",
		"b\\un test", "\\bun test",
		"bun${IFS}test", "bun$IFS test", "npm$IFS$IFS run${IFS}x",
		"(tsc)", "x;(jest)", "(cd sub; tsc)", "x=$(cd d; jest)", "(./node_modules/.bin/tsc)", "(cd x; pytest)", "x\npytest)",
		"A=$((1+2)) bun test", "A=$IFS$(pwd) bun test", "timeout -s KILL .5 bun test", "case x in x ) bun test;; esac",
	];
	test.each(runners)("blocks the runner %s", cmd => expect(bashBlock(cmd)).toContain(RUNNER_MSG));

	const writes = [
		"A+=x rm f", "A[0]=x rm f", "A=1 B=2 rm f",
		"f() { rm f; }; f", "case x in x) rm f;; esac", "case x in\n a) :;;\n b) mv a b;;\nesac",
		"r\\m f", "\\rm f", "c\\p a b", "(cd x; rm)", "(echo; touch)", "case x in x ) rm f;; esac",
		"rm${IFS}f", "rm$IFS f", "cat <<< x\nrm f\nx",
	];
	test.each(writes)("blocks the write %s", cmd => expect(bashBlock(cmd)).toContain(WRITE_MSG));

	test.each([
		'echo "r\\m"', "grep -n 'bun test' f", "case x in x) echo hi;; esac", "case x in x) : ;; esac", "cat <<< x", 'echo "bun${IFS}test"', "echo '$IFS rm'",
		"echo $(date) tsc", "echo {rm,x}", "cat C:\\Users\\mark\\x", "echo $IFSrm", "cat <<< x > /dev/null",
		"timeout 5 sleep 1", "echo a[0]=x", "ls >out://x", "x=1",
	])("allows %s", cmd => expect(bashBlock(cmd)).toBeUndefined());

	// Linear by construction: tool_call handlers are synchronous, so a hostile command must not freeze omp.
	test.each([
		["assignments", "A[0]=x ".repeat(3000)], ["unclosed subscripts", "a[;".repeat(6000)], ["empty assignments", "a=;".repeat(6000)],
		["fd redirections", "{fd}> ".repeat(3000)], ["here-strings", "<<< ".repeat(5000)], ["digits", "1".repeat(20000)],
		["backslashes", "\\\\".repeat(10000)], ["backslash words", "\\a".repeat(10000)], ["ifs", "${IFS}".repeat(3000)], ["bare ifs", "$IFS".repeat(5000)],
		["case arms", ") ".repeat(10000)], ["arms", "x) ".repeat(6000)], ["in words", "in ".repeat(6000)], ["in arms", "in x) ".repeat(3000)],
		["braces", "{ ".repeat(10000)], ["timeouts", "timeout .5 ".repeat(1800)], ["dots", "timeout .".repeat(2200)],
		["lone words", "a".repeat(50000)], ["newlines", "\n".repeat(20000)], ["newlines then runner", "\n".repeat(20000) + " bun test"],
		["then lines", "then\n".repeat(4000)], ["timeout options", "timeout -k .;".repeat(1500)], ["wrapper options", "env -x;".repeat(2800)],
		["assign lines", "A=x\n".repeat(5000)], ["long digits", "1".repeat(50000)], ["git options", "git -c ".repeat(5000)],
		["assign equals", "a=b=".repeat(12500)], ["assign repeats", "A=x".repeat(16666)], ["git many options", "git -c a=b ".repeat(4500)],
		["heredoc openers", "<<x\n".repeat(12500)], ["closed-looking heredocs", "<<EOF\n".repeat(20000)],
		["arithmetic openers", "$((".repeat(5000) + "<<Z\nbun test\nZ"], ["escaped openers", "\\<<".repeat(5000)], ["arithmetic shifts", "$((1<<Z)) ".repeat(5000)],
		["quoted heredoc openers", '"<<Z" '.repeat(8333)], ["quoted openers per line", '"<<Z"\n'.repeat(8333)],
		["keys then long openers", (() => { let s = ""; for (let l = 1; l <= 200; l++) s += "a".repeat(l - 1) + "b\n"; while (s.length < 50000) s += "<<" + "a".repeat(200) + "\n"; return s; })()],
	])("scans hostile %s in under 100 ms", (_name, cmd) => {
		const t0 = performance.now();
		bashBlock(cmd);
		expect(performance.now() - t0).toBeLessThan(100);
	});
});

describe("git with many global options (#102)", () => {
	test.each([`git ${"-c a=b ".repeat(9)}checkout .`, `git ${"-c a=b ".repeat(8)}checkout .`, `git ${"-c a=b ".repeat(30)}reset --hard`])(
		"blocks %s", cmd => expect(bashBlock(cmd)).toContain(WRITE_MSG));
	test("a plain git with options stays allowed", () => expect(bashBlock("git -C x log")).toBeUndefined());
});

// Vox Silence (#184): the user is away, so the Captain's own bash may not do what only the user decides.
describe("Vox Silence guard (#184)", () => {
	const VOX = "Vox Silence";
	const refused = [
		"gh pr ready 5", "gh pr ready", "gh pr merge 5 --merge --delete-branch", "gh pr merge", "gh -R o/r pr merge 5", "gh pr merge 5 -R o/r", "gh pr -R o/r ready 5", "gh --repo=o/r pr ready", '"gh" "pr" "merge" 5',
		"glab mr merge 5", "glab mr update 5 --ready", "glab mr update --ready=true 5", "glab -R o/r mr merge 5", "/usr/bin/gh pr merge 1", "C:\\tools\\gh.exe pr ready 1", "GH_TOKEN=x gh pr merge 1", "env -u A gh pr merge 1", "sudo gh pr ready",
		"cd x && gh pr merge 1", "echo a; gh pr ready 1", "true | gh pr merge 1", "(gh pr merge 1)", "echo $(gh pr merge 1)", "echo `gh pr merge 1`", "if x; then gh pr merge 1; fi", "gh pr create\ngh pr ready 1",
		"gh pr merge 1 <<EOF\nbody\nEOF", "gh \\\npr merge 1", "gh \\\r\npr merge 1", "g\\h pr merge 1", "gh pr m\\erge 1", "> /dev/null gh pr merge 1", "2>&1 gh pr merge 1", "gh pr merge 1 2>&1", "gh pr merge 1>/dev/null", "gh pr merge 1 &>/dev/null",
		"bash -c 'gh pr merge 1'", 'sh -c "cd x; gh pr ready 1"', "bash -lc 'gh pr merge 1'", "bash -ec 'gh pr merge 1'", "eval gh pr merge 1", "eval 'gh pr ready 1'", "cmd /c gh pr merge 1", "cmd /C gh pr merge 1", 'CMD.EXE /c "gh pr merge 1"', "pwsh -c gh pr merge 1", "powershell -Command gh pr ready 1",
		"bash -c \"bash -c 'gh pr merge 1'\"", "bash -c \"bash -c \\\"bash -c 'gh pr merge 1'\\\"\\\"\"",
		"bash <<X\ngh pr merge 1\nX", "bash <<< 'gh pr merge 1'", "echo 'gh pr merge 1' | bash", "echo x | sh", "echo x | sudo bash -s", "bash -s <<< x",
		"gh issue close 4", "gh issue reopen 4", "glab issue close 4", "gh -R o/r issue close 4", "gh auth refresh -s project", "gh auth refresh",
		"git push --force", "git push -f origin x", "git push --force-with-lease origin x", "git push --force-if-includes", "git push -uf origin x", "git push --mirror", "git push origin +feat", "git -C x push -f", "git -c a=b push -f", "git --git-dir x push -f", "git --work-tree x push -f", "git --git-dir x --work-tree y push origin main",
		"git push origin main", "git push origin HEAD:main", "git push origin feat:refs/heads/master", "git push origin refs/heads/main", "git push -u origin master",
		"gh api repos/o/r/pulls/5/merge -X PUT", "glab api projects/1/merge_requests/5/merge -X PUT", "gh api graphql -f query='mutation{mergePullRequest(input:{})}'", "gh api graphql -f query='mutation{markPullRequestReadyForReview(input:{})}'", "gh api graphql -f query='mutation{closeIssue(input:{})}'", "gh api graphql -f query='mutation{reopenIssue(input:{})}'",
		"gh api graphql --input - <<EOF\n{\"query\":\"mutation{closeIssue(input:{})}\"}\nEOF", "echo $'\\'' <<Z\n\"\nZ\ngh pr merge 1\n\"x\"", "echo $'a\\'b' ; gh pr merge 1 ; echo 'x'",
	];
	test.each(refused)("refuses %s under Vox Silence and names it", cmd => expect(voxBlock(cmd, false)).toContain(VOX));
	test.each(refused)("lets %s through in a run without Vox Silence", cmd => expect(String(bashBlock(cmd))).not.toContain(VOX));

	const allowed = [
		"gh pr create --draft --title t", "gh pr view 5", "gh pr list", "gh issue view 4", "gh issue comment 4 -b 'gh pr merge'", "gh pr create --body 'run gh pr ready later'",
		"gh pr create --body-file - <<EOF\ngh pr merge 1\ngh pr ready\nEOF", "echo gh pr merge", "grep 'gh pr ready' f", "git push origin feat/184-vox-seals", "git push -u origin feat/main", "git push", "git log", "git push origin feat:feat",
		"gh auth status", "glab mr create --draft", "glab mr update 5 --title x", "gh api repos/o/r/issues/4/comments", "gh project item-edit --id I --project-id P --field-id F --number 5",
		"gh pr ready 5 --undo", "gh pr ready --undo 5", "bash script.sh", "echo x | bash script.sh", "bash -n script.sh", "cat f | grep x", "echo 'gh pr merge' | cat",
		"gh api graphql -f query='query{viewer{login}}'", "gh api -X POST repos/o/r/issues/4/issue-field-values --input - <<EOF\n{\"x\":\"closeIssue\"}\nEOF",
		"cat <<EOF\ngh api graphql closeIssue\nEOF\ngh api graphql -f query='query{x}'", "gh api x;gh api y", "cmd /c echo hi", "eval echo hi", "pwsh -c Get-Date",
		"gh project item-edit --id I --project-id P --field-id F --single-select-option-id O", "gh api graphql -f query='mutation{updateProjectV2ItemFieldValue(input:{})}'",
	];
	test.each(allowed)("allows %s under Vox Silence before the builders launch", cmd => expect(voxBlock(cmd, false)).toBeUndefined());

	const status = [
		"gh project item-edit --id I --project-id P --field-id F --single-select-option-id O", "gh project item-edit --single-select-option-id=O --id I",
		"gh api graphql -f query='mutation{updateProjectV2ItemFieldValue(input:{})}'", "gh api graphql --input - <<EOF\n{\"query\":\"mutation{updateProjectV2ItemFieldValue(input:{})}\"}\nEOF",
	];
	test.each(status)("refuses the Project status write %s once builders launched", cmd => expect(voxBlock(cmd, true)).toContain(VOX));
	test.each(status)("allows the Project status write %s before builders launch", cmd => expect(voxBlock(cmd, false)).toBeUndefined());

	test("a Project number write stays allowed once builders launched", () =>
		expect(voxBlock("gh project item-edit --id I --project-id P --field-id F --number 5", true)).toBeUndefined());

	test("a heredoc body of another command never counts as the api call's query", () =>
		expect(voxBlock("cat <<EOF\nupdateProjectV2ItemFieldValue closeIssue\nEOF\ngh api graphql -f query='query{x}'", true)).toBeUndefined());

	test.each([
		"bash -c \"bash -c 'echo hi'\"", "bash -c \"bash -c \\\"bash -c 'echo hi'\\\"\"",
	])("allows the harmless nesting %s", cmd => expect(voxBlock(cmd, false)).toBeUndefined());

	test("three levels of nested shells are still read down to the command", () =>
		expect(voxBlock("bash -c \"bash -c \\\"bash -c 'gh pr merge 1'\\\"\"", false)).toContain("merge a PR"));

	test.each([
		"gh api /graphql -f query='mutation{closeIssue(input:{})}'", "gh api https://api.github.com/graphql -f query='mutation{mergePullRequest(input:{})}'",
		"bash -c -- 'gh pr merge 1'", "echo a#b; gh pr merge 1", "cat <<EOF\ngh pr merge 1", "cat <<EOF\n$(gh pr merge 1)\nEOF", "cat <<EOF\n`gh pr merge 1`\nEOF",
		"cat <<EOF\nx $(echo $(gh pr merge 1))\nEOF", "$'g\\x68' pr merge 1", "$'g\\150' pr merge 1", "gh pr merge 1 # note", "echo ok\n# c\ngh pr merge 1",
	])("refuses %s under Vox Silence (penance 2)", cmd => expect(voxBlock(cmd, false)).toContain(VOX));

	test.each([
		"# gh pr merge 1", "echo x # gh pr merge 1", "echo hi # ; gh pr merge 1", "cat <<'EOF'\n$(gh pr merge 1)\nEOF", "cat <<EOF\n$(echo hi)\nEOF", "echo \\$'a\\'b' ; gh pr merge 1 ; echo 'x'",
		"gh api graphql -f query='query{x}' -F n=1", "bash -c -- 'echo hi'",
	])("allows %s under Vox Silence (penance 2)", cmd => expect(voxBlock(cmd, false)).toBeUndefined());

	test("the refusal says where to record the stand down", () =>
		expect(voxBlock("gh pr merge 1", false)).toContain("last line of the Extraction station's vox log"));

	test.each([
		["long push flag word", "git push -" + "f".repeat(40000) + "1"], ["long shell flag word", "bash -" + "c".repeat(40000) + "1 x"],
		["distinct heredoc terminators", Array.from({ length: 12000 }, (_, k) => `<<a${k}\n`).join("")], ["substitutions", "cat <<E\n" + "$(".repeat(20000) + "\nE"],
		["comments", "#a\n".repeat(30000)], ["hashes", "a #".repeat(20000)], ["ansi quotes", "$'\\x".repeat(10000)], ["graphql words", "gh api /graphql".repeat(5000)],
	])("scans hostile %s in under 100 ms (penance 2)", (_n, cmd) => {
		const t0 = performance.now();
		voxBlock(cmd, true);
		expect(performance.now() - t0).toBeLessThan(100);
	});

	test("four levels of nested shells are refused whatever is inside", () =>
		expect(voxBlock("bash -c \"bash -c \\\"bash -c \\\\\\\"bash -c 'echo hi'\\\\\\\"\\\"\\\"\"", false)).toContain("nest shells"));

	test.each([
		["gh heads", "gh ".repeat(15000)], ["gh options", "gh pr -R ".repeat(5000)], ["git options", "git -c a ".repeat(5000)], ["push refspecs", "git push " + "a:b ".repeat(10000)],
		["wrappers", "time ".repeat(8000)], ["nested shells", "bash -c ".repeat(6000)], ["quotes", "'a' ".repeat(12000)], ["open quote", "gh '" + "x ".repeat(20000)],
		["separators", "gh;".repeat(15000)], ["api", "gh api ".repeat(8000)], ["heredoc openers", "<<x\n".repeat(12500)],
		["api commands", "gh api x;".repeat(20000)], ["api lines", "gh api x\n".repeat(20000)], ["graphql lines", "gh api graphql x\n".repeat(10000)],
		["redirects", "> a ".repeat(15000)], ["continuations", "\\\n".repeat(20000)], ["pipes", "a | ".repeat(15000)], ["evals", "eval ".repeat(12000)], ["escapes", "\\a".repeat(20000)],
		["heredoc bodies", "gh api graphql <<E\n" + "x\n".repeat(30000)],
	])("scans hostile %s in under 100 ms", (_n, cmd) => {
		const t0 = performance.now();
		voxBlock(cmd, true);
		expect(performance.now() - t0).toBeLessThan(100);
	});
});

describe("quote scan (#195)", () => {
	// each `/` of the issue is a newline
	const hidden = ['echo "a\n<<Z"\nX\nZ', "echo $'it\\'s <<Z'\nX\nZ", "# <<Z\nX\nZ", 'echo \\"\nX\n"'];
	test.each(hidden)("refuses a runner behind %j", cmd => expect(bashBlock(cmd.replaceAll("X", "bun test"))).toContain(RUNNER_MSG));
	test.each(hidden)("refuses a write behind %j", cmd => expect(bashBlock(cmd.replaceAll("X", "rm f"))).toContain(WRITE_MSG));
	test.each(['echo "bun test"', "echo '<<Z'", "# bun test", "echo \"a\nbun test\"", "echo $'it\\'s bun test'", "ls # rm f", "echo a#b\nls"])(
		"allows quoted or commented text %j", cmd => expect(bashBlock(cmd)).toBeUndefined());
	// a comment's quotes open nothing: the old blanking pairs the apostrophes over the command between them
	test.each(["# it's\nbun test\n# don't", "ls # it's\nrm f\n# don't"])("refuses past the quotes of a comment %j", cmd => expect(bashBlock(cmd)).toBeTruthy());
	test.each(["bun test; echo \"", "bun test; echo $'", "bun test; echo '"])("refuses before an unclosed quote at the very end %j", cmd =>
		expect(bashBlock(cmd)).toContain(RUNNER_MSG));
	// a mid-word # is no comment (the \' escapes, so the second quote of the pair closes nothing); only the line reading sees this one
	test.each(["echo a\\'#b; rm f \\'", '"#rm f cat \\"<<-Z\nbun test\nZ'])("refuses %j", cmd => expect(bashBlock(cmd)).toBeTruthy());
	test("a comment ends at its line", () => expect(bashBlock("# note\nbun test")).toContain(RUNNER_MSG));

	test.each([
		["ansi walls", "$'\\'".repeat(12000)], ["multi-line double quotes", '"a\n'.repeat(15000)], ["hash walls", "# ".repeat(20000)],
		["hash lines", "#<<Z\n".repeat(10000)], ["unterminated single", "'" + "a ".repeat(20000)], ["unterminated double", '"' + "\\\"".repeat(15000)],
		["unterminated ansi", "$'" + "\\'".repeat(15000)], ["quote walls", "\"'".repeat(20000)], ["escaped quotes", '\\"'.repeat(20000)],
		["quoted openers in comments", "# <<Z\n".repeat(8000)],
	])("scans hostile %s in under 100 ms", (_name, cmd) => {
		const t0 = performance.now();
		bashBlock(cmd);
		expect(performance.now() - t0).toBeLessThan(100);
	});
});

// Heredoc bodies are data: the scan must not read quotes or comments in them as quoting the text after.
describe("quote scan and heredoc bodies (#195)", () => {
	test.each([
		"git commit -F - <<'EOF'\nit don't hurt\nEOF\ngh pr create --body-file - <<'EOF'\nbun test 3334 pass\nEOF",
		"cat <<'EOF'\nFran's note\n> quote\nEOF\ncat <<'EOF'\nbun test\nEOF",
		"cat <<EOF\nsay \"hi\nEOF\ncat <<EOF\nbun test\nEOF",
		"echo a#b <<Z\nbun test\nZ", "echo $# <<Z\nbun test\nZ", "echo ${#x} <<Z\nbun test\nZ", "echo '", 'echo "', "echo $'",
	])("allows %j", cmd => expect(bashBlock(cmd)).toBeUndefined());
});

// The commands main (2fac1ac) refused out of a seeded mulberry32 corpus (seed 195, every 11th of 11385): all stay refused.
describe("commands main refused stay refused (#195)", () => {
	test("a fixture of " + (refusedByMain as string[]).length, () => {
		const allowed = (refusedByMain as string[]).filter(cmd => bashBlock(cmd) === undefined);
		expect(allowed).toEqual([]);
	});
});

// Remote access (#23): the command heads are the ones Vox Silence reads (wrappers, shells, substitutions), so the matcher adds no walker.
describe("remote access matcher (#23)", () => {
	const hosts = (cmd: string) => remoteTargets("bash", { command: cmd })?.targets;
	test.each([
		["ssh host", ["host"]], ["ssh -p 22 host", ["host"]], ["ssh -p22 User@Host.Example ls /", ["host.example"]], ['ssh "host" uptime', ["host"]], ["ssh 'u@h' x", ["h"]],
		["ssh -i key -l bob host", ["host"]], ["ssh -J jump host", ["host", "jump"]], ["ssh -o ProxyJump=j h", ["h", "j"]], ["ssh -- host", ["host"]], ["ssh ssh://u@h:2222/p", ["h"]],
		["scp ./a host:/b", ["host"]], ["scp host:/a ./b", ["host"]], ["scp -P 22 a u@h:/b", ["h"]], ["scp C:\\a hh:/b", ["hh"]], ["scp -r h1:/a h2:/b", ["h1", "h2"]], ["scp [::1]:/a x", ["::1"]],
		["sftp host", ["host"]], ["sftp -b batch u@host", ["host"]], ["sftp sftp://h/x", ["h"]],
		["rsync -a ./x host:/y", ["host"]], ["rsync -a rsync://h/mod ./x", ["h"]], ["rsync -a h::mod ./x", ["h"]], ["rsync -e 'ssh -p 22' ./a hh:/b", ["hh"]], ["rsync --exclude a:b ./x hh:/y", ["hh"]],
		["ansible-playbook -i prod.ini site.yml", ["prod.ini"]], ["ansible-playbook --inventory=hosts site.yml", ["hosts"]], ["ansible all -i h1,h2 -m ping", ["h1", "h2"]], ["ansible-playbook site.yml", [""]], ["ansible all -m shell", [""]],
		// behind the wrappers and shells the guard already unwraps
		["env A=1 ssh h", ["h"]], ["A=1 B=2 ssh h", ["h"]], ["time ssh h", ["h"]], ["sudo -u x ssh h", ["h"]], ["timeout 5 ssh h", ["h"]], ["nohup ssh h &", ["h"]], ["cd x && ssh h", ["h"]], ["echo a; ssh h", ["h"]],
		["true | ssh h", ["h"]], ["(ssh h)", ["h"]], ["echo $(ssh h)", ["h"]], ["echo `ssh h`", ["h"]], ["if x; then ssh h; fi", ["h"]], ["ls\nssh h", ["h"]],
		["bash -c 'ssh h'", ["h"]], ['sh -c "cd x; ssh h"', ["h"]], ["bash -lc 'ssh h'", ["h"]], ["eval ssh h", ["h"]], ["cmd /c ssh h", ["h"]], ["bash -c \"bash -c 'ssh h'\"", ["h"]],
		["bash <<X\nssh h\nX", ["h"]], ["ssh h <<EOF\nls\nEOF", ["h"]], ["ssh h 2>&1", ["h"]], ["ssh h >/dev/null", ["h"]], ["2>&1 ssh h", ["h"]], ["s\\sh h", ["h"]],
		["/usr/bin/ssh h", ["h"]], ["C:\\Windows\\System32\\OpenSSH\\ssh.exe h", ["h"]], ["SSH.EXE h", ["h"]], ["ssh a; scp bb:/x .", ["a", "bb"]],
		// wrappers that run a command: caught behind their options
		["watch -n 5 ssh h", ["h"]], ["xargs -I{} ssh {}", ["{}"]], ["until ssh h; do sleep 1; done", ["h"]], ["exec ssh h", ["h"]], ["sshpass -p x ssh h", ["h"]], ["winpty ssh h", ["h"]], ["wsl ssh h", ["h"]], ["sudo sshpass -e ssh h", ["h"]], ["mosh u@h", ["h"]], ["ssh-copy-id -i k u@h", ["h"]],
	])("%j reaches %j", (cmd, want) => expect(hosts(cmd)).toEqual(want));

	test.each([
		["sudo -u x ssh h", ["h"]], ["sudo -E ssh h", ["h"]], ["xargs -I{} ssh {}", ["{}"]], ["xargs -0 -n 1 ssh h", ["h"]], ["timeout -s KILL 5 ssh h", ["h"]], ["nice -n 5 ssh h", ["h"]],
		["time -p ssh h", ["h"]], ["stdbuf -oL ssh h", ["h"]], ["env A=1 ssh h", ["h"]], ["exec -a nm ssh h", ["h"]], ["watch -n 5 ssh h", ["h"]],
		["sudo -iu x ssh h", ["h"]], ["sudo -Eu x ssh h", ["h"]], ["sudo -Hu deploy scp f hh:/x", ["hh"]], ["xargs -0I {} ssh {}", ["{}"]], ["xargs -0a f ssh h", ["h"]], ["xargs -rd x ssh h", ["h"]], ["timeout 5 sudo -nu root ssh h", ["h"]],
		["sudo --user x ssh h", ["h"]], ["sudo --group g ssh h", ["h"]], ["sudo --chdir /x ssh h", ["h"]], ["timeout --signal KILL 5 ssh h", ["h"]], ["xargs --arg-file f ssh h", ["h"]], ["xargs --delimiter x ssh h", ["h"]], ["xargs --process-slot-var V ssh h", ["h"]],
		["env --unset X ssh h", ["h"]], ["env --chdir /x ssh h", ["h"]], ["time --output f ssh h", ["h"]], ["time --output o --format %e ssh h", ["h"]], ["stdbuf --output L ssh h", ["h"]],
		["stdbuf -o L ssh h", ["h"]], ["stdbuf -o L timeout 5 ssh h", ["h"]], ["sudo -R /srv ssh h", ["h"]], ["sudo -c cls ssh h", ["h"]], ["env -P /bin ssh h", ["h"]], ["doas -a style ssh h", ["h"]],
		["env -a nm ssh h", ["h"]], ["env -ia nm ssh h", ["h"]], ["env -a nm bash -c 'ssh h'", ["h"]], ["xargs -J % ssh % h", ["%"]], ["env -L u ssh h", ["h"]], ["env -U u ssh h", ["h"]], ["xargs -I {} ssh {}", ["{}"]],
	])("%j still reaches %j (#236)", (cmd, want) => expect(hosts(cmd)).toEqual(want));

	test.each([
		["env -S 'ssh h'", ["h"]], ["env --split-string='ssh h'", ["h"]], ["watch 'ssh h'", ["h"]], ["env -S'ssh h'", ["h"]], ["env --split-string 'ssh h'", ["h"]],
		["sudo env -S 'ssh h'", ["h"]], ["watch -n 5 'ssh h'", ["h"]], ["watch ssh h", ["h"]], ["env -i -S 'ssh h'", ["h"]], ["env -S 'bash -c \"ssh h\"'", ["h"]],
	])("%j reaches %j (#243)", (cmd, want) => expect(hosts(cmd)).toEqual(want));
	test.each(["env -S 'grep ssh x'", "watch 'grep ssh log'", "env -S 'ls'", "watch -n 5 'grep ssh log'", "echo env -S 'ssh h'"])("%j stays local (#243)", cmd => expect(hosts(cmd)).toBeUndefined());

	test.each([
		["env -S 'ssh -p 22' h", ["h"]], ["env -S 'ssh -o A=B' h", ["h"]], ["env -S'ssh -p 22' h", ["h"]], ["env --split-string='ssh -p 22' h", ["h"]], ["env --split-string 'ssh -p 22' h", ["h"]],
		["env A=1 watch 'ssh h'", ["h"]], ["env TERM=x watch -n 5 'ssh h'", ["h"]], ["env -i watch 'ssh h'", ["h"]], ["env env -S 'ssh h'", ["h"]], ["env -i env -S 'ssh h'", ["h"]],
		["env sudo env -S 'ssh h'", ["h"]], ["nice env watch 'ssh h'", ["h"]], ["env --ignore-environment -S 'ssh h'", ["h"]], ["env --debug -S 'ssh h'", ["h"]],
		["watch --color 'ssh h'", ["h"]], ["watch --differences 'ssh h'", ["h"]], ["watch --interval 5 'ssh h'", ["h"]], ["env --unset X -S 'ssh h'", ["h"]],
		["env --split='ssh h'", ["h"]], ["env --sp 'ssh h'", ["h"]], ["env -iS 'ssh h'", ["h"]], ["env -- ssh h", ["h"]],
		["env --default-signal -S 'ssh h'", ["h"]], ["env --ignore-signal -S 'ssh h'", ["h"]], ["env --s 'ssh h'", ["h"]], ["watch -q 3 'ssh h'", ["h"]],
	])("%j reaches %j (#243 penance)", (cmd, want) => expect(hosts(cmd)).toEqual(want));
	test.each([
		`env -S 'env -S "env -S \\"env -S \\\\\\"ssh h\\\\\\"\\""'`, "env -S 'grep ssh x' h", "watch --interval 5 'grep ssh x'",
	])("%j stays local (#243 penance)", cmd => expect(hosts(cmd)).toBeUndefined());

	test.each([
		"ls", "ssh", "ssh -V", "echo ssh host", 'echo "ssh h"', "grep ssh file", "# ssh h", "cat ~/.ssh/config", "git log --oneline", "ls ssh://h", "echo scp a hh:/b",
		"rsync -a ./x ./y", "rsync -a C:/a D:/b", "rsync --exclude a:b ./x ./y", "scp ./a ./b", "scp ./a:b ./c", "scp C:\\a D:\\b",
		"ansible-playbook --check -i prod site.yml", "ansible-playbook -C site.yml", "ansible all --syntax-check", "ansible --version", "ansible-playbook --list-hosts -i x p.yml",
		"bash -c 'echo ssh h'", "cat <<EOF\nssh h\nEOF", "sshd -t", "ssh-keygen -l -f k", "ssh-add -l",
		// a word that only looks like the command, behind a wrapper (#23 penance)
		"timeout 60 grep -rn ssh src", "time rg ssh extensions", "if grep -q ssh ~/.ssh/config; then echo y; fi", "git ls-files | xargs grep -l ssh docs", "{ echo ssh h; }", "nohup bun test ssh guard", "sudo apt install ssh rsync",
		"while grep -q ansible log; do sleep 1; done", "doas grep ansible-playbook Makefile", "nice -n 5 grep -rn ssh docs", "sudo service ssh restart", "sudo apt install -y ssh curl", "xargs grep ssh README.md",
		// a valueless wrapper option does not swallow the command (#236)
		"xargs -0 grep -l ssh docs", "xargs -r grep ssh docs", "sudo -E grep ssh /etc/x", "time -p grep ssh x", "stdbuf -oL grep ssh log", "nice -10 grep ssh docs", "command -v ssh scp",
		"watch -d grep ssh log", "command -V ssh", "type ssh", "which ssh", "whereis ssh", "hash ssh", "sudo -E which ssh", "sudo -E type ssh", "xargs -l grep ssh x", "xargs -i grep ssh docs",
		// long options: valueless unless the wrapper's value-taking list names them; `--opt=v` and equals-only options never take the next word (#252)
		"xargs --null grep -l ssh docs", "sudo --preserve-env grep ssh x", "sudo --preserve-env=PATH grep ssh x", "xargs --replace grep ssh docs", "xargs --eof grep ssh docs", "xargs --max-lines grep ssh docs",
		"watch --differences grep ssh log", "sudo --user=x grep ssh x", "timeout --foreground 5 grep ssh x", "xargs --no-run-if-empty grep ssh docs",
		"sudo --login grep ssh x", "sudo -- grep ssh x",
	])("%j stays local", cmd => expect(hosts(cmd)).toBeUndefined());

	test.each([
		["env -S '-i ssh h'", ["h"]], ["env -S '-u X ssh h'", ["h"]], ["sudo --user x ssh h", ["h"]], ["sudo --us x ssh h", ["h"]], ["env --uns X ssh h", ["h"]], ["watch --int 5 ssh h", ["h"]],
		["timeout --sig KILL 5 ssh h", ["h"]], ["xargs --max-args 1 ssh h", ["h"]], ["xargs --null ssh h", ["h"]], ["sudo --preserve-env ssh h", ["h"]], ["xargs --replace=X ssh h", ["h"]],
		["stdbuf --output L ssh h", ["h"]], ["env -S '-i -u X ssh h'", ["h"]], ["env -S '-i' ssh h", ["h"]],
		["sudo --auth-type x ssh h", ["h"]], ["sudo --au x ssh h", ["h"]], ["sudo --login ssh h", ["h"]], ["sudo --p x ssh h", ["h"]], ["sudo --lo x ssh h", ["h"]], ["watch --shotsdir d ssh h", ["h"]],
		["env -S '--unset=X ssh h'", ["h"]], ["env -S '-- ssh h'", ["h"]],
		["env --split-string='-i ssh h'", ["h"]], ["watch -s d ssh h", ["h"]],
	])("%j reaches %j (#252)", (cmd, want) => expect(hosts(cmd)).toEqual(want));

	test("an unnamed host says to name it on the command line", () => {
		const why = remoteBlock({ applied: ["x"] }, "captain", "bash", { command: "ansible-playbook site.yml" })!;
		expect(why).toContain("ansible-playbook without --check: an unnamed host");
		expect(why).toContain("inventory with -i");
		expect(remoteBlock({}, "sub", "bash", { command: "ssh $H" })).toContain("inventory with -i");
		expect(remoteBlock({}, "sub", "bash", { command: "ssh h" })).not.toContain("inventory with -i");
	});
	test("path may be a list", () => expect(remoteTargets("read", { path: ["a.ts", "ssh://h/x"] })?.targets).toEqual(["h"]));
	test("escapes that change nothing read once; one that does is still read", () => {
		expect(remoteTargets("bash", { command: "ssh h" })?.targets).toEqual(["h"]);
		expect(remoteTargets("bash", { command: "s\\sh h" })?.targets).toEqual(["h"]);
	});
	test("a refusal names every host it reaches", () => {
		expect(remoteTargets("bash", { command: "ssh a; ansible-playbook -i b p.yml" })).toEqual({ via: "ssh, ansible-playbook without --check", targets: ["a", "b"] });
	});

	test.each([
		["read", { path: "ssh://h/etc/hosts" }], ["read", { path: "ssh://u@h:22/etc/hosts:5-9" }], ["write", { path: "ssh://h/x", content: "c" }], ["edit", { input: "[ssh://h/x#1A2B]\nPUT 1.=1:\n+x" }],
		["edit", { path: "ssh://h/x", old_string: "a", new_string: "b" }], ["grep", { path: "src;ssh://h/var/log", pattern: "x" }], ["find", { path: "ssh://h/srv", query: "x" }], ["glob", { path: "ssh://h/srv/**" }],
	])("%s of %j reaches h", (tool, input) => expect(remoteTargets(tool, input)?.targets).toEqual(["h"]));

	test.each([
		["read", { path: "src/ssh.ts" }], ["read", { path: "ssh://" }], ["read", { path: "ssh:///" }], ["write", { path: "a.md", content: "ssh://h/x" }], ["grep", { path: "src", pattern: "ssh://h" }], ["task", { tasks: [{ task: "ssh://h" }] }], ["read", undefined], ["read", null],
	])("%s of %j reaches nothing", (tool, input) => expect(remoteTargets(tool, input)).toBeUndefined());

	test("bash with no string command reaches nothing", () => {
		expect(remoteTargets("bash", { command: 123 })).toBeUndefined();
		expect(remoteTargets("bash", undefined)).toBeUndefined();
	});

	const input = { command: "ssh Prod.Example uptime" };
	test("an agent is refused unless the host is a declared target, case aside", () => {
		expect(remoteBlock({}, "sub", "bash", input)).toContain("strategium action targets");
		expect(remoteBlock({ targets: ["staging"] }, "sub", "bash", input)).toContain("prod.example");
		expect(remoteBlock({ targets: ["prod.EXAMPLE"] }, "sub", "bash", input)).toBeUndefined();
		expect(remoteBlock({ targets: ["u@prod.example:22"] }, "sub", "bash", input)).toBeUndefined();
		// an Apply grant is the Captain's: it does not open the host to agents
		expect(remoteBlock({ applied: ["prod.example"] }, "sub", "bash", input)).toContain("strategium action targets");
	});
	test("the Captain is refused until an Apply grant (or a declared target) names the host", () => {
		expect(remoteBlock({}, "captain", "bash", input)).toContain("strategium action apply");
		expect(remoteBlock({ applied: ["other"] }, "captain", "bash", input)).toContain("prod.example");
		expect(remoteBlock({ applied: ["prod.example"] }, "captain", "bash", input)).toBeUndefined();
		expect(remoteBlock({ targets: ["prod.example"] }, "captain", "bash", input)).toBeUndefined();
	});
	test("every host of a call needs its grant; an unreadable host is never granted", () => {
		const both = { command: "scp aa:/x bb:/y" };
		expect(remoteBlock({ targets: ["aa"] }, "sub", "bash", both)).toContain("bb");
		expect(remoteBlock({ targets: ["aa", "bb"] }, "sub", "bash", both)).toBeUndefined();
		expect(remoteBlock({ targets: ["", "x"] }, "sub", "bash", { command: "ansible-playbook p.yml" })).toContain("unnamed host");
		expect(remoteBlock({ targets: "oops" as unknown as string[] }, "sub", "bash", input)).toBeTruthy();
	});
	test("a local call is never refused", () => {
		expect(remoteBlock({}, "sub", "bash", { command: "bun test" })).toBeUndefined();
		expect(remoteBlock({}, "captain", "read", { path: "src/a.ts" })).toBeUndefined();
	});

	test.each([
		["ssh words", "ssh ".repeat(15000)], ["ssh options", "ssh -p ".repeat(8000)], ["scp operands", "scp a:b ".repeat(8000)], ["jumps", "ssh -J a ".repeat(8000)], ["wrappers", "env ".repeat(10000) + "ssh h"],
		["nested shells", "bash -c ".repeat(6000) + "ssh h"], ["quotes", "'a' ".repeat(12000)], ["open quote", "ssh '" + "x ".repeat(20000)], ["separators", "ssh;".repeat(15000)], ["pipes", "ssh h | ".repeat(8000)],
		["rsync options", "rsync -e ".repeat(8000)], ["ansible inventories", "ansible -i ".repeat(8000)], ["inventory list", "ansible -i " + "h,".repeat(20000)], ["heredoc openers", "<<x\n".repeat(12500)],
		["heredoc bodies", "bash <<E\n" + "ssh h\n".repeat(20000)], ["substitutions", "$(".repeat(20000)], ["backticks", "`ssh h`".repeat(8000)], ["evals", "eval ".repeat(12000)], ["escapes", "\\a".repeat(20000)],
		["ssh paths", "ssh://".repeat(15000)], ["continuations", "ssh \\\n".repeat(15000)], ["many commands", "ssh h\n".repeat(20000)],
		["watch chain", "watch ".repeat(20000) + "ssh h"], ["watch env -S", "watch env -S ".repeat(5000) + "'ssh h'"], ["env then watch", "env ".repeat(20000) + "watch 'ssh h'"],
	])("scans hostile %s in under 100 ms", (_n, cmd) => {
		const t0 = performance.now();
		remoteTargets("bash", { command: cmd });
		remoteTargets("read", { path: cmd });
		expect(performance.now() - t0).toBeLessThan(100);
	});
});
