// The drawings, as SVG. Nothing here touches the page. Needs learn-parts.js (Draw), scale.js, history.js and spikes.js.
//   chart      the timescale as blocks         timeline   lanes of what was going on, to scale
//   dates      dates with their errors         map        the golden spikes
//   paper      the same drawing with plain colours in place of the page's, to save as a picture
// Each takes wide, the room there is in pixels, so words are always a readable size.
const Figures = (function () {
	const { safe, clamp, steps } = Draw;
	const DARK = '#1c1914', GOLD = '#c98a00';
	const light = colour => { const [r, g, b] = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
	const inkOn = colour => light(colour) > 0.18 ? DARK : '#ffffff';  // whichever is easier to read on it
	const n = value => Number(value.toFixed(1));
	const long = (words, size = 12) => String(words).length * size * 0.56;  // about how wide words come out
	const text = (x, y, words, { size = 12, anchor = 'middle', bold = false, fill = 'var(--text)', turn = false } = {}) => `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="${anchor}"${bold ? ' font-weight="600"' : ''} fill="${fill}"${turn ? ` transform="rotate(-90 ${n(x)} ${n(y)})"` : ''} dominant-baseline="central">${safe(words)}</text>`;
	const box = (x, y, wide, tall, fill, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, wide))}" height="${n(Math.max(0, tall))}" fill="${fill}" ${more}/>`;
	const rule = (x1, y1, x2, y2, stroke = 'var(--rule)', more = '') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" ${more}/>`;
	const svg = (wide, tall, label, inside, more = '') => `<svg viewBox="0 0 ${n(wide)} ${n(tall)}" width="${n(wide)}" height="${n(tall)}" role="group" aria-label="${safe(label)}" ${more}>${inside}</svg>`;
	const spike = (x, y) => `<path d="M${n(x)} ${n(y - 5)}l4 5-4 5-4-5z" fill="${GOLD}"/>`;

	// Words in a block: across if they fit, on their side if that fits better, smaller if they must be, or left out
	function label(unit, isRock, x, y, wide, tall, most = 13) {
		const fill = inkOn(unit.colour), names = [...new Set([Scale.fullName(unit, isRock), Scale.nameOf(unit, isRock), Scale.shortName(unit, isRock)])].filter(name => name !== `Cambrian ${unit.name}`).flatMap(name => name.endsWith('proterozoic') ? [name, name.replace('proterozoic', 'prot.')] : [name]);
		let best = null;
		for (const turn of [false, true]) for (const name of names) {
			const [along, across] = turn ? [tall, wide] : [wide, tall], size = Math.min(most, (along - 5) / (name.length * 0.56), across - 1);
			if (size >= 10 && (!best || size > best.size + 0.5)) best = { name, size, turn };
		}
		return best ? text(x + wide / 2, y + tall / 2, best.name, { size: best.size, fill, turn: best.turn }) : '';
	}

	// ── To scale ──
	// At its longest, the smallest block is a full row, like the ones in the even chart. The Quaternary's ages are thousands
	// of times shorter than the rest (they'd need a chart kilometres long), so unless it's what's being shown, its rows
	// are made even, and it's marked. halved is how many times to halve that. Halved, all of it is to scale
	const ROW = 26, SCREEN = 660, RECENT = Scale.get('quaternary');
	const isIn = (root, unit) => !root || Scale.path(unit).includes(root);
	const smallest = (root, deep) => Scale.UNITS.filter(unit => isIn(root, unit) && unit.rank <= deep && !unit.children.some(({ rank }) => rank <= deep));
	function lengthFor({ root = null, deep = 5, halved = 0 }) {
		const all = smallest(root, deep), hasRecent = root !== RECENT && isIn(root, RECENT) && all.length > 1, list = hasRecent ? all.filter(unit => !isIn(RECENT, unit)) : all, recent = all.length - list.length;
		const from = root ? root.from : Scale.EARTH, to = root ? root.to : 0, full = ROW / Math.min(...list.map(unit => unit.from - unit.to)), whole = Math.max(SCREEN, full * (from - to)), most = Math.ceil(Math.log2(whole / SCREEN)), times = Math.min(halved, most);
		const isMagnified = hasRecent && times === 0, tall = Math.max(SCREEN, whole / 2 ** times), each = isMagnified ? Math.max(full, SCREEN / (from - to)) : tall / (from - to);  // each: pixels to a million years
		return { each, isMagnified, recent: isMagnified ? recent * ROW : 0, halved: times, most, tall: isMagnified ? recent * ROW + (from - RECENT.from) * each : tall };
	}
	// A long block has its name every so often, so there's always one in sight
	const REPEAT = 420;
	const labels = (unit, isRock, x, y, wide, tall) => { const many = Math.max(1, Math.floor(tall / REPEAT)); return Array.from({ length: many }, (_, i) => label(unit, isRock, x, y + tall * i / many, wide, tall / many)).join(''); };

	// root: the unit to show, or null for all of time. deep: the last rank to show. isEven: every row the same height, or true to scale.
	// halved: how much shorter than its longest, when it's to scale
	function chart({ root = null, deep = 5, isEven = true, isRock = false, wide = 600, picked = '', halved = 0 }) {
		const size = lengthFor({ root, deep, halved }), isMagnified = !isEven && size.isMagnified, units = Scale.UNITS.filter(unit => unit.rank <= deep && isIn(root, unit)), kids = unit => unit.children.filter(({ rank }) => rank <= deep), leaves = units.filter(unit => !kids(unit).length).sort((a, b) => a.from - b.from);
		const isNarrow = wide < 560, ranks = [...new Set(units.map(({ rank }) => rank))].sort(), last = ranks.at(-1), ages = isNarrow ? 66 : 128, top = isMagnified ? 38 : 16, room = wide - ages;
		// Where each column starts. The last one takes what's left
		const widths = { 0: isNarrow ? 22 : 30, 1: isNarrow ? 22 : 30, 2: isNarrow ? 18 : 26, 3: isNarrow ? 16 : 24, 4: isNarrow ? 80 : 150 }, starts = {};
		let x = 0;
		for (const rank of ranks) { starts[rank] = x; x += rank === ranks[0] && ranks.length > 1 ? Math.min(widths[rank], 30) : widths[rank] ?? 0; }
		const endOf = unit => { const next = kids(unit).map(({ rank }) => rank); return next.length ? starts[Math.min(...next)] : room; };
		const from = root ? root.from : Scale.EARTH, to = root ? root.to : 0, high = isEven ? clamp(420 / leaves.length, ROW, 60) : ROW, tall = isEven ? high * leaves.length : size.tall;
		const at = age => { if (isMagnified && age > RECENT.from) return top + size.recent + (age - RECENT.from) * size.each; if (!isEven && !isMagnified) return top + (age - to) * size.each; const i = leaves.findIndex(leaf => age <= leaf.from); const leaf = leaves[Math.max(0, i)]; return top + (Math.max(0, i) + (age - leaf.to) / (leaf.from - leaf.to)) * high; };
		const blocks = units.sort((a, b) => a.rank - b.rank).map(unit => { const left = starts[unit.rank], y = at(unit.to), w = endOf(unit) - left, h = at(unit.from) - y; return `<g class="block${unit.id === picked ? ' picked' : ''}" data-unit="${unit.id}" role="button" tabindex="0" aria-label="${safe(`${Scale.fullName(unit, isRock)}, ${Scale.rankName(unit, isRock)}, ${Scale.span(unit)}`)}">${box(left, y, w, h, unit.colour, h < 3 ? '' : 'stroke="#3b352b" stroke-width="0.6"')}${labels(unit, isRock, left, y, w, h)}</g>`; }).join('');
		// The ages, the most important lines first, and none on top of another
		const lines = [...new Map([...units].sort((a, b) => b.rank - a.rank).map(unit => [unit.from, unit])).values()].map(unit => ({ y: at(unit.from), unit, rank: Math.min(...units.filter(other => other.from === unit.from).map(({ rank }) => rank)) })).sort((a, b) => a.rank - b.rank || a.y - b.y), shown = [{ y: at(to) }];
		const marks = lines.filter(({ y }) => shown.every(other => Math.abs(other.y - y) >= 14) && shown.push({ y })).map(({ y, unit }) => rule(room, y, room + 5, y, 'var(--text)') + (unit.spike === 2 ? spike(room + 12, y) : '') + text(room + 20, y, isNarrow ? Scale.baseOf(unit).split(' ')[0] : Scale.baseOf(unit), { size: isNarrow ? 11 : 12, anchor: 'start' })).join('');
		// To scale, round ages fill the long gaps
		const between = isEven ? '' : steps(from - (from - to) * 0.999, from, Math.max(1, Math.round(tall / 260))).filter(age => age > (isMagnified ? RECENT.from : to) && age < from).map(age => ({ age, y: at(age) })).filter(({ y }) => shown.every(other => Math.abs(other.y - y) >= 40)).map(({ age, y }) => rule(room, y, room + 3, y, 'var(--text-muted)') + text(room + 20, y, Scale.commas(String(age)), { size: 11, anchor: 'start', fill: 'var(--text-muted)' })).join('');
		const magnified = isMagnified ? text(0, 12, 'Quaternary: magnified, not to scale', { size: 12, anchor: 'start', fill: 'var(--text-muted)' }) + rule(0, at(RECENT.from), room, at(RECENT.from), DARK, 'stroke-width="2.5" stroke-dasharray="7 5"') : '';
		const youngest = Scale.UNITS.find(unit => unit.from === to);
		return svg(wide, tall + top + 14, `The timescale${root ? `, ${Scale.fullName(root, isRock)}` : ''}, youngest at the top`, blocks + rule(room, top, room + 5, top, 'var(--text)') + (youngest?.spike === 2 ? spike(room + 12, top) : '') + text(room + 20, top, youngest ? isNarrow ? Scale.baseOf(youngest).split(' ')[0] : Scale.baseOf(youngest) : 'Today', { size: isNarrow ? 11 : 12, anchor: 'start' }) + marks + between + magnified);
	}

	// ── A time scale lying down: the names in two rows, and the ages under them ──
	const EDGE = 6;
	const across = (from, to, wide) => age => EDGE + (from - age) / (from - to) * (wide - EDGE * 2);
	const sizeOf = from => from <= 1 ? { times: 1000, unit: 'ka' } : { times: 1, unit: 'Ma' };
	function bands({ from, to, wide, isRock = false, y = 0 }) {
		const span = from - to, X = across(from, to, wide), rows = span > 1200 ? [0, 1] : span > 130 ? [1, 2] : span > 30 ? [2, 4] : [4, 5], high = 24;
		const blocks = rows.map((rank, row) => Scale.atRank(rank).filter(unit => unit.from > to && unit.to < from).map(unit => {
			const left = X(Math.min(unit.from, from)), right = X(Math.max(unit.to, to)), w = right - left, names = [Scale.fullName(unit, isRock), Scale.shortName(unit, isRock)], name = names.find(name => long(name, 11.5) <= w - 4) ?? (w > 26 ? `${names[0].slice(0, Math.floor((w - 6) / 6.6) - 1)}.` : '');
			return `<g class="block" data-unit="${unit.id}">${box(left, y + row * high, w, high, unit.colour, 'stroke="#3b352b" stroke-width="0.6"')}<title>${safe(`${Scale.fullName(unit, isRock)}, ${Scale.span(unit)}`)}</title>${name ? text(left + w / 2, y + row * high + high / 2, name, { size: 11.5, fill: inkOn(unit.colour) }) : ''}</g>`;
		}).join('')).join('');
		const { times, unit } = sizeOf(from), ticks = steps(to * times, from * times, wide < 560 ? 4 : 8), under = y + high * 2;
		return { X, tall: high * 2 + 24, drawn: blocks + ticks.map(tick => { const x = X(tick / times); return rule(x, under, x, under + 5, 'var(--text)') + text(clamp(x, 18, wide - 22), under + 14, Scale.commas(String(tick)), { size: 11 }); }).join(''), ticks: ticks.map(tick => X(tick / times)), unit };
	}

	// Things side by side in as few rows as they fit in, each with its name on it or beside it
	function pack(items, { X, from, to, wide, y, high = 20 }) {
		const ends = [], drawn = items.filter(item => item.to === undefined ? item.from <= from && item.from >= to : item.from >= to && item.to <= from).map(item => {
			const isMoment = item.to === undefined; let { name } = item;
			const left = X(Math.min(item.from, from)), right = isMoment ? left : Math.max(left + 3, X(Math.max(item.to, to))), before = left - 16, after = wide - right - 16, most = Math.floor(Math.max(before, after) / 6.9);
			if ((isMoment || long(name) + 8 > right - left) && name.length > most) name = `${name.slice(0, most - 1).trim()}\u2026`;  // no room on either side for all of it
			const size = long(name) + 8;
			const place = !isMoment && size <= right - left ? 'on' : right + size + 4 < wide ? 'after' : 'before';
			const reach = place === 'on' ? [left, right] : place === 'after' ? [left - 5, right + size + 6] : [left - size - 6, right + 5];
			let row = ends.findIndex(taken => taken.every(([a, b]) => reach[1] < a || reach[0] > b));
			if (row < 0) { row = ends.length; ends.push([]); }
			ends[row].push(reach);
			const middle = y + row * high + high / 2, words = place === 'on' ? text((left + right) / 2, middle, name, { fill: 'var(--bar-ink)' }) : place === 'after' ? text(right + (isMoment ? 9 : 6), middle, name, { anchor: 'start' }) : text(left - (isMoment ? 9 : 6), middle, name, { anchor: 'end' });
			return `<g class="item" data-at="${item.to === undefined ? item.from : (Math.min(item.from, from) + Math.max(item.to, to)) / 2}" data-item="${safe(item.name)}"><title>${safe(item.name)}</title>${isMoment ? `<circle cx="${n(left)}" cy="${n(middle)}" r="4.5" fill="var(--brand)"/>` : box(left, middle - 7.5, right - left, 15, 'var(--bar)', 'rx="4"')}${words}</g>`;
		}).join('');
		return { drawn, tall: ends.length * high };
	}

	function curve({ curve: { unit, low, high, value, range } }, { X, from, to, wide, y, tall = 84 }) {
		const rows = History.CLIMATE.filter(([end, start]) => start > to && end < from);
		if (!rows.length) return { drawn: text(EDGE, y + 10, `Known back to about ${Scale.commas(String(Math.round(History.CLIMATE.at(-1)[1])))} Ma`, { anchor: 'start', fill: 'var(--text-muted)' }), tall: 22 };
		const Y = amount => y + tall - 6 - (clamp(amount, low, high) - low) / (high - low) * (tall - 12), whole = History.CLIMATE.map(row => [X((row[0] + row[1]) / 2), row]), points = list => list.map(([a, b]) => `${n(a)} ${n(b)}`).join('L');
		const marks = steps(low, high, 3).filter(mark => mark > low);
		return { drawn: `<g clip-path="url(#window)">${marks.map(mark => rule(0, Y(mark), wide, Y(mark))).join('')}${range ? `<path d="M${points([...whole.map(([x, row]) => [x, Y(range(row)[1])]), ...[...whole].reverse().map(([x, row]) => [x, Y(range(row)[0])])])}Z" fill="var(--bar)" opacity="0.6"/>` : ''}<path d="M${points(whole.map(([x, row]) => [x, Y(value(row))]))}" fill="none" stroke="var(--brand)" stroke-width="2.4" stroke-linejoin="round"/></g>${marks.map(mark => text(EDGE, Y(mark) - 7, `${Scale.commas(String(mark))} ${unit}`, { size: 11, anchor: 'start', fill: 'var(--text-muted)' })).join('')}`, tall };
	}

	function flips({ X, from, to, wide, y }) {
		const ends = [0, ...History.FLIPS], oldest = History.FLIPS.at(-1), high = 20;
		if (to > oldest) return { drawn: text(EDGE, y + 10, `Mapped here back to ${n(oldest)} Ma`, { anchor: 'start', fill: 'var(--text-muted)' }), tall: 22 };
		const left = X(Math.min(from, oldest)), drawn = box(left, y, X(to) - left, high, '#ffffff', 'stroke="#3b352b" stroke-width="0.8"') + ends.slice(0, -1).map((end, i) => i % 2 || History.FLIPS[i] < to || end > from ? '' : box(X(Math.min(from, History.FLIPS[i])), y, X(Math.max(to, end)) - X(Math.min(from, History.FLIPS[i])), high, '#1c1914')).join('');
		const names = from - to > 30 ? [] : History.CHRONS.map(([name, start], i) => [name, start, History.CHRONS[i + 1]?.[1] ?? 121.4]).filter(([, start, end]) => start < from && end > to);
		return { drawn: `<g class="item" data-item="magnetism">${drawn}</g>` + names.map(([name, start, end]) => { const a = X(Math.min(from, end)), b = X(Math.max(to, start)); return b - a > long(name, 11) ? text((a + b) / 2, y + high + 9, name, { size: 11 }) : ''; }).join(''), tall: names.length ? high + 18 : high + 4 };
	}

	function timeline({ from, to, lanes, wide = 600, isRock = false, cursor = null }) {
		const { X, tall: head, drawn: scale, ticks } = bands({ from, to, wide, isRock, y: 22 });
		let y = 22 + head + 6;
		const parts = lanes.map(lane => {
			const title = text(EDGE, y + 10, lane.name, { anchor: 'start', bold: true, size: 13 }), place = { X, from, to, wide, y: y + 22 }, made = lane.items ? pack(lane.items, place) : lane.curve ? curve(lane, place) : flips(place);
			const empty = !made.drawn ? text(EDGE, y + 30, 'Nothing here at this time', { anchor: 'start', fill: 'var(--text-muted)' }) : '', drawn = rule(0, y - 3, wide, y - 3) + title + made.drawn + empty;
			y += 22 + Math.max(made.tall, 18) + 12;
			return drawn;
		}).join('');
		const isIn = cursor !== null && cursor <= from && cursor >= to, x = isIn ? X(cursor) : 0, name = isIn ? Scale.write(cursor) : '', half = long(name, 12) / 2 + 8;
		return svg(wide, y, `Timelines, from ${Scale.write(from)} to ${Scale.write(to)}`, `<clipPath id="window"><rect x="0" y="0" width="${n(wide)}" height="${n(y)}"/></clipPath>${ticks.map(tick => rule(tick, 22 + head, tick, y)).join('')}${parts}${scale}${isIn ? rule(x, 20, x, y, 'var(--text)', 'stroke-width="1.6"') + box(clamp(x - half, 0, wide - half * 2), 0, half * 2, 20, 'var(--text)', 'rx="6"') + text(clamp(x, half, wide - half), 10, name, { fill: 'var(--bg)', bold: true }) : ''}`);
	}

	// dates: [{ name, age, sigma }]. The bars are two sigma
	function dates({ dates: list, wide = 600, isRock = false }) {
		const low = Math.min(...list.map(({ age, sigma }) => age - sigma * 2)), high = Math.max(...list.map(({ age, sigma }) => age + sigma * 2)), spare = Math.max((high - low) * 0.12, high * 0.01, 0.0005), from = Math.min(Scale.EARTH, high + spare), to = Math.max(0, low - spare);
		const { X, tall: head, drawn, ticks, unit } = bands({ from, to, wide, isRock }), row = 24, y = head + 8, tall = y + list.length * row + 22;
		const rows = list.map(({ name, age, sigma }, i) => {
			const middle = y + i * row + row / 2, x = X(age), left = X(Math.min(from, age + sigma * 2)), right = X(Math.max(to, age - sigma * 2)), size = long(name, 12) + 10, isAfter = right + size < wide;
			return (sigma ? rule(left, middle, right, middle, 'var(--text)', 'stroke-width="1.6"') + rule(left, middle - 4, left, middle + 4, 'var(--text)', 'stroke-width="1.6"') + rule(right, middle - 4, right, middle + 4, 'var(--text)', 'stroke-width="1.6"') : '') + `<circle cx="${n(x)}" cy="${n(middle)}" r="5" fill="var(--brand)"/>` + text(isAfter ? Math.max(x + 5, right) + 6 : Math.max(size, Math.min(x - 5, left) - 6), middle, name, { anchor: isAfter ? 'start' : 'end' });
		}).join('');
		return svg(wide, tall, `Dates on the timescale: ${list.map(({ name, age }) => `${name}, ${Scale.write(age)}`).join('; ')}`, ticks.map(tick => rule(tick, head, tick, tall - 20)).join('') + drawn + rows + text(wide - 4, tall - 9, `Age, ${unit}. Bars are 2\u03c3`, { size: 11, anchor: 'end', fill: 'var(--text-muted)' }));
	}

	// The golden spikes on a map. Drawn in degrees
	const PLACES = { world: [-180, -84, 360, 144], europe: [-13, -61, 34, 27] };
	function map({ place = 'world', picked = '' }) {
		const [x, y, wide, tall] = PLACES[place], size = wide / 120, sorted = [...Spikes.LIST].sort((a, b) => (a.id === picked) - (b.id === picked));
		return `<svg viewBox="${x} ${y} ${wide} ${tall}" role="group" aria-label="Map of the golden spikes"><path d="${Spikes.LAND}" fill="var(--land)" stroke="var(--rule)" stroke-width="${n(wide / 700)}"/>${sorted.map(({ id, unit, place: where, lon, lat }) => `<circle class="spike-dot" data-spike="${id}" cx="${lon}" cy="${-lat}" r="${n(id === picked ? size * 1.7 : size)}" fill="${unit.colour}" stroke="${id === picked ? 'var(--text)' : '#3b352b'}" stroke-width="${(id === picked ? size * 0.45 : size * 0.18).toFixed(2)}"><title>${safe(`${Scale.fullName(unit)}: ${where}`)}</title></circle>`).join('')}</svg>`;
	}

	// For saving: plain colours on white, and a line saying where the ages are from
	const PAPER = { text: '#1c1914', 'text-muted': '#5c564c', bg: '#ffffff', brand: '#1f6f64', bar: '#bfddd7', 'bar-ink': '#1c1914', rule: '#d9d5cd', land: '#ddd8cc' };
	function paper(drawing) {
		const [, wide, tall] = drawing.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number), margin = 16, w = wide + margin * 2, h = tall + margin * 2 + 18;
		const inner = drawing.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/ (?:tabindex|role|aria-label|class|data-[a-z]+)="[^"]*"/g, '').replace(/var\(--([a-z-]+)\)/g, (_, name) => PAPER[name] ?? '#1c1914');
		return { wide: w, tall: h, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}" font-family="Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#ffffff"/><g transform="translate(${margin} ${margin})">${inner}</g><text x="${margin}" y="${n(h - 12)}" font-size="10" fill="#5c564c">Ages and colours: ICS International Chronostratigraphic Chart ${ChartData.VERSION}, CC BY 4.0. raiwet.ca/geologic-timescale</text></svg>` };
	}

	return { lengthFor, chart, timeline, dates, map, paper, inkOn, across };
})();
