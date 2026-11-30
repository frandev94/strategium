import { expect, test } from "bun:test";
import { strategiumNoticeVisible, allExit, askRows, type Args, SERVO_SKULL_TEXT, servoSkullEnv, dialogShowsPick, namesEnv, parseArgs, replayExit, replayServoSkull, parseSnaps, rec, relicEnv, REPLAYS, sealGlyphCol, snapOf, type Row, Snap, replayLines, shardOf, SHARD_SECS, squadMarks, tableRow, TABLE_HEAD, totalLine, unifiedDiff } from "./shot";

const cancelled = (rows: string[]) => askRows(rows).some(r => r.toLowerCase().includes("cancel"));
test("askRows: the startup tip's 'cancels' above the ask is ignored", () => {
	expect(cancelled(["Tip: press Esc, ⎋ cancels", "● ask", "REPLAY-ANSWER", '{"pick": "No"}'])).toBe(false);
});
test("askRows: each marker alone (answer row, boxed Ask header) hides the tip's 'cancels'", () => {
	expect(cancelled(["Tip: ⎋ cancels", "REPLAY-ANSWER", '{"pick": "No"}'])).toBe(false);
	expect(cancelled(["Tip: ⎋ cancels", "╭─ ? Ask ─", "│ No"])).toBe(false);
});
test("askRows: 'Ask cancelled' at or after the ask row is caught", () => {
	expect(cancelled(["Tip: ⎋ cancels", "● ask", "Ask cancelled"])).toBe(true);
	expect(cancelled(["Tip: x", "REPLAY-ANSWER cancelled"])).toBe(true);
});
test("askRows: no marker scans every row", () => {
	expect(askRows(["a", "b cancelled"])).toEqual(["a", "b cancelled"]);
	expect(cancelled(["Tip: ⎋ cancels", "nothing"])).toBe(true);
});
test("strategiumNoticeVisible: needs its own row, not ponytail's", () => {
	expect(strategiumNoticeVisible(["Strategium loaded with theatre none.", "Ponytail loaded: full"])).toBe(true);
	expect(strategiumNoticeVisible(["Ponytail loaded: full"])).toBe(false);
	expect(strategiumNoticeVisible(["Strategium loaded: x Ponytail loaded: full"])).toBe(false);
});

test("dialogShowsPick: omp 18 (both options) and 19 (counter) pass, a screen without Yes fails", () => {
	expect(dialogShowsPick(["REPLAY: pick one", "◉ Yes", "○ No"])).toBe(true);
	expect(dialogShowsPick(["REPLAY: pick one", "❯ ‹ Yes ›  1/2"])).toBe(true);
	expect(dialogShowsPick(["REPLAY: pick one", "❯ ‹ Maybe ›  1/2"])).toBe(false);
	expect(dialogShowsPick(["REPLAY: pick one", "❯ Yes"])).toBe(false);
	expect(dialogShowsPick(["❯ ‹ Yes ›  1/2"])).toBe(false);
	expect(dialogShowsPick(["REPLAY: pick one", "❯ Yes", "⧗ 1/2 min"])).toBe(false);
});

const args = (argv: string[]) => {
	const a = parseArgs(argv);
	if ("error" in a) throw new Error(a.error);
	return a;
};
const snap = (rows: string[][], wide: [number, number][] = []) =>
	new Snap({ name: "t", type: "normal", cols: rows[0].length, rows: rows.length, cells: rows, wide });

test("parseArgs defaults", () => {
	const a: Args = args([]);
	expect(a.seed).toBe("scriptorium");
	expect(a.ponytail).toBeNull();
	expect(a.suffix).toBeNull();
	expect(a.replay).toBeNull();
	expect([a.noPng, a.allPng, a.all, a.keepWork, a.help]).toEqual([false, false, false, false, false]);
	expect(a.out.endsWith("strategium-tui-shot")).toBe(true);
});

test("parseArgs takes --x=v and --x v alike", () => {
	expect(args(["--seed=skirmish", "--replay", "q-close", "--no-png"])).toMatchObject({ seed: "skirmish", replay: "q-close", noPng: true });
	expect(args(["--suffix=-x"]).suffix).toBe("-x"); // = form takes a value that starts with "-"
});

test("parseArgs --ponytail: bare, =DIR, DIR, and bare before a flag", () => {
	expect(args(["--ponytail"]).ponytail).toBe(true);
	expect(args(["--ponytail=C:/p"]).ponytail).toBe("C:/p");
	expect(args(["--ponytail", "C:/p"]).ponytail).toBe("C:/p");
	expect(args(["--ponytail", "--all"])).toMatchObject({ ponytail: true, all: true });
});

test("parseArgs --relic: a plain flag, off by default, no value", () => {
	expect(args([]).relic).toBe(false);
	expect(args(["--relic"]).relic).toBe(true);
	expect(args(["--relic", "--all"])).toMatchObject({ relic: true, all: true });
	for (const v of ["=1", "=0", "=2"]) expect(parseArgs([`--relic${v}`])).toHaveProperty("error", expect.stringContaining("--relic"));
});

test("relicEnv always pins STRATEGIUM_RELIC, so a user's own value never changes a shot", () => {
	expect(relicEnv(false)).toEqual({ STRATEGIUM_RELIC: "0" });
	expect(relicEnv(true)).toEqual({ STRATEGIUM_RELIC: "1" });
});

test("parseArgs --servo-skull: off by default, bare = default text, =TEXT and TEXT, bare before a flag", () => {
	expect(args([]).servoSkull).toBeNull();
	expect(args(["--servo-skull"]).servoSkull).toBe(SERVO_SKULL_TEXT);
	expect(args(["--servo-skull=Alpha is green"]).servoSkull).toBe("Alpha is green");
	expect(args(["--servo-skull", "Alpha is green"]).servoSkull).toBe("Alpha is green");
	expect(args(["--servo-skull", "--all"])).toMatchObject({ servoSkull: SERVO_SKULL_TEXT, all: true });
});

test("servoSkullEnv always pins STRATEGIUM_SERVO_SKULL and its fake text, so a user's own values never change a shot", () => {
	expect(servoSkullEnv(null)).toEqual({ STRATEGIUM_SERVO_SKULL: "0", STRATEGIUM_SERVO_SKULL_FAKE: "" });
	expect(servoSkullEnv("Alpha is green")).toEqual({ STRATEGIUM_SERVO_SKULL: "1", STRATEGIUM_SERVO_SKULL_FAKE: "Alpha is green" });
});

test("replayServoSkull: a servo-skull scenario keeps its own text whatever --servo-skull says, the others follow the flag", () => {
	expect(replayServoSkull({ servoSkull: true }, "OTHER")).toBe(SERVO_SKULL_TEXT);
	expect(replayServoSkull({ servoSkull: true }, null)).toBe(SERVO_SKULL_TEXT);
	expect(replayServoSkull({}, "OTHER")).toBe("OTHER");
	expect(replayServoSkull({}, null)).toBeNull();
});

test("the servo-skull-box replay is registered on the skirmish seed and always runs with the servo-skull", () => {
	expect(REPLAYS["servo-skull-box"]).toMatchObject({ seed: "skirmish", kind: "FIXED", servoSkull: true });
});

test("the debrief-screen replay opens the cockpit, ends the run through the fake model and is a FIXED #121 shot", () => {
	expect(REPLAYS["debrief-screen"]).toMatchObject({ r: "#121", seed: "scriptorium", kind: "FIXED", ext: true });
});

test("namesEnv always pins STRATEGIUM_NAMES, so a user's own value never changes a shot", () => {
	expect(namesEnv(false)).toEqual({ STRATEGIUM_NAMES: "0" });
	expect(namesEnv(true)).toEqual({ STRATEGIUM_NAMES: "1" });
});

test("only the cockpit-names replay runs with names on", () => {
	expect(REPLAYS["cockpit-names"]).toMatchObject({ r: "#135", seed: "names", kind: "FIXED", ext: true, names: true });
	expect(Object.entries(REPLAYS).filter(([, sc]) => sc.names).map(([n]) => n)).toEqual(["cockpit-names"]);
});

test("the cockpit-ratings replay runs on the ratings seed with names off", () => {
	expect(REPLAYS["cockpit-ratings"]).toMatchObject({ r: "#141", seed: "ratings", kind: "FIXED", ext: true });
	expect(REPLAYS["cockpit-ratings"].names).toBeUndefined();
});

test("parseArgs rejects an unknown flag, a missing value and a bad seed", () => {
	expect(parseArgs(["--bogus"])).toEqual({ error: "unrecognized arguments: --bogus" });
	expect(parseArgs(["--rep=q-close"])).toHaveProperty("error"); // no prefix abbreviations
	expect(parseArgs(["--replay"])).toEqual({ error: "argument --replay: expected one argument" });
	expect(parseArgs(["--seed=nope"])).toHaveProperty("error", expect.stringContaining("invalid choice: 'nope'"));
});

test("Snap.colOf counts a wide cell's continuation as no text", () => {
	const s = snap([["漢", "", "a", "b", " "]], [[0, 0]]);
	expect(s.colOf(0, "ab")).toBe(2);
	expect(s.colOf(0, "漢")).toBe(0);
	expect(s.colOf(0, "zz")).toBe(-1);
});

test("sealGlyphCol is the cell column, not the code-point index, after a wide cell", () => {
	const cells = ["漢", "", "\u{F051F}", " ", "P", "l", "a", "n", " ", "→", " ", "○", " ", "D", "e", "m", "o"];
	const s = snap([cells], [[0, 0]]);
	expect(sealGlyphCol(s, 0)).toBe(2);
	expect(sealGlyphCol(snap([["a", "b"]]), 0)).toBe(-1);
});

test("Snap row helpers: lastCol, where, framed, wideCells", () => {
	const s = snap([["╔", "═", "x", " "], [" ", "a", " ", " "], [" ", " ", " ", " "]], [[1, 1], [0, 2]]);
	expect(s.lastCol(0)).toBe(2);
	expect(s.lastCol(2)).toBe(-1);
	expect(s.where("a")).toBe(1);
	expect(s.where("zz")).toBe(-1);
	expect(s.framed()).toBe(true);
	expect(snap([[" ", "╔"]]).framed()).toBe(false);
	expect(s.wideCells()).toEqual([[0, 2], [1, 1]]);
	expect(s.wideCells(1, 2)).toEqual([[1, 1]]);
	expect(s.dump()).toEqual([" 0 |╔═x", " 1 | a"]);
});

test("parseSnaps reads the HTML-escaped dump Edge writes", () => {
	const d = [{ name: "open", type: "alternate", cols: 3, rows: 1, cells: [["<", "&", "\u00a0"]], wide: [] }];
	const dom = `<html><body data-done="1"><div id="term"></div><pre id="dump">${JSON.stringify(d).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\u00a0/g, "&nbsp;")}</pre></body></html>`;
	const snaps = parseSnaps(dom);
	expect([...snaps.keys()]).toEqual(["open"]);
	expect(snaps.get("open")!.cells[0]).toEqual(["<", "&", "\u00a0"]);
	expect(parseSnaps('<pre id="dump"></pre>').size).toBe(0);
});

test("unifiedDiff: header, hunk range and 3 lines of context", () => {
	const a = ["1", "2", "3", "4", "5", "6", "7", "8"], b = [...a];
	b[4] = "five";
	expect(unifiedDiff(a, b, "expected", "got")).toEqual(["--- expected", "+++ got", "@@ -2,7 +2,7 @@", " 2", " 3", " 4", "-5", "+five", " 6", " 7", " 8"]);
	expect(unifiedDiff(a, a, "expected", "got")).toEqual([]);
	expect(unifiedDiff([], ["x"], "expected", "got")).toEqual(["--- expected", "+++ got", "@@ -0,0 +1 @@", "+x"]);
});

test("table rows pad to 24/6/5/6, add secs and tick columns, and --all ignores OPEN rows", () => {
	const rows: Row[] = [["q-close", "R19", "FIXED", "PASS", null, 12.34, 3.2], ["ponytail-notice", "R16", "KNOWN", "SKIP", "ponytail plugin not found", 0, null]];
	expect(TABLE_HEAD).toBe("scenario                 | R      | kind  | result |   secs |   tick | first failing check");
	expect(tableRow(rows[0])).toBe("q-close                  | R19    | FIXED | PASS   |   12.3 |    3.2 | ");
	expect(tableRow(rows[1])).toBe("ponytail-notice          | R16    | KNOWN | SKIP   |    0.0 |      - | ponytail plugin not found");
	expect(totalLine(rows)).toBe("total 12.3s over 2 scenarios");
	expect(allExit(rows)).toBe(0);
	expect(allExit([...rows, ["capslock-altx", "R1", "KNOWN", "FAIL", "no cockpit", 1, 1]])).toBe(1);
});

test("a lone --replay exits 0 on PASS or SKIP and 1 otherwise", () => {
	expect(replayExit("PASS")).toBe(0);
	expect(replayExit("SKIP")).toBe(0);
	expect(replayExit("FAIL")).toBe(1);
	expect(replayExit("ERROR")).toBe(1);
});

test("replayLines: a pass is one line, a fail keeps its detail and the column-0 FAIL line", () => {
	const detail = ["== x (R1, FIXED)", "   omp: omp", "   ok   a", "   FAIL b: got 1"];
	expect(replayLines("x", "R1", "PASS", 4.56, detail)).toEqual(["PASS x (R1) 4.6s"]);
	expect(replayLines("x", "R1", "FAIL", 4.56, detail)).toEqual([...detail, "FAIL x (R1)"]);
});

test("rec() writes a win32-input-mode record", () => {
	expect(rec(67, 46, 99, 1, 2)).toBe("\x1b[67;46;99;1;2;1_");
});

test("squadMarks reads ▷ as ▶ and sorts by squad", () => {
	const s = snap([[..."║ ▷ ⛨ squad gamma forging"], [..."║ ✓ ⛨ squad beta returned "]]);
	expect(squadMarks(s)).toEqual([["✓", "⛨", "beta", "returned"], ["▶", "⛨", "gamma", "forging"]]);
});

test("parseArgs: a value flag followed by a flag is an error; -h wins even with a bad seed", () => {
	expect(parseArgs(["--replay", "--all"])).toEqual({ error: "argument --replay: expected one argument" });
	expect(parseArgs(["--seed=nope", "-h"])).toMatchObject({ help: true });
});

test("unifiedDiff merges changes 6 equal lines apart into one hunk and splits them at 7 (difflib n=3)", () => {
	const mk = (gap: number) => {
		const a = Array.from({ length: gap + 10 }, (_, i) => String(i)), b = [...a];
		b[3] = "x";
		b[3 + gap + 1] = "y";
		return unifiedDiff(a, b, "e", "g").filter(l => l.startsWith("@@")).length;
	};
	expect(mk(6)).toBe(1);
	expect(mk(7)).toBe(2);
});

test("snapOf names the missing checkpoint and the ones it has", () => {
	const C = { s: new Map([["a", snap([["x"]])], ["b", snap([["y"]])]]) } as any;
	expect(snapOf(C, "a")).toBe(C.s.get("a"));
	expect(() => snapOf(C, "zz")).toThrow('no snapshot "zz" (have: a, b)');
});

test("parseArgs --shard: I/N, 1-based, only with --all; bad values are usage errors", () => {
	expect(args(["--all", "--shard=2/3"]).shard).toEqual([2, 3]);
	expect(args(["--all", "--shard", "1/1"]).shard).toEqual([1, 1]);
	expect(args(["--all"]).shard).toBeNull();
	for (const bad of ["0/3", "4/3", "1", "a/b", "1/0", "-1/3", "1/3/5", ""]) expect(parseArgs(["--all", `--shard=${bad}`])).toHaveProperty("error");
	expect(parseArgs(["--shard=1/3"])).toHaveProperty("error");
});

test("shardOf: shards are disjoint, cover every scenario and differ by at most the largest item", () => {
	const names = [...Object.keys(REPLAYS), "brand-new-one"]; // an unknown name counts 15 s
	for (const n of [1, 2, 3, 5]) {
		const shards = Array.from({ length: n }, (_, k) => shardOf(names, k + 1, n));
		expect(shards.flat().sort()).toEqual([...names].sort());
		const w = (x: string) => SHARD_SECS[x] ?? 15, loads = shards.map(s => s.reduce((t, x) => t + w(x), 0));
		expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(Math.max(...names.map(w)));
	}
	expect(shardOf(names, 1, 3)).toEqual(shardOf(names, 1, 3));
});
test("SHARD_SECS and REPLAYS list the same scenarios (a new replay must get its timing; a removed one must lose it)", () => {
	expect(Object.keys(SHARD_SECS).sort()).toEqual(Object.keys(REPLAYS).sort());
});
