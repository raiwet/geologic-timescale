// The page. The sums are in scale.js, and the drawings in figures.js.
(function () {
	const $ = id => document.getElementById(id);
	const el = (tag, props = {}, ...inside) => { const made = Object.assign(document.createElement(tag), props); made.append(...inside.filter(part => part !== null && part !== undefined)); return made; };
	const { UNITS, get, path, span, write, words, fullName, rankName } = Scale;
	const lower = text => text.charAt(0).toLowerCase() + text.slice(1);
	const picked = name => document.querySelector(`input[name="${name}"]:checked`)?.value;
	const isRock = () => picked('wording') === 'rock';
	const say = text => { $('status').textContent = text; };

	// ── What's typed and picked, kept for this browser tab so a refresh doesn't lose it ──
	const STORAGE_KEY = 'geologic-timescale', START = { root: '', halved: 0, find: '', findUnit: 'ma', dates: '', datesUnit: 'ma', sigma: '2', olderChart: '2004', olderAge: '', from: 538.8, to: 0, cursor: null, lanes: ['events', 'life', 'saskatchewan'], level: 'periods', right: 0, asked: 0, thing: 'year', sizeAge: '', spike: 'fortunian', map: 'world' };
	let data = { ...START };
	try { data = { ...START, ...JSON.parse(sessionStorage.getItem(STORAGE_KEY)) }; } catch (e) {}
	const keep = () => { try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {} };
	const check = (name, value) => { const input = document.querySelector(`input[name="${name}"][value="${value}"]`); if (input) input.checked = true; };

	// ── Pieces ───────────────────────────────────
	const colours = (element, unit) => { element.style.setProperty('--unit', unit.colour); element.style.setProperty('--unit-ink', Figures.inkOn(unit.colour)); return element; };
	const chip = (unit, text = fullName(unit, isRock())) => { const button = colours(el('button', { type: 'button', className: 'unit-chip', textContent: text }), unit); button.addEventListener('click', () => openUnit(unit)); return button; };
	const steps = units => el('div', { className: 'steps' }, ...units.map(unit => chip(unit)));
	const table = (heads, rows, numbers = []) => el('table', {}, el('thead', {}, el('tr', {}, ...heads.map(head => el('th', { textContent: head })))), el('tbody', {}, ...rows.map(row => { const { cells = row, isPicked = false } = row; return el('tr', { className: isPicked ? 'picked' : '' }, ...cells.map((cell, i) => el('td', { className: numbers.includes(i) ? 'number' : '' }, cell))); })));
	const facts = rows => el('dl', { className: 'facts' }, ...rows.filter(Boolean).map(([name, ...value]) => el('div', {}, el('dt', { textContent: name }), el('dd', {}, ...value))));
	const about = age => Number(age.toPrecision(age >= 1000 ? 4 : age >= 100 ? 3 : 2));
	const when = ({ from, to }) => to === undefined || about(from) === about(to) ? `about ${write(about(from))}` : `about ${span({ from: about(from), to: about(to) })}`;
	const happenings = items => el('dl', { className: 'going-on' }, ...items.map(item => el('div', {}, el('dt', {}, item.name, ' ', el('span', { className: 'muted', textContent: when(item) })), el('dd', {}, item.what, ...(item.deposit ? [' ', el('a', { href: `/guides/deposit/?deposit=${item.deposit}`, textContent: 'About this kind of deposit' })] : [])))));
	const share = unit => { const part = (unit.from - unit.to) / Scale.EARTH * 100; return part < 0.01 ? 'under 0.01%' : `${Scale.tidy(part, 2)}%`; };

	// ── Tabs ─────────────────────────────────────
	const VIEWS = ['chart', 'look', 'timelines', 'learn'], LOOKS = ['one', 'list', 'older'], LEARNS = ['practice', 'size', 'spikes', 'names'];
	function showView() {
		for (const view of VIEWS) $(`view-${view}`).hidden = view !== picked('view');
		for (const look of LOOKS) $(`look-${look}`).hidden = look !== picked('look');
		for (const learn of LEARNS) $(`learn-${learn}`).hidden = learn !== picked('learn');
		say('');
		draw();
	}
	function goTo(name, value) { const input = document.querySelector(`input[name="${name}"][value="${value}"]`); input.checked = true; input.dispatchEvent(new Event('change', { bubbles: true })); }
	for (const name of ['view', 'look', 'learn']) for (const input of document.querySelectorAll(`input[name="${name}"]`)) input.addEventListener('change', showView);
	// Drawings are made at the size there is, so they're made again when it changes
	const roomIn = id => Math.floor($(id).clientWidth);
	function draw() {
		if (picked('view') === 'chart') drawChart();
		if (picked('view') === 'timelines') drawTimeline();
		if (picked('view') === 'look' && picked('look') === 'list') readDates();
	}
	let lastRoom = 0;
	new ResizeObserver(() => { const room = document.querySelector('main').clientWidth; if (room !== lastRoom) { lastRoom = room; requestAnimationFrame(draw); } }).observe(document.querySelector('main'));

	// ── Chart ────────────────────────────────────
	const options = (list, first) => [el('option', { value: '', textContent: first }), ...[0, 1, 2].map(rank => el('optgroup', { label: ['Eons', 'Eras', 'Periods'][rank] }, ...list.filter(unit => unit.rank === rank).map(unit => el('option', { value: unit.id, textContent: unit.name }))))];
	const PARENTS = UNITS.filter(({ children, rank }) => children.length && rank < 3);
	$('chart-root').append(...options(PARENTS, 'All of time'));
	$('chart-root').value = data.root;
	function drawChart() {
		const root = get($('chart-root').value) ?? null, least = root ? Math.min(...root.children.map(({ rank }) => rank)) : 0;
		// Zoomed in on a period, there's nothing to show unless it goes down to its epochs
		for (const input of document.querySelectorAll('input[name="detail"]')) input.disabled = false;
		const deep = Math.max(Number(picked('detail')), least >= 3 ? 5 : least), isEven = picked('spacing') === 'even', size = Figures.lengthFor({ root, deep, halved: data.halved });
		data.halved = size.halved;
		$('detail').closest('.fields > div').hidden = least >= 3;
		$('chart').innerHTML = Figures.chart({ root, deep, isEven, isRock: isRock(), wide: roomIn('chart'), halved: size.halved });
		$('chart-length').hidden = isEven;
		$('chart-shorter').disabled = size.halved >= size.most;
		$('chart-longer').disabled = size.halved === 0;
		$('chart-note').textContent = isEven ? '' : size.isMagnified ? 'To scale, and long enough that every row is full size. Above the dashed line isn\u2019t to scale: the Quaternary\u2019s ages would be too thin to see. Shorter fits more on the screen.' : root ? `Drawn to scale: every part of it is as tall as it was long.` : 'Drawn to scale. Everything with common fossils is in the top eighth, and the Precambrian is all the rest.';
	}
	$('chart-root').addEventListener('change', () => { data.root = $('chart-root').value; data.halved = 0; keep(); drawChart(); });
	// Stretching it keeps the same time in the middle of the screen. From above the chart, the page stays put
	function stretch(by) {
		const before = $('chart').getBoundingClientRect(), part = (innerHeight / 2 - before.top) / before.height;
		data.halved = Math.max(0, data.halved - by);
		keep();
		drawChart();
		if (part > 0 && before.top < 0) { const after = $('chart').getBoundingClientRect(); scrollBy(0, after.top + part * after.height - innerHeight / 2); }
	}
	$('chart-shorter').addEventListener('click', () => stretch(-1));
	$('chart-longer').addEventListener('click', () => stretch(1));
	for (const input of document.querySelectorAll('input[name="detail"]')) input.addEventListener('change', () => { data.halved = 0; keep(); });  // before it's drawn again, just below
	for (const name of ['detail', 'spacing', 'wording']) for (const input of document.querySelectorAll(`input[name="${name}"]`)) input.addEventListener('change', drawChart);
	const unitAt = e => get(e.target.closest('[data-unit]')?.dataset.unit);
	$('chart').addEventListener('click', e => { const unit = unitAt(e); if (unit) openUnit(unit); });
	$('chart').addEventListener('keydown', e => { const unit = unitAt(e); if (unit && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openUnit(unit); } });
	$('go-spikes').addEventListener('click', () => { goTo('learn', 'spikes'); goTo('view', 'learn'); });
	function zoomTo(unit) {
		$('unit').close();
		$('chart-root').value = data.root = unit.id;
		data.halved = 0;
		keep();
		goTo('view', 'chart');
		$('view-chart').scrollIntoView();
	}

	// ── One unit ─────────────────────────────────
	const SET = ['Not settled yet. This is a working line.', 'A round number that everyone agreed on', ''];
	function openUnit(unit) {
		const spike = Spikes.LIST.find(one => one.unit.from === unit.from && one.unit.rank >= unit.rank), older = Scale.older(unit), younger = Scale.younger(unit), body = $('unit-body'), title = $('unit-name'), parents = path(unit).slice(0, -1);
		title.textContent = fullName(unit, isRock());
		const move = (to, text) => { const button = el('button', { type: 'button', textContent: text, disabled: !to }); if (to) button.addEventListener('click', () => openUnit(to)); return button; };
		const within = id => History.LANES.find(lane => lane.id === id).items.filter(({ from, to }) => from >= unit.to && (to ?? from) <= unit.from && !(to === undefined && from === unit.to && unit.to > 0));
		const here = unit.rank >= 2 ? [['What happened', [...within('events'), ...within('extinctions')].sort((a, b) => b.from - a.from)], ['In Saskatchewan', within('saskatchewan').filter(({ from, to }) => Math.min(from, unit.from) - Math.max(to, unit.to) > 0)], ['Ore', within('ore')]].filter(([, items]) => items.length) : [];
		const lasted = Number((unit.from - unit.to).toPrecision(6));
		const climate = unit.rank >= 4 && unit.from <= 487 ? History.climateAt((unit.from + unit.to) / 2) : null;
		body.replaceChildren(
			colours(el('div', { className: 'unit-colour' }), unit),
			el('p', {}, `${rankName(unit, isRock()).replace(/^./, first => first.toUpperCase())}. ${span(unit)}.`),
			...(parents.length ? [steps(parents)] : []),
			...(Facts.KNOWN[unit.id] ? [el('p', { textContent: Facts.KNOWN[unit.id] })] : []),
			facts([
				['Started', `${Scale.baseOf(unit)} Ma`], ['Ended', unit.to ? `${Scale.baseOf(UNITS.find(({ from }) => from === unit.to))} Ma` : 'It hasn\u2019t'],
				['Lasted', `${words(lasted)}, ${share(unit)} of all time`],
				['Name', Facts.NAMED[unit.id] ?? `${path(unit).at(-2).name === unit.name.split(' ').at(-1) ? 'Part' : 'A part'} of the ${unit.name.split(' ').at(-1)}`],
				['Start set by', unit.id === 'hadean' ? 'The oldest solids in the solar system, found in meteorites' : spike ? `${spike.sign}. ${spike.place}` : unit.spike === 2 ? 'A golden spike' : unit.id === 'eoarchean' || unit.id === 'archean' ? 'The date of the Acasta gneiss, Northwest Territories' : SET[unit.spike]],
				climate && ['Temperature', `About ${Math.round(climate[3])} °C on average, probably ${Math.round(climate[2])} to ${Math.round(climate[4])}. It’s about 15 now`],
			]),
			...(unit.children.length ? [el('h3', { textContent: 'Split into, youngest first' }), steps([...unit.children].sort((a, b) => a.from - b.from))] : []),
			...here.flatMap(([name, items]) => [el('h3', { textContent: name }), happenings(items)]),
			el('div', { className: 'row' }, move(older, '← Older'), move(younger, 'Younger →')),
			el('div', { className: 'row' }, ...(PARENTS.includes(unit) ? [Object.assign(el('button', { type: 'button', textContent: 'Zoom in on the chart' }), { onclick: () => zoomTo(unit) })] : []), Object.assign(el('button', { type: 'button', textContent: 'See it in Timelines' }), { onclick: () => showOnTimeline(unit) })),
		);
		if (!$('unit').open) $('unit').showModal();
		title.focus();
		body.scrollTop = 0;
	}

	// ── Look up: one age or name ─────────────────
	const EXAMPLES = ['385', '1.8 Ga', '66 ± 0.5', '100 to 95', 'Frasnian', 'Helikian'];
	$('find-examples').append(...EXAMPLES.map(example => { const button = el('button', { type: 'button', textContent: example }); button.addEventListener('click', () => { $('find').value = example; lookUp(); }); return button; }));
	const goingOn = age => { const lanes = History.goingOn(age), climate = History.climateAt(age); return [...lanes.flatMap(({ name, items }) => [el('h3', { textContent: name }), happenings(items)]), ...(climate || age <= History.FLIPS.at(-1) ? [el('h3', { textContent: 'The Earth' }), facts([climate && ['Temperature', `About ${Math.round(climate[3])} °C on average, probably ${Math.round(climate[2])} to ${Math.round(climate[4])}`], climate && ['CO\u2082', `About ${Scale.commas(String(Number(climate[5].toPrecision(2))))} ppm`], age <= History.FLIPS.at(-1) && ['Magnetism', `${History.isNormal(age) ? 'Normal, like today' : 'Reversed: a compass would have pointed south'} (${History.chron(age)})`]])] : [])]; };
	const seeThen = (from, to, cursor) => { const button = el('button', { type: 'button', textContent: 'See it in Timelines' }); button.addEventListener('click', () => { Object.assign(data, { from, to, cursor }); keep(); goTo('view', 'timelines'); $('view-timelines').scrollIntoView(); }); return el('div', { className: 'row' }, button); };
	const around = age => { const half = Math.max(age * 0.15, 0.01); return [Math.min(Scale.EARTH, age + half), Math.max(0, age - half)]; };
	const answer = (title, ...lines) => el('div', { className: 'answer' }, el('h2', { textContent: title }), ...lines.filter(Boolean).map(line => typeof line === 'string' ? el('p', { textContent: line }) : line));
	const chances = list => el('div', {}, ...list.map(({ unit, chance }) => colours(el('div', { className: 'chance' }, el('span', { textContent: fullName(unit, isRock()) }), el('div', { className: 'meter' }, Object.assign(el('span'), { style: `width: ${Math.max(1, chance * 100)}%` })), el('b', { textContent: percent(chance) })), unit)));
	const percent = chance => chance > 0.995 ? 'over 99%' : `${Math.round(chance * 100)}%`;
	function lookUp() {
		data.find = $('find').value;
		keep();
		$('find-names').replaceChildren(...Scale.suggest(data.find).map(name => el('option', { value: name })));
		const read = Scale.read(data.find, picked('find-unit')), found = $('found');
		$('find-examples').hidden = Boolean(read);
		if (!read) return found.replaceChildren();
		if (read.problem) return found.replaceChildren(el('p', { textContent: read.problem }));
		if (read.kind === 'unit') {
			const { unit } = read, open = el('button', { type: 'button', className: 'main', textContent: 'More about it' });
			open.addEventListener('click', () => openUnit(unit));
			return found.replaceChildren(answer(fullName(unit, isRock()), `${span(unit)}. It lasted ${words(Number((unit.from - unit.to).toPrecision(6)))}.`, Facts.KNOWN[unit.id], steps(path(unit))), el('div', { className: 'row' }, open));
		}
		if (read.kind === 'other') { const { name, from, to, what, about } = read.other; return found.replaceChildren(answer(name, `${what}. About ${span({ from, to })}.`, about), ...covered(from, to), seeThen(from, to, null)); }
		if (read.kind === 'range') return found.replaceChildren(answer(`${words(Number((read.from - read.to).toPrecision(6))).replace(/^./, first => first.toUpperCase())}`, read.names ? `From the start of the ${read.names[0]} to the end of the ${read.names[1]}: ${span(read)}.` : `${span(read)}.`, 'If rock from either end is touching, this is how much time is missing between them, at most.'), ...covered(read.from, read.to), seeThen(read.from, read.to, null));
		const { age, error } = read, units = Scale.at(age), unit = units.at(-1), line = UNITS.map(({ from }) => from).filter(from => from < Scale.EARTH).reduce((a, b) => Math.abs(b - age) < Math.abs(a - age) ? b : a), part = (unit.from - age) / (unit.from - unit.to), starting = UNITS.filter(({ from }) => from === line).sort((a, b) => a.rank - b.rank)[0], away = Number(Math.abs(line - age).toPrecision(3));
		const list = error ? Scale.chances(age, error / 2) : [], best = list.length ? [...list].sort((a, b) => b.chance - a.chance)[0] : null, main = best?.unit ?? unit;
		const periods = error ? Scale.chances(age, error / 2, Scale.atRank(2)) : [];
		found.replaceChildren(
			answer(best && best.chance < 0.995 ? `Most likely ${fullName(main, isRock())}` : fullName(main, isRock()), `${write(age)}${error ? ` ± ${Scale.tidy(error < 1 && age < 1 ? error * 1000 : error, 4)}` : ''}, or ${age === 0 ? 'right now' : `${words(age)} ago`}. ${error || age === 0 ? '' : part < 0.05 ? `Right at the start of the ${fullName(unit, isRock())}.` : part > 0.95 ? `Right at the end of the ${fullName(unit, isRock())}.` : `About ${Math.round(part * 100)}% of the way through the ${fullName(unit, isRock())}.`}`,
				`The nearest line is the start of the ${fullName(starting, isRock())}, at ${Scale.baseOf(starting)} Ma, ${away === 0 ? 'which is right here' : `${words(away)} ${line > age ? 'older' : 'younger'}`}.`, steps(path(main))),
			...(list.length > 1 ? [el('h3', { textContent: 'How likely each is' }), chances([...list].sort((a, b) => b.chance - a.chance).slice(0, 8))] : []),
			...(periods.length > 1 && !list.every(({ unit }) => unit.rank <= 2) ? [el('h3', { textContent: 'By period' }), chances([...periods].sort((a, b) => b.chance - a.chance))] : []),
			seeThen(...around(age), age), ...goingOn(age));
	}
	// Which parts of the chart a stretch of time covers, and how much of it each is
	function covered(from, to) {
		const list = Scale.during(from, to, Scale.LEAVES), rank = list.length > 12 ? 2 : 5, units = rank === 2 ? Scale.during(from, to, Scale.atRank(2)) : list;
		return [el('h3', { textContent: 'It covers' }), el('div', { className: 'wide-table' }, table(['Name', 'How much of it', 'Time'], units.sort((a, b) => b.from - a.from).map(unit => { const long = Math.min(from, unit.from) - Math.max(to, unit.to), part = long / (unit.from - unit.to); return [chip(unit), part > 0.995 ? 'All' : part < 0.01 ? 'Under 1%' : `${Math.round(part * 100)}%`, words(Number(long.toPrecision(3)))]; }), [1, 2]))];
	}
	$('find').addEventListener('input', lookUp);
	$('find-error').addEventListener('click', () => { const input = $('find'); input.value = `${input.value.trim()} ± `; input.focus(); lookUp(); });
	for (const input of document.querySelectorAll('input[name="find-unit"]')) input.addEventListener('change', () => { data.findUnit = input.value; lookUp(); });

	// ── Look up: a list of dates ─────────────────
	const DATES_EXAMPLE = 'Orthogneiss, 2513, 6\nArc tuff, 1886, 4\nLate pegmatite, 1794, 5\nPorphyry dyke, 382 ± 3\nAsh in shale, 93.9 ± 0.4\nCoal ash, 65.9 ± 0.3';
	const isNumber = text => /^\d[\d ]*(\.\d+)?$|^\.\d+$/.test(text), toNumber = text => Number(text.replace(/ /g, ''));
	function readLine(line) {
		let cells = line.replace(/\+\/?-/g, '±').split(/[\t;,±]/).map(cell => cell.trim()).filter(Boolean);
		// 1,838 is one number, not two
		for (let i = 0; i < cells.length - 1; i++) if (/(^|\s)[1-4]$/.test(cells[i]) && /^\d{3}(\.\d+)?$/.test(cells[i + 1])) cells.splice(i, 2, cells[i] + cells[i + 1]);
		cells = cells.flatMap(cell => { const [, name, age] = isNumber(cell) ? [] : cell.match(/^(.*\S)\s+(\d+(?:\.\d+)?)$/) ?? []; return age ? [name, age] : [cell]; });
		cells = cells.map(cell => cell.replace(/(\d)\s*(ma|ga|ka)$/i, '$1'));
		const numbers = [];
		while (cells.length && numbers.length < 2 && isNumber(cells.at(-1))) numbers.unshift(toNumber(cells.pop()));
		return numbers.length ? { name: cells.join(', '), age: numbers[0], error: numbers[1] ?? 0 } : null;
	}
	let datesRows = [];
	function readDates() {
		data.dates = $('dates').value;
		keep();
		const size = { ma: 1, ga: 1000, ka: 0.001 }[picked('dates-unit')], sigmas = Number(picked('dates-sigma')), lines = data.dates.split('\n').map(line => line.trim()).filter(Boolean), read = lines.map(readLine);
		// A row of headings at the top is fine
		const missed = lines.filter((line, i) => !read[i] && !(i === 0 && lines.length > 1 && /age|name|sample/i.test(line))), all = read.filter(Boolean).map((one, i) => ({ name: one.name || `Date ${i + 1}`, age: Number((one.age * size).toPrecision(12)), error: one.error * size, sigma: one.error * size / sigmas })), good = all.filter(({ age }) => age <= Scale.EARTH);
		const tooOld = all.length - good.length, many = good.slice(0, 200);
		$('dates-result').hidden = !many.length;
		$('dates-status').textContent = [missed.length ? `Couldn\u2019t read ${missed.length === 1 ? `\u201c${missed[0]}\u201d` : `${missed.length} lines`}. Each line needs an age.` : '', tooOld ? `${tooOld} ${tooOld === 1 ? 'is' : 'are'} older than the Earth. Check the unit.` : '', good.length > 200 ? 'Showing the first 200.' : ''].filter(Boolean).join(' ');
		if (!many.length) return;
		$('dates-drawing').innerHTML = Figures.dates({ dates: many, wide: roomIn('dates-drawing'), isRock: isRock() });
		datesRows = many.map(({ name, age, error, sigma }) => {
			const list = [...Scale.chances(age, sigma)].sort((a, b) => b.chance - a.chance), [best, ...others] = list, period = path(best.unit).find(({ rank }) => rank === 2) ?? path(best.unit).at(-1);
			return { name, age: `${write(age)}`, error: error ? `± ${Scale.tidy(age < 1 ? error * 1000 : error, 4)}` : '', period: fullName(period, isRock()), unit: best.unit, best: fullName(best.unit, isRock()), chance: sigma ? percent(best.chance) : '', others: others.slice(0, 3).map(({ unit, chance }) => `${fullName(unit, isRock())} ${percent(chance)}`).join(', ') };
		});
		$('dates-table').replaceChildren(table(HEADS.filter(head => head !== 'Error'), datesRows.map(row => [row.name, row.error ? row.age.replace(/ (?=\S+$)/, ` ${row.error} `) : row.age, chip(row.unit), row.chance, row.period, row.others]), [1, 3]));
	}
	const HEADS = ['Name', 'Age', 'Error', 'Most likely', 'Chance', 'Period', 'Or'];
	const datesCells = () => [HEADS, ...datesRows.map(({ name, age, error, period, best, chance, others }) => [name, age, error, best, chance, period, others])];
	$('dates').addEventListener('input', readDates);
	for (const [name, key] of [['dates-unit', 'datesUnit'], ['dates-sigma', 'sigma']]) for (const input of document.querySelectorAll(`input[name="${name}"]`)) input.addEventListener('change', () => { data[key] = input.value; readDates(); });
	$('dates-example').addEventListener('click', () => { $('dates').value = DATES_EXAMPLE; check('dates-unit', 'ma'); data.datesUnit = 'ma'; readDates(); });
	$('dates-clear').addEventListener('click', () => { $('dates').value = ''; readDates(); });
	$('dates-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(datesCells().map(row => row.join('\t')).join('\n')); say('Copied. It pastes into a spreadsheet as columns.'); } catch (e) { say('Couldn\u2019t copy. Use Save the table.'); } });
	// A cell that starts like a formula is kept as words
	const csv = rows => new Blob(['\ufeff' + rows.map(row => row.map(cell => { const text = String(cell), safe = /^[=+\-@]/.test(text) ? `'${text}` : text; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; }).join(',')).join('\r\n')], { type: 'text/csv' });
	$('dates-csv').addEventListener('click', () => Files.save(csv(datesCells()), 'dates.csv'));

	// ── Look up: an older chart ──────────────────
	$('older-chart').append(...Scale.CHARTS.map(({ id, name }) => el('option', { value: id, textContent: name })));
	$('older-chart').value = data.olderChart;
	function showOlder() {
		Object.assign(data, { olderChart: $('older-chart').value, olderAge: $('older-age').value });
		keep();
		const read = Scale.read(data.olderAge), result = $('older-result'), index = Scale.CHARTS.findIndex(({ id }) => id === data.olderChart);
		let unit = null;
		if (!read) result.replaceChildren();
		else if (read.kind !== 'age') result.replaceChildren(el('p', { textContent: read.problem ?? 'Type an age, like 100.' }));
		else {
			const made = Scale.convert(data.olderChart, read.age);
			if (!made) result.replaceChildren(el('p', { textContent: `That\u2019s older than the Cambrian on that chart. Precambrian lines are mostly round numbers, so there\u2019s nothing to move.` }));
			else {
				unit = made.unit;
				const now = Scale.at(made.age).at(-1), moved = Number(Math.abs(made.age - read.age).toPrecision(2));
				result.replaceChildren(answer(`About ${write(Number(made.age.toPrecision(made.age < 10 ? 3 : 4)))} now`, `${moved < 0.05 ? 'It barely moves.' : `It moves ${Scale.tidy(moved, 2)} million years ${made.age > read.age ? 'older' : 'younger'}.`} That chart had the ${unit.name} from ${made.was[0]} to ${made.was[1] || 'today'}. It\u2019s now ${span(unit)}, and ${write(Number(made.age.toPrecision(4)))} is in the ${fullName(now, isRock())}.`, steps(path(now))));
			}
		}
		$('older-table').replaceChildren(table(['Start of the', ...Scale.CHARTS.map(({ name }) => name.split(',')[0]), 'Now'], Scale.BASES.map((id, i) => ({ isPicked: get(id) === unit, cells: [get(id).name, ...Scale.CHARTS.map(({ bases }) => String(bases[i])), Scale.baseOf(get(id))] })), [1, 2, 3, 4, 5, 6]));
		for (const row of $('older-table').querySelectorAll('tr')) row.children[index + 1].style.fontWeight = '600';
	}
	$('older-chart').addEventListener('change', showOlder);
	$('older-age').addEventListener('input', showOlder);

	// ── Timelines ────────────────────────────────
	$('timeline-range').append(...options(UNITS.filter(({ rank }) => rank < 3), 'All of time'));
	$('timeline-range').firstChild.after(el('option', { value: 'custom', textContent: 'Where I moved it to', hidden: true }));
	$('lanes').append(...History.LANES.map(({ id, name }) => el('label', {}, el('input', { type: 'checkbox', name: 'lane', value: id, checked: data.lanes.includes(id) }), el('span', { textContent: name }))));
	$('lanes').addEventListener('change', () => { data.lanes = [...document.querySelectorAll('input[name="lane"]:checked')].map(({ value }) => value); keep(); drawTimeline(); });
	const LEAST = 0.02;  // the closest it zooms in, in millions of years
	function setWindow(from, to) {
		const long = Math.min(Scale.EARTH, Math.max(LEAST, from - to)), end = Math.min(Scale.EARTH - long, Math.max(0, from - to < LEAST ? (from + to - LEAST) / 2 : to));
		Object.assign(data, { from: end + long, to: end });
		keep();
		drawTimeline();
	}
	function drawTimeline() {
		const { from, to, cursor } = data, same = from === Scale.EARTH && to === 0 ? '' : UNITS.find(unit => unit.rank < 3 && unit.from === from && unit.to === to)?.id ?? 'custom';
		$('timeline-range').value = same;
		$('timeline-out').disabled = from - to >= Scale.EARTH;
		$('timeline-in').disabled = from - to <= LEAST * 1.001;
		$('timeline-older').disabled = from >= Scale.EARTH;
		$('timeline-younger').disabled = to <= 0;
		$('timeline').innerHTML = Figures.timeline({ from, to, lanes: History.LANES.filter(({ id }) => data.lanes.includes(id)), wide: roomIn('timeline'), isRock: isRock(), cursor });
	}
	function showThen() {
		const { cursor } = data;
		$('then').replaceChildren(...(cursor === null ? [] : [answer(`${write(cursor)}`, steps(Scale.at(cursor))), ...goingOn(cursor)]));
	}
	const setCursor = age => { data.cursor = Number(Math.min(Scale.EARTH, Math.max(0, age)).toPrecision(5)); keep(); drawTimeline(); showThen(); };
	// To about a pixel: more would be made up
	const toPixel = age => { const step = 10 ** Math.floor(Math.log10((data.from - data.to) / 150)); return Number((Math.round(age / step) * step).toPrecision(6)); };
	$('timeline-range').addEventListener('change', () => { const unit = get($('timeline-range').value); const from = unit?.from ?? Scale.EARTH, to = unit?.to ?? 0; if (data.cursor > from || data.cursor < to) data.cursor = null; setWindow(from, to); showThen(); });
	const zoom = (times, middle = data.cursor !== null && data.cursor <= data.from && data.cursor >= data.to ? data.cursor : (data.from + data.to) / 2) => setWindow(middle + (data.from - middle) * times, middle - (middle - data.to) * times);
	const slide = part => { const by = (data.from - data.to) * part; setWindow(data.from + by, data.to + by); };
	$('timeline-in').addEventListener('click', () => zoom(0.5));
	$('timeline-out').addEventListener('click', () => zoom(2));
	$('timeline-older').addEventListener('click', () => slide(0.4));
	$('timeline-younger').addEventListener('click', () => slide(-0.4));
	function showOnTimeline(unit) {
		if ($('unit').open) $('unit').close();
		Object.assign(data, { from: unit.from, to: unit.to, cursor: null });
		keep();
		goTo('view', 'timelines');
		showThen();
		$('view-timelines').scrollIntoView();
	}

	// Drag, pinch and tap. Up and down is left to the page, so it still scrolls
	const fingers = new Map();
	let start = null, hasMoved = false, isWaiting = false;
	const ageAt = (x, { from, to } = data) => { const box = $('timeline').getBoundingClientRect(); return from - (x - box.left - 6) / (box.width - 12) * (from - to); };
	const hold = () => { const xs = [...fingers.values()]; start = { from: data.from, to: data.to, xs, ages: xs.map(x => ageAt(x)) }; };
	$('timeline').addEventListener('pointerdown', e => { if (e.button) return; if (!fingers.size) hasMoved = false; fingers.set(e.pointerId, e.clientX); hold(); });
	addEventListener('pointermove', e => {
		if (!fingers.has(e.pointerId)) return;
		fingers.set(e.pointerId, e.clientX);
		const xs = [...fingers.values()], wide = $('timeline').clientWidth - 12, left = $('timeline').getBoundingClientRect().left + 6;
		if (!hasMoved && xs.length === 1 && Math.abs(xs[0] - start.xs[0]) < 7) return;
		hasMoved = true;
		if (isWaiting) return;
		isWaiting = true;
		requestAnimationFrame(() => {
			isWaiting = false;
			if (!start || xs.length !== start.xs.length) return;
			if (xs.length === 1) { const by = (xs[0] - start.xs[0]) / wide * (start.from - start.to); return setWindow(start.from + by, start.to + by); }
			const [a, b] = start.ages, apart = xs[1] - xs[0];
			if (Math.abs(apart) < 12 || Math.sign(apart) !== Math.sign(start.xs[1] - start.xs[0])) return;
			const each = (a - b) / apart, from = a + (xs[0] - left) * each;  // years to a pixel
			setWindow(Math.min(Scale.EARTH, from), Math.max(0, from - wide * each));
		});
	});
	const letGo = e => { if (!fingers.delete(e.pointerId)) return; if (fingers.size) hold(); else start = null; };
	addEventListener('pointerup', letGo);
	addEventListener('pointercancel', letGo);
	$('timeline').addEventListener('click', e => {
		if (hasMoved) return;
		const at = e.target.closest('[data-at]')?.dataset.at;
		setCursor(at !== undefined ? Number(at) : toPixel(ageAt(e.clientX)));
	});
	$('timeline').addEventListener('wheel', e => {  // a trackpad's pinch, or the wheel with Ctrl. Without it, the page scrolls
		if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.008), ageAt(e.clientX)); }
		else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); slide(-e.deltaX / $('timeline').clientWidth); }
	}, { passive: false });
	$('timeline').addEventListener('keydown', e => {
		const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key], by = { '+': 0.5, '=': 0.5, '-': 2 }[e.key];
		if (!step && !by) return;
		e.preventDefault();
		if (by) return zoom(by);
		const long = data.from - data.to, at = Math.min(Scale.EARTH, Math.max(0, (data.cursor ?? (data.from + data.to) / 2) + step * long / 50));
		if (at > data.from || at < data.to) slide(step * 0.5);
		setCursor(toPixel(at));
	});

	// ── Practice ─────────────────────────────────
	$('levels').append(...Quiz.LEVELS.map(({ id, name }) => el('label', {}, el('input', { type: 'radio', name: 'level', value: id, checked: id === data.level }), el('span', { textContent: name }))));
	$('levels').addEventListener('change', () => { data.level = picked('level'); keep(); ask(); });
	let lastAsked = '';
	function ask(isNext = false) {
		const { ask: words, colour, choices } = Quiz.make(data.level, lastAsked), replies = el('div', { className: 'replies' }), title = el('h2', { textContent: words, tabIndex: -1 }), after = el('div', { ariaLive: 'polite' });
		lastAsked = words;
		title.style.outline = 'none';
		for (const choice of choices) {
			const button = el('button', { type: 'button', textContent: choice.text });
			button.addEventListener('click', () => {
				data.asked++;
				if (choice.isRight) data.right++;
				keep();
				[...replies.children].forEach((other, i) => { other.disabled = true; if (choices[i].isRight) other.classList.add('right'); });
				if (!choice.isRight) button.classList.add('wrong');
				const next = el('button', { type: 'button', className: 'main', textContent: 'Next' }), right = choices.find(({ isRight }) => isRight);
				next.addEventListener('click', () => ask(true));
				after.replaceChildren(answer(choice.isRight ? 'Yes' : `No, it\u2019s ${/^\d/.test(right.text) ? '' : 'the '}${right.text}`, choice.why, !choice.isRight && right.why !== choice.why && !choice.why.includes(right.why) ? right.why : null), el('div', { className: 'row' }, next), el('p', { className: 'muted', textContent: `${data.right} right out of ${data.asked}` }));
				next.focus();
			});
			replies.append(button);
		}
		const swatch = colour ? el('div', { className: 'colour-asked', role: 'img', ariaLabel: `The colour ${colour}` }) : null;
		if (swatch) swatch.style.setProperty('--unit', colour);
		$('question').replaceChildren(title, ...(swatch ? [swatch] : []), replies, after);
		if (isNext) title.focus();
	}

	// ── How long is it? ──────────────────────────
	const MONTHS = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]];
	const amount = (value, one, many = `${one}s`) => { const text = Scale.tidy(value, value >= 100 ? 3 : 2); return `${text} ${text === '1' ? one : many}`; };
	const toGo = seconds => seconds < 1 ? `${Scale.tidy(seconds, 1)} of a second` : seconds < 60 ? amount(seconds, 'second') : seconds < 3600 ? amount(seconds / 60, 'minute') : amount(seconds / 3600, 'hour');
	const longs = metres => metres >= 1000 ? amount(metres / 1000, 'km', 'km') : metres >= 1 ? amount(metres, 'm', 'm') : metres >= 0.01 ? amount(metres * 100, 'cm', 'cm') : metres >= 0.0001 ? amount(metres * 1000, 'mm', 'mm') : 'a hair\u2019s width or less';
	const THINGS = [
		{ id: 'year', name: 'One year, starting January 1', at(part) {
			const seconds = part * 365 * 86400;
			if (seconds < 86400) return `December 31, ${toGo(seconds)} before midnight`;
			let day = Math.min(364, Math.floor((1 - part) * 365)), month = 0;
			while (day >= MONTHS[month][1]) day -= MONTHS[month++][1];
			return `${MONTHS[month][0]} ${day + 1}`;
		} },
		{ id: 'day', name: 'One day, midnight to midnight', at(part) { const seconds = part * 86400; if (seconds < 60) return `${toGo(seconds)} before midnight`; const into = Math.floor((86400 - seconds) / 60), hour = Math.floor(into / 60); return `${hour % 12 || 12}:${String(into % 60).padStart(2, '0')} ${hour < 12 ? 'a.m.' : 'p.m.'}`; } },
		{ id: 'drive', name: 'A drive across Saskatchewan, 650 km', at: part => `${longs(part * 650000)} before the end` },
		{ id: 'arms', name: 'Your arms, stretched out: 1.8 m', at: part => `${longs(part * 1.8)} from your fingertip` },
		{ id: 'field', name: 'A football field, 110 yards', at: part => { const yards = part * 110; return yards >= 1 ? `${amount(yards, 'yard')} from the goal line` : `${amount(yards * 36, 'inch', 'inches')} from the goal line`; } },
		{ id: 'book', name: 'A 1,000-page book', at: part => { const pages = part * 1000; return pages >= 1 ? `page ${Math.max(1, Math.round(1000 - pages))}` : `the last ${amount(pages * 40, 'line')} of the last page`; } },
	];
	$('size-thing').append(...THINGS.map(({ id, name }) => el('option', { value: id, textContent: name })));
	$('size-thing').value = data.thing;
	const MARKS = ['Life', 'Oxygen builds up in the air', 'Animals everywhere', 'Plants on land', 'The Siberian eruptions', 'The asteroid', 'Us', 'The last ice at its biggest'];
	function showSize() {
		Object.assign(data, { thing: $('size-thing').value, sizeAge: $('size-age').value });
		keep();
		const thing = THINGS.find(({ id }) => id === data.thing), where = age => thing.at(age / Scale.EARTH).replace(/^./, first => first.toUpperCase()), read = Scale.read(data.sizeAge), events = History.LANES[0].items;
		const age = read?.age ?? read?.from ?? read?.unit?.from ?? read?.other?.from, name = read?.unit ? `The start of the ${fullName(read.unit)}` : read?.other ? `The start of the ${read.other.name}` : age === undefined ? '' : write(age);
		$('size-answer').replaceChildren(...(!read ? [] : read.problem ? [read.problem] : [`${name}: `, el('b', { textContent: where(age) }), '.']));
		$('size-table').replaceChildren(table(['What', 'Where'], [...MARKS.map(mark => events.find(({ name }) => name === mark)), { name: 'The first writing', from: 0.0053 }, { name: 'A hundred years ago', from: 0.0001 }].map(({ name, from }) => [el('div', {}, name, el('span', { className: 'muted', textContent: write(from) })), where(from)])));
	}
	$('size-thing').addEventListener('change', showSize);
	$('size-age').addEventListener('input', showSize);

	// ── Golden spikes ────────────────────────────
	const SPIKES = [...Spikes.LIST].sort((a, b) => a.unit.from - b.unit.from);
	function showSpikes() {
		const one = Spikes.find(data.spike), i = SPIKES.indexOf(one), starts = Scale.UNITS.filter(({ from }) => from === one.unit.from).sort((a, b) => a.rank - b.rank);
		$('map').innerHTML = Figures.map({ place: data.map, picked: one.id });
		$('spike').replaceChildren(answer(one.place, `Marks the start of the ${fullName(one.unit, isRock())}, at ${Scale.baseOf(one.unit)} Ma. Agreed on in ${one.year}.`, `What marks it: ${lower(one.sign)}.`, steps(starts)));
		$('spike-older').disabled = i === SPIKES.length - 1;
		$('spike-younger').disabled = i === 0;
	}
	const isInEurope = ({ lon, lat }) => lon > -12 && lon < 20 && lat > 35 && lat < 60;
	const pickSpike = id => { data.spike = id; if (data.map === 'europe' && !isInEurope(Spikes.find(id))) { data.map = 'world'; check('map', 'world'); } keep(); showSpikes(); };
	$('map').addEventListener('click', e => {
		// The nearest one to the tap, so small dots aren't hard to hit
		const svg = $('map').firstElementChild, box = svg.getBoundingClientRect(), dots = [...svg.querySelectorAll('.spike-dot')].map(dot => { const { left, top, width, height } = dot.getBoundingClientRect(); return { id: dot.dataset.spike, away: Math.hypot(left + width / 2 - e.clientX, top + height / 2 - e.clientY), isIn: left < box.right && left + width > box.left && top < box.bottom && top + height > box.top }; }).filter(({ isIn, away }) => isIn && away < 24).sort((a, b) => a.away - b.away);
		if (dots.length) { const same = dots.filter(({ away }) => away - dots[0].away < 2).map(({ id }) => id), now = same.indexOf(data.spike); pickSpike(same[(now + 1) % same.length]); }  // tapping again goes through any at the same spot
	});
	for (const input of document.querySelectorAll('input[name="map"]')) input.addEventListener('change', () => { data.map = input.value; if (data.map === 'europe' && !isInEurope(Spikes.find(data.spike))) data.spike = SPIKES.find(isInEurope).id; keep(); showSpikes(); });
	$('spike-older').addEventListener('click', () => pickSpike(SPIKES[SPIKES.findIndex(({ id }) => id === data.spike) + 1].id));
	$('spike-younger').addEventListener('click', () => pickSpike(SPIKES[SPIKES.findIndex(({ id }) => id === data.spike) - 1].id));

	// ── Names ────────────────────────────────────
	$('memory').append(...Facts.MEMORY.flatMap(([title, ids, aid]) => [el('h2', { textContent: title }), el('p', { className: 'memory-aid', textContent: aid }), steps(ids.map(get))]));
	$('other-names').append(table(['Name', 'What it is'], [...Facts.OTHER_NAMES].sort((a, b) => a.name.localeCompare(b.name, 'en')).map(({ name, from, to, what, about }) => [el('div', {}, el('b', { textContent: name }), el('span', { className: 'muted number', textContent: span({ from, to }) })), `${what}. ${about}`])));

	// ── Saving ───────────────────────────────────
	const NAMES = { chart: () => `timescale${data.root ? `-${data.root}` : ''}`, 'dates-drawing': () => 'dates', timeline: () => 'timelines' };
	const MOST = 16e6;  // an iPhone draws nothing on a canvas bigger than this
	for (const button of document.querySelectorAll('[data-save]')) button.addEventListener('click', async () => {
		const { save, kind } = button.dataset, { wide, tall, svg } = Figures.paper($(save).firstElementChild.outerHTML), name = NAMES[save](), blob = new Blob([svg], { type: 'image/svg+xml' });
		if (kind === 'svg') return Files.save(blob, `${name}.svg`);
		const times = Math.min(3, Math.sqrt(MOST / (wide * tall)), 16000 / tall);
		if (times < 1) return say('That\u2019s too long for a PNG. Press Shorter, or save it as SVG.');
		const picture = new Image(), address = URL.createObjectURL(blob);
		try {
			await new Promise((done, failed) => { picture.onload = done; picture.onerror = failed; picture.src = address; });
			const canvas = el('canvas', { width: Math.floor(wide * times), height: Math.floor(tall * times) });
			canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
			const made = await new Promise(done => canvas.toBlob(done, 'image/png'));
			if (!made) throw new Error('empty');
			Files.save(made, `${name}.png`);
		} catch (e) { say('Couldn\u2019t make the picture here. Save as SVG works too.'); }
		URL.revokeObjectURL(address);
	});
	$('save-table').addEventListener('click', () => Files.save(csv([['Name', 'Rock name', 'Rank', 'Part of', 'Start, Ma', 'Error, Ma', 'End, Ma', 'Approximate', 'Golden spike', 'Colour', 'Chart'], ...[...UNITS].sort((a, b) => a.from - b.from || b.rank - a.rank).map(unit => [fullName(unit), fullName(unit, true), rankName(unit), unit.parent ? fullName(get(unit.parent)) : '', unit.base, unit.error ? unit.errorText : '', unit.to, unit.rough ? 'yes' : '', unit.spike === 2 ? 'yes' : '', unit.colour, `ICS ${ChartData.VERSION}`])]), 'timescale.csv'));

	// ── Start ────────────────────────────────────
	$('chart-version').textContent = ChartData.VERSION;
	$('find').value = data.find;
	$('dates').value = data.dates;
	$('older-age').value = data.olderAge;
	$('size-age').value = data.sizeAge;
	check('find-unit', data.findUnit);
	check('dates-unit', data.datesUnit);
	check('dates-sigma', data.sigma);
	check('map', data.map);
	for (const input of document.querySelectorAll('input[name="wording"]')) input.addEventListener('change', () => { lookUp(); showOlder(); showSpikes(); showThen(); });
	lookUp();
	showOlder();
	showThen();
	ask();
	showSize();
	showSpikes();
	showView();
	// A link that asks for something
	const asked = new URLSearchParams(location.search), wanted = asked.get('unit') && Scale.read(asked.get('unit').replace(/-/g, ' '));
	if (asked.get('at')) { $('find').value = asked.get('at'); goTo('look', 'one'); goTo('view', 'look'); lookUp(); }
	else if (wanted?.kind === 'unit') openUnit(wanted.unit);
	else if (wanted?.kind === 'other') { $('find').value = wanted.other.name; goTo('look', 'one'); goTo('view', 'look'); lookUp(); }
})();
