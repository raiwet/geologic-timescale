// The timescale as a tree, and the sums done with it. Nothing here touches the page. Ages are in millions of years.
// Needs units.js.
//   UNITS          { id, name, rank, parent, children, from, to, error, rough, colour, spike, base }: youngest first.
//                  from is the older end. base is the older end as the chart prints it
//   get(id)        one of them            rankName(unit)    "period"           rockName(unit)   "Upper Cretaceous"
//   at(age)        what an age is in, from its eon down to its age
//   path(unit)     what a unit is in, biggest first, and itself
//   chances(age, sigma)   how likely it is to be in each of the smallest units, given its error (one sigma)
//   read(text)     what someone typed: an age, an age with an error, two ages, or a name
//   write, words   an age as "385 Ma" or "385 million years"
//   convert(chart, age)   an age read off an older chart, on today's
const Scale = (function () {
	const RANKS = [['eon', 'eonothem'], ['era', 'erathem'], ['period', 'system'], ['sub-period', 'sub-system'], ['epoch', 'series'], ['age', 'stage']];
	const EARTH = 4567;
	const UNITS = ChartData.ROWS.map(([id, name, rank, parent, base, error, rough, colour, spike]) => ({ id, name, rank, parent, base, from: Number(base), to: 0, error: Number(error), errorText: error, rough: Boolean(rough), colour, spike, children: [] }));
	const byId = new Map(UNITS.map(unit => [unit.id, unit]));
	const get = id => byId.get(id);
	const EONS = UNITS.filter(({ parent }) => !parent);
	for (const unit of UNITS) if (unit.parent) get(unit.parent).children.push(unit);
	// Each one ends where the next younger one beside it starts
	(function finish(list, end) { for (const unit of [...list].sort((a, b) => a.from - b.from)) { unit.to = end; end = unit.from; finish(unit.children, unit.to); } })(EONS, 0);
	const LEAVES = UNITS.filter(({ children }) => !children.length).sort((a, b) => a.from - b.from);

	const rankName = ({ rank }, isRock) => RANKS[rank][isRock ? 1 : 0];
	const ROCK = { Early: 'Lower', Late: 'Upper' };
	const rockName = ({ name }) => name.replace(/^(Early|Late) /, (_, part) => `${ROCK[part]} `);
	const nameOf = (unit, isRock) => isRock ? rockName(unit) : unit.name;
	const shortName = (unit, isRock) => nameOf(unit, isRock).replace(/^(Early|Middle|Late|Lower|Upper) (Cretaceous|Jurassic|Triassic|Pennsylvanian|Mississippian|Devonian|Ordovician)$/, '$1');
	const fullName = (unit, isRock) => unit.id.startsWith('cambrian-') ? `Cambrian ${unit.name}` : nameOf(unit, isRock);

	// An age right on a line belongs to what starts there
	const holds = ({ from, to }, age) => age <= from && (age > to || (to === 0 && age === 0));
	const at = age => UNITS.filter(unit => holds(unit, age)).sort((a, b) => a.rank - b.rank);
	const path = unit => unit ? [...path(get(unit.parent)), unit] : [];
	const beside = unit => UNITS.filter(({ rank }) => rank === unit.rank).sort((a, b) => a.from - b.from);
	const younger = unit => beside(unit).find(({ from }) => from === unit.to);
	const older = unit => beside(unit).find(({ to }) => to === unit.from);
	const during = (from, to, list = UNITS) => list.filter(unit => unit.from > to && unit.to < from);

	// How much of a bell curve is below a point
	function below(z) {
		const t = 1 / (1 + 0.2316419 * Math.abs(z)), tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
		return z > 0 ? 1 - tail : tail;
	}
	// The lines on the chart have errors of their own, given at two sigma, so they count too
	function chances(age, sigma, list = LEAVES) {
		const edge = (line, error) => line === 0 ? 0 : line === EARTH ? 1 : below((line - age) / Math.hypot(sigma, error / 2));
		const errorAt = line => UNITS.find(({ from }) => from === line)?.error ?? 0;
		if (!sigma) return list.filter(unit => holds(unit, age)).map(unit => ({ unit, chance: 1 }));
		const all = list.map(unit => ({ unit, chance: Math.max(0, edge(unit.from, unit.error) - edge(unit.to, errorAt(unit.to))) })), total = all.reduce((sum, { chance }) => sum + chance, 0);
		return all.map(({ unit, chance }) => ({ unit, chance: chance / total })).filter(({ chance }) => chance >= 0.005);
	}
	const atRank = rank => UNITS.filter(unit => unit.rank === rank || (unit.rank < rank && !unit.children.length));

	// ── Writing ages ──
	const tidy = (value, digits) => String(Number(value.toPrecision(digits)));
	const commas = text => text.replace(/^\d{4,}/, digits => digits.replace(/\B(?=(\d{3})+$)/g, ','));
	const write = age => age === 0 ? 'today' : age < 1 ? `${tidy(age * 1000, 4)} ka` : `${commas(tidy(age, 6))} Ma`;
	const words = age => age === 0 ? 'no time' : age >= 1000 ? `${tidy(age / 1000, 4)} billion years` : age >= 1 ? `${tidy(age, 6)} million years` : `${commas(String(Math.round(Number((age * 1e6).toPrecision(4)))))} years`;
	const span = ({ from, to }) => to === 0 ? `${write(from)} to today` : from < 1 ? `${tidy(from * 1000, 4)} to ${write(to)}` : to < 1 ? `${write(from)} to ${write(to)}` : `${commas(tidy(from, 6))} to ${write(to)}`;
	const baseOf = ({ base, error, errorText, rough }) => `${rough ? '~' : ''}${commas(base)}${error ? ` ± ${errorText}` : ''}`;

	// ── Reading what's typed ──
	const plain = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/archaean/g, 'archean').replace(/palaeo/g, 'paleo').replace(/caenozoic|cainozoic/g, 'cenozoic').replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
	const NAMES = new Map();
	for (const unit of UNITS) for (const name of [unit.name, rockName(unit), fullName(unit)]) if (!/^(stage|series) \d+$/i.test(name) || unit.id.startsWith('cambrian-')) NAMES.set(plain(name), unit);
	const known = typeof Facts === 'undefined' ? [] : Facts.OTHER_NAMES;
	const forms = text => { const name = plain(text).replace(/^the /, '').replace(/ (eon|era|period|epoch|age|stage|series|system|times?|group)$/, ''); return [name, name.replace(/^mid /, 'middle '), name.replace(/^(lo|la|u|m|e)\w* (?=\S)/, part => ({ lo: 'early ', la: 'late ', u: 'late ', m: 'middle ', e: 'early ' })[part.match(/^(lo|la|.)/)[0]])]; };
	function named(text) {
		for (const form of forms(text)) if (NAMES.has(form)) return { unit: NAMES.get(form) };
		const other = known.find(one => forms(text).includes(plain(one.name)));
		return other ? { other } : null;
	}
	const SIZES = { ga: 1000, gyr: 1000, by: 1000, billion: 1000, ma: 1, myr: 1, my: 1, million: 1, ka: 0.001, kyr: 0.001, ky: 0.001, thousand: 0.001, a: 1e-6, yr: 1e-6, years: 1e-6, year: 1e-6, bp: 1e-6 };
	const NUMBER = '(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)', SIZE = '(?:\\s*(ga|gyr|by|billion|ma|myr|my|million|ka|kyr|ky|thousand|a|yr|years|year|bp)\\b)?', number = text => Number(text.replace(/,/g, ''));
	const TAIL = '(?:\\s*(?:years|yrs|yr))?(?:\\s*(?:ago|old|bp))?';
	function read(text, size = 'ma') {
		const typed = String(text).trim();
		if (!typed) return null;
		const lower = typed.toLowerCase().replace(/^(?:~|c\.|ca\.?|about)\s*/, '').replace(/[−–—]/g, '-').replace(/\+\/?-/g, '±');
		const good = ages => ages.every(age => Number.isFinite(age) && age >= 0 && age <= EARTH + 1e-9), tooOld = { problem: `That\u2019s older than the Earth, which is about ${commas(String(EARTH))} million years old. Check the unit.` };
		let found = lower.match(new RegExp(`^${NUMBER}${SIZE}(?:\\s*±\\s*${NUMBER}${SIZE})?${TAIL}$`));
		if (found) {
			const [, first, own, error, its] = found, times = SIZES[own ?? its ?? size], age = number(first) * times;
			return good([age]) ? { kind: 'age', age, error: error ? number(error) * SIZES[its ?? own ?? size] : 0 } : tooOld;
		}
		found = lower.match(new RegExp(`^${NUMBER}${SIZE}\\s*(?:-|to|and)\\s*${NUMBER}${SIZE}${TAIL}$`));
		if (found) {
			const [, first, own, second, its] = found, ages = [number(first) * SIZES[own ?? its ?? size], number(second) * SIZES[its ?? own ?? size]].sort((a, b) => b - a);
			return !good(ages) ? tooOld : ages[0] === ages[1] ? { kind: 'age', age: ages[0], error: 0 } : { kind: 'range', from: ages[0], to: ages[1] };
		}
		const one = named(typed);
		if (one) return one.unit ? { kind: 'unit', unit: one.unit } : { kind: 'other', other: one.other };
		const two = typed.split(/\s+to\s+|\s*[-–—]\s*/i).filter(Boolean).map(named);
		if (two.length === 2 && two.every(Boolean)) { const ends = two.map(({ unit, other }) => unit ?? other); return { kind: 'range', from: Math.max(...ends.map(({ from }) => from)), to: Math.min(...ends.map(({ to }) => to)), names: ends.map(({ name }) => name) }; }
		return { problem: 'That isn\u2019t an age or a name on the chart. Try 385, 1.8 Ga, 66 ± 0.5, 100 to 95, or Frasnian.' };
	}
	// Names that start with, or have in them, what's typed so far
	function suggest(text, most = 8) {
		const typed = plain(text);
		if (typed.length < 2 || /^\d/.test(typed)) return [];
		const all = [...UNITS.map(fullUnit => fullName(fullUnit)), ...known.map(({ name }) => name)], starts = all.filter(name => plain(name).startsWith(typed));
		return [...new Set([...starts, ...all.filter(name => plain(name).includes(typed))])].slice(0, most);
	}

	// ── Older charts: where each period started on them ──
	const BASES = ['quaternary', 'neogene', 'paleogene', 'cretaceous', 'jurassic', 'triassic', 'permian', 'pennsylvanian', 'mississippian', 'devonian', 'silurian', 'ordovician', 'cambrian'];
	const CHARTS = [
		{ id: '1983', name: '1983, DNAG', bases: [1.6, 23.7, 66.4, 144, 208, 245, 286, 320, 360, 408, 438, 505, 570] },
		{ id: '1999', name: '1999, GSA', bases: [1.8, 23.8, 65, 144, 206, 248, 290, 323, 354, 417, 443, 490, 543] },
		{ id: '2004', name: '2004, GTS2004', bases: [1.806, 23.03, 65.5, 145.5, 199.6, 251.0, 299.0, 318.1, 359.2, 416.0, 443.7, 488.3, 542.0] },
		{ id: '2012', name: '2012, GTS2012', bases: [2.588, 23.03, 66.0, 145.0, 201.3, 252.2, 298.9, 323.2, 358.9, 419.2, 443.8, 485.4, 541.0] },
		{ id: '2023', name: '2023, ICS 2023/09', bases: [2.58, 23.03, 66.0, 145.0, 201.4, 251.902, 298.9, 323.2, 358.9, 419.2, 443.8, 485.4, 538.8] },
	];
	const NOW = BASES.map(id => get(id).from);
	// It keeps its place within its period: a third of the way through stays a third of the way through
	function convert(id, age) {
		const { bases } = CHARTS.find(chart => chart.id === id), i = bases.findIndex(base => age <= base);
		if (i < 0) return null;
		const [oldTop, newTop] = i ? [bases[i - 1], NOW[i - 1]] : [0, 0], part = (age - oldTop) / (bases[i] - oldTop);
		return { age: newTop + part * (NOW[i] - newTop), part, unit: get(BASES[i]), was: [bases[i], oldTop] };
	}

	return { RANKS, EARTH, UNITS, LEAVES, EONS, BASES, CHARTS, NOW, get, rankName, rockName, nameOf, shortName, fullName, holds, at, path, younger, older, during, below, chances, atRank, write, words, span, baseOf, commas, tidy, plain, read, suggest, convert };
})();
