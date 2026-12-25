// The Geologic Timescale's tests
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { test, expect, toolTests } from './.site/tests/kit/common.mjs';

toolTests({ name: 'Geologic Timescale' });

// The scripts that don't touch the page, run without one
const draw = await fs.readFile('.site/docs/projects/assets/js/2026-12-23/learn-parts.js', 'utf8');
const scripts = await Promise.all(['units', 'facts', 'scale', 'history', 'spikes', 'figures', 'quiz'].map(name => fs.readFile(`../docs/assets/js/${name}.js`, 'utf8')));
const { Scale, Facts, History, Spikes, Figures, Quiz } = vm.runInNewContext(`${[draw, ...scripts].join('\n')};({ Scale, Facts, History, Spikes, Figures, Quiz })`, { Intl });
const plain = value => JSON.parse(JSON.stringify(value));
const close = (value, wanted, within = 0.001) => expect(Math.abs(value - wanted), `${value} should be ${wanted}`).toBeLessThanOrEqual(within);

test.describe('the chart', () => {
	// Read off the printed chart, version 2026/06, not from units.js
	test('has the ages on the printed chart', () => {
		const printed = { meghalayan: 0.0042, holocene: 0.0117, calabrian: 1.8, quaternary: 2.58, zanclean: 5.333, aquitanian: 23.04, neogene: 23.04, chattian: 27.3, ypresian: 56, danian: 66, maastrichtian: 72.2, cenomanian: 100.5, barremian: 125.77, cretaceous: 143.1, callovian: 165.3, jurassic: 201.4, rhaetian: 205.7, ladinian: 241.464, anisian: 247, olenekian: 250.8, triassic: 251.902, wuchiapingian: 259.857, permian: 298.9, bashkirian: 323.4, visean: 346.7, carboniferous: 358.86, givetian: 387.95, emsian: 410.62, devonian: 419.62, pridoli: 422.7, silurian: 443.1, ordovician: 486.85, cambrian: 538.8, ediacaran: 635, cryogenian: 720, proterozoic: 2500, archean: 4031, hadean: 4567 };
		for (const [id, age] of Object.entries(printed)) expect(Scale.get(id).from, id).toBe(age);
		expect(Scale.baseOf(Scale.get('callovian'))).toBe('165.3 ± 1.1');
		expect(Scale.baseOf(Scale.get('norian'))).toBe('~227.3');
	});

	test('has no gaps or overlaps, and every unit has a name explained', () => {
		expect(Scale.UNITS.length).toBe(177);
		for (const unit of Scale.UNITS) {
			expect(unit.from, unit.id).toBeGreaterThan(unit.to);
			const kids = [...unit.children].sort((a, b) => a.from - b.from);
			if (kids.length) { expect(kids[0].to, unit.id).toBe(unit.to); expect(kids.at(-1).from, unit.id).toBe(unit.from); }
			kids.forEach((kid, i) => { if (i) expect(kid.to, kid.id).toBe(kids[i - 1].from); });
			if (!/^(early|middle|late)-(?!pleistocene)/.test(unit.id)) expect(Facts.NAMED[unit.id], unit.id).toBeTruthy();
		}
		for (const id of [...Object.keys(Facts.NAMED), ...Object.keys(Facts.KNOWN)]) expect(Scale.get(id), id).toBeTruthy();
	});

	test('every golden spike is on the list', () => {
		const listed = Spikes.LIST.map(({ id }) => id);
		for (const unit of Scale.LEAVES.filter(({ spike }) => spike === 2)) expect(listed, unit.id).toContain(unit.id);
		for (const { id, unit } of Spikes.LIST) expect(unit?.spike, id).toBe(2);
		expect(new Set(listed).size).toBe(listed.length);
	});
});

test.describe('looking things up', () => {
	const read = text => { const { kind, age, error, from, to, unit, other, problem } = Scale.read(text) ?? {}; return plain({ kind, age, error, from, to, unit: unit?.id, other: other?.name, isBad: Boolean(problem) }); };
	test('reads ages, however they\u2019re written', () => {
		for (const [text, age, error] of [['385', 385, 0], ['1.8 Ga', 1800, 0], ['66 ± 0.5', 66, 0.5], ['66+/-0.5 Ma', 66, 0.5], ['12 ka', 0.012, 0], ['11,700 years ago', 0.0117, 0], ['1,850 Ma', 1850, 0], ['~2.7 billion years', 2700, 0], ['0', 0, 0]]) { const found = read(text); expect(found.kind, text).toBe('age'); close(found.age, age, 1e-9); close(found.error, error, 1e-9); }
		for (const text of ['100-95', '95 to 100 Ma', '100–95']) expect(read(text), text).toMatchObject({ kind: 'range', from: 100, to: 95 });
		for (const text of ['5 Ga', 'granite', '-5', '12 34', '66 ±']) expect(read(text).isBad, text).toBe(true);
	});
	test('reads names: time words, rock words, old ones and British spelling', () => {
		for (const [text, id] of [['Frasnian', 'frasnian'], ['upper devonian', 'late-devonian'], ['Lower Cretaceous', 'early-cretaceous'], ['mid Jurassic', 'middle-jurassic'], ['Devonian period', 'devonian'], ['Palaeozoic', 'paleozoic'], ['Archaean', 'archean'], ['Stage 4', 'cambrian-stage-4']]) expect(read(text), text).toMatchObject({ kind: 'unit', unit: id });
		expect(read('Helikian')).toMatchObject({ kind: 'other', other: 'Helikian' });
		expect(read('L. Cretaceous').isBad, 'could be Lower or Late').toBe(true);
		expect(read('Devonian to Jurassic')).toMatchObject({ kind: 'range', from: 419.62, to: 143.1 });
	});
	test('puts an age in the right place, and one on a line in what starts there', () => {
		expect(plain(Scale.at(385).map(({ id }) => id))).toEqual(['phanerozoic', 'paleozoic', 'devonian', 'middle-devonian', 'givetian']);
		expect(Scale.at(66).at(-1).id).toBe('danian');
		expect(Scale.at(66.001).at(-1).id).toBe('maastrichtian');
		expect(Scale.at(0).at(-1).id).toBe('meghalayan');
		expect(Scale.at(4567).at(-1).id).toBe('hadean');
	});
	test('works out how likely each answer is', () => {
		// From a table of the bell curve: one sigma each side is 68.27%, and above one sigma is 15.87%
		close(Scale.below(1), 0.84134, 1e-4);
		close(Scale.below(-1.96), 0.025, 1e-4);
		// 65.5 ± 0.5 (one sigma) is one sigma from the line at 66, which has no error of its own
		const list = Scale.chances(65.5, 0.5), chance = id => list.find(({ unit }) => unit.id === id)?.chance;
		close(chance('danian'), 0.8413, 1e-3);
		close(chance('maastrichtian'), 0.1587, 1e-3);
		// The base of the Campanian is ± 0.2 (two sigma): with 0.1 (one sigma) on the date, that's 0.1414 in all, and 0.1414 away is one sigma
		close(Scale.chances(83.6 + Math.SQRT2 / 10, 0.1).find(({ unit }) => unit.id === 'santonian').chance, 0.8413, 1e-3);
		for (const age of [1, 100, 359, 540, 2500]) close(Scale.chances(age, 3).reduce((sum, { chance }) => sum + chance, 0), 1, 0.05);
	});
	test('moves an age from an older chart', () => {
		// 1983 had the Cretaceous from 144 to 66.4. Halfway, 105.2, is halfway from 143.1 to 66 now: 104.55
		close(Scale.convert('1983', 105.2).age, 104.55);
		close(Scale.convert('1983', 570).age, 538.8);
		close(Scale.convert('2004', 65.5).age, 66);
		expect(Scale.convert('1999', 600)).toBe(null);
	});
});

test('the magnetic flips and climate line up', () => {
	for (const [name, start] of History.CHRONS) expect(History.isNormal(start + 0.001), name).toBe(name.endsWith('n'));
	expect(History.isNormal(0)).toBe(true);
	expect(History.isNormal(66)).toBe(false);  // the asteroid hit during C29r
	expect(History.chron(66)).toBe('C29r');
	History.CLIMATE.forEach(([to, from, low, middle, high], i) => { expect(from).toBeGreaterThan(to); expect(low <= middle && middle <= high).toBe(true); if (i) expect(to).toBe(History.CLIMATE[i - 1][1]); });
	for (const { items = [] } of History.LANES) for (const { name, from, to, what } of items) { expect(what, name).toBeTruthy(); expect(from <= Scale.EARTH && (to === undefined || (to >= 0 && to < from)), name).toBe(true); }
});

test('every ore links to a deposit the Deposit Guide would know', () => {
	const known = ['orogenic', 'epithermal', 'carlin', 'porphyry', 'skarn', 'greisen', 'iocg', 'vms', 'sedex', 'mvt', 'redbed', 'unconformity', 'veinuranium', 'rollfront', 'magmaticnickel', 'layered', 'titanium', 'pegmatite', 'carbonatite', 'kimberlite', 'ironformation', 'silverlead', 'silvercobalt', 'laterite', 'placer', 'potash', 'brine'];
	for (const { name, deposit } of History.LANES.find(({ id }) => id === 'ore').items) expect(known, name).toContain(deposit);
});

test('every question has one right answer, four different choices, and a reason for each', () => {
	for (const { id } of Quiz.LEVELS) for (let i = 0; i < 1500; i++) {
		const { ask, choices } = Quiz.make(id);
		expect(choices.filter(({ isRight }) => isRight).length, ask).toBe(1);
		expect(new Set(choices.map(({ text }) => text)).size, ask).toBe(4);
		expect(choices.every(({ why }) => why && !/undefined|NaN/.test(why)), ask).toBe(true);
	}
});

test('every drawing works, at any size', () => {
	const parents = [null, ...Scale.UNITS.filter(({ children }) => children.length)];
	for (const root of parents) for (const isEven of [true, false]) for (const wide of [300, 900]) expect(Figures.chart({ root, isEven, wide }), root?.id).not.toMatch(/NaN|undefined|Infinity/);
	for (const [from, to] of [[4567, 0], [538.8, 0], [66, 60], [0.02, 0], [4567, 4500], [90, 70]]) for (const wide of [300, 900]) expect(Figures.timeline({ from, to, lanes: History.LANES, wide, cursor: (from + to) / 2 }), `${from} to ${to}`).not.toMatch(/NaN|undefined|Infinity/);
	expect(Figures.dates({ dates: [{ name: 'One', age: 0, sigma: 0 }] })).not.toMatch(/NaN|undefined|Infinity/);
	expect(Figures.paper(Figures.timeline({ from: 66, to: 0, lanes: History.LANES })).svg).not.toContain('var(');
});

test.describe('the page', () => {
	const pill = (page, name, value) => page.click(`label:has(input[name="${name}"][value="${value}"])`);
	test('tap a block, go to a neighbour, and zoom in', async ({ page }) => {
		await page.goto('./');
		await page.click('#chart [data-unit=devonian]');
		await expect(page.locator('#unit-name')).toHaveText('Devonian');
		await expect(page.locator('#unit-body')).toContainText('419.62 ± 1.36 Ma');
		await page.click('#unit-body button:has-text("Older")');
		await expect(page.locator('#unit-name')).toHaveText('Silurian');
		await page.click('#unit-body button:has-text("Zoom in on the chart")');
		await expect(page.locator('#unit')).toBeHidden();
		await expect(page.locator('#chart [data-unit=pridoli]')).toBeVisible();
		await expect(page.locator('#chart [data-unit=devonian]')).toHaveCount(0);
	});
	test('to scale, every row starts full size, and it can be squeezed to one screen', async ({ page }) => {
		await page.goto('./');
		await pill(page, 'detail', '5');
		await expect(page.locator('#chart-length')).toBeHidden();
		await pill(page, 'spacing', 'true');
		const tall = async id => Number(await page.locator(`#chart [data-unit=${id}] rect`).getAttribute('height'));
		const all = await page.locator('#chart .block rect').evaluateAll(blocks => blocks.map(block => Number(block.getAttribute('height'))));
		expect(all.length).toBe(177);
		expect(Math.min(...all)).toBeGreaterThanOrEqual(25.9);
		expect(await tall('hadean') / await tall('frasnian')).toBeCloseTo((4567 - 4031) / (382.31 - 372.15), 0);
		await expect(page.locator('#chart')).toContainText('not to scale');
		await expect(page.locator('#chart-longer')).toBeDisabled();
		await page.click('#chart-shorter');
		await expect(page.locator('#chart')).not.toContainText('not to scale');  // now all of it is
		expect(await tall('hadean') / await tall('quaternary')).toBeCloseTo((4567 - 4031) / 2.58, -1);
		while (await page.locator('#chart-shorter').isEnabled()) await page.click('#chart-shorter');
		expect((await page.locator('#chart').boundingBox()).height).toBeLessThan(800);
	});
	test('rock words change the names everywhere', async ({ page }) => {
		await page.goto('./');
		await pill(page, 'detail', '4');
		await pill(page, 'wording', 'rock');
		await page.click('#chart [data-unit=late-cretaceous]');
		await expect(page.locator('#unit-name')).toHaveText('Upper Cretaceous');
		await expect(page.locator('#unit-body')).toContainText('Series.');
	});
	test('looks up an age with its error', async ({ page }) => {
		await page.goto('./?at=65.5%20±%201');
		await expect(page.locator('#found h2').first()).toHaveText('Most likely Danian');
		await expect(page.locator('#found')).toContainText('84%');
		await expect(page.locator('#found')).toContainText('The asteroid');
	});
	test('a link opens one unit', async ({ page }) => {
		await page.goto('./?unit=upper-devonian');
		await expect(page.locator('#unit-name')).toHaveText('Late Devonian');
	});
	test('reads a pasted list, and saves it', async ({ page }) => {
		await page.goto('./');
		await pill(page, 'view', 'look');
		await pill(page, 'look', 'list');
		await page.fill('#dates', 'Sample\tAge\t2s\nGneiss\t1,838\t3\nAsh 66.04 ± 0.05\n=SUM(1), 385, 100\nnothing here');
		await expect(page.locator('#dates-table tbody tr')).toHaveCount(3);
		await expect(page.locator('#dates-table tbody tr').nth(0)).toContainText('1,838 ± 3 Ma');
		await expect(page.locator('#dates-table tbody tr').nth(0)).toContainText('Orosirian');
		await expect(page.locator('#dates-table tbody tr').nth(1)).toContainText('Maastrichtian');
		await expect(page.locator('#dates-table tbody tr').nth(2)).toContainText('385 ± 100 Ma');
		await expect(page.locator('#dates-status')).toContainText('nothing here');
		const [file] = await Promise.all([page.waitForEvent('download'), page.click('#dates-csv')]);
		expect((await fs.readFile(await file.path())).toString()).toContain("'=SUM(1)");  // kept as words, not run by a spreadsheet
	});
	test('saves the chart as a picture', async ({ page }) => {
		await page.goto('./');
		const [png] = await Promise.all([page.waitForEvent('download'), page.click('[data-save=chart][data-kind=png]')]);
		expect((await fs.readFile(await png.path())).subarray(1, 4).toString()).toBe('PNG');
		const [svg] = await Promise.all([page.waitForEvent('download'), page.click('[data-save=chart][data-kind=svg]')]);
		expect((await fs.readFile(await svg.path())).toString()).toContain('CC BY 4.0');
	});
	test('timelines move, zoom, and say what was going on', async ({ page }) => {
		await page.goto('./');
		await pill(page, 'view', 'timelines');
		await page.click('#timeline [data-item="The potash sea"] circle');
		await expect(page.locator('#then h2').first()).toHaveText('385 Ma');
		await expect(page.locator('#then')).toContainText('Prairie Evaporite');
		await page.click('#timeline-in');
		await expect(page.locator('#timeline-range')).toHaveValue('custom');
		const names = () => page.locator('#timeline').innerHTML(), was = await names(), box = await page.locator('#timeline').boundingBox();
		await page.mouse.move(box.x + 300, box.y + 40);
		await page.mouse.down();
		await page.mouse.move(box.x + 420, box.y + 40, { steps: 4 });
		await page.mouse.up();
		await expect.poll(names).not.toBe(was);
		await expect(page.locator('#then h2').first()).toHaveText('385 Ma');  // a drag isn't a tap
	});
	test('practice counts what\u2019s right, and says why', async ({ page }) => {
		await page.goto('./');
		await pill(page, 'view', 'learn');
		await page.click('.replies button >> nth=0');
		await expect(page.locator('#question .answer')).toContainText(/Ma|colours|This is/);
		await expect(page.locator('#question')).toContainText('out of 1');
		await page.click('#question button:has-text("Next")');
		await expect(page.locator('.replies button:enabled')).toHaveCount(4);
	});
	test('keeps your place after a refresh', async ({ page }) => {
		await page.goto('./');
		await pill(page, 'view', 'look');
		await page.fill('#find', '100');
		await page.reload();
		await expect(page.locator('#found h2').first()).toHaveText('Cenomanian');
	});
	test('on a phone, nothing is too wide', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 740 });
		await page.goto('./');
		const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
		for (const [name, value] of [['detail', '5'], ['spacing', 'true'], ['view', 'look'], ['look', 'list'], ['look', 'older'], ['view', 'timelines'], ['view', 'learn'], ['learn', 'size'], ['learn', 'spikes'], ['learn', 'names']]) {
			await pill(page, name, value);
			if (value === 'list') await page.click('#dates-example');
			expect(await wide(), `${name} ${value}`).toBeLessThanOrEqual(0);
		}
	});
});
