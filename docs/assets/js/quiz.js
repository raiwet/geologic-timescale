// Questions about the timescale, made fresh each time. Nothing here touches the page. Needs scale.js.
//   LEVELS        what to be asked about: { id, name, list }
//   make(level)   { ask, colour, choices: [{ text, isRight, why }] }: one is right, and each says why
const Quiz = (function () {
	const ranked = rank => Scale.UNITS.filter(unit => unit.rank === rank), isNamed = ({ name }) => !/^(Stage|Series) \d/.test(name), isVisible = unit => Scale.path(unit)[0].id === 'phanerozoic';
	const LEVELS = [
		{ id: 'periods', name: 'Periods', list: ranked(2).filter(isVisible) },
		{ id: 'precambrian', name: 'Precambrian', list: ranked(2).filter(unit => !isVisible(unit)) },
		{ id: 'epochs', name: 'Epochs', list: ranked(4).filter(isNamed) },
		{ id: 'ages', name: 'Ages', list: ranked(5).filter(isNamed) },
	].map(level => ({ ...level, list: level.list.sort((a, b) => a.from - b.from) }));
	const whole = most => Math.floor(Math.random() * most), one = list => list[whole(list.length)];
	const mixed = list => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const j = whole(i + 1); [all[i], all[j]] = [all[j], all[i]]; } return all; };
	const name = Scale.fullName, when = unit => `${name(unit)}: ${Scale.span(unit)}.`;
	const rough = age => age >= 100 ? Math.round(age) : Scale.tidy(age, 2);
	// So many beside one another on the chart, so the choices are close enough to be worth thinking about
	const near = (list, unit, many) => { const i = list.indexOf(unit), reach = Math.max(many, 5), nearby = list.slice(Math.max(0, i - reach), i + reach + 1).filter(other => other !== unit); return mixed(nearby).slice(0, many); };
	const choose = (right, wrong, why = when, words = name) => mixed([right, ...wrong].map(unit => ({ text: words(unit), isRight: unit === right, why: why(unit) })));

	const KINDS = {
		oldest({ list }) { const four = mixed([...near(list, one(list), 3), one(list)].filter((unit, i, all) => all.indexOf(unit) === i)), right = four.reduce((a, b) => b.from > a.from ? b : a); return { ask: 'Which is the oldest?', choices: choose(right, four.filter(unit => unit !== right)) }; },
		next({ list }) { const before = list[1 + whole(list.length - 1)], right = list[list.indexOf(before) - 1]; if (right.from !== before.to) return null; return { ask: `What came right after the ${name(before)}?`, choices: choose(right, near(list.filter(unit => unit !== before), right, 3), unit => `${when(unit)} The ${name(before)} ended at ${Scale.write(before.to)}.`) }; },
		when({ list, id }) { const right = one(list), at = right.to + (right.from - right.to) * (0.2 + Math.random() * 0.6), age = rough(at); if (!(Number(age) < right.from && Number(age) > right.to)) return null; return { ask: `A rock is about ${at < 1 ? Scale.words(Number(Scale.tidy(at, 2))) : `${Scale.commas(String(age))} million years`} old. What’s it from?`, choices: choose(right, near(list, right, 3)) }; },
		home({ list }) {
			const unit = one(list), right = unit.rank === 2 ? Scale.get(unit.parent) : Scale.path(unit).find(({ rank }) => rank === 2);
			if (!right || name(unit).endsWith(right.name) || (right.rank !== 1 && right.rank !== 2)) return null;
			const others = Scale.UNITS.filter(other => other.rank === right.rank && isVisible(other) === isVisible(right)).sort((a, b) => a.from - b.from);
			return { ask: `Which ${Scale.rankName(right)} is the ${name(unit)} in?`, choices: choose(right, near(others, right, 3), other => `${when(other)} The ${name(unit)} is ${Scale.span(unit)}.`) };
		},
		start({ list }) {
			const unit = one(list), wrong = [];
			for (const factor of mixed([0.55, 0.72, 0.84, 1.18, 1.35, 1.7])) { const at = unit.from * factor; if (at < Scale.EARTH && wrong.length < 3) wrong.push(at); }
			if (wrong.length < 3 || unit.from < 1) return null;
			const written = age => `${Scale.commas(String(rough(age)))} million years ago`, all = [unit.from, ...wrong];
			if (new Set(all.map(written)).size < 4) return null;
			return { ask: `About when did the ${name(unit)} start?`, choices: all.sort((a, b) => b - a).map(age => ({ text: written(age), isRight: age === unit.from, why: age === unit.from ? when(unit) : `That’s in the ${name(Scale.at(age).at(-1))}. ${when(unit)}` })) };
		},
		colour({ list, id }) { if (id !== 'periods') return null; const right = one(list); return { ask: 'Which one is this colour on the chart?', colour: right.colour, choices: choose(right, near(list, right, 3), unit => unit === right ? 'Geologic maps around the world use these colours.' : `Not the ${name(unit)}. This is the ${name(right)}.`) }; },
	};
	function make(id, last = '') {
		const level = LEVELS.find(one => one.id === id);
		for (;;) { const kind = one(Object.keys(KINDS)), made = KINDS[kind](level); if (made && made.choices.length === 4 && made.ask !== last) return { kind, ...made }; }
	}
	return { LEVELS, KINDS, make };
})();
