// What was going on, and when: the lanes under Timelines, and "At that time". Nothing here touches the page.
// Needs units.js and scale.js.
//   LANES   { id, name, about, items } or { id, name, about, curve } or { id, name, about, chrons }
//     items   { name, from, to, what, deposit }. from is the older end. No to means it happened at one time.
//             deposit is its ID in the Deposit Guide
//   Ages are in millions of years, rounded: many of these are still argued about. Rocks dated by their fossils are given
//   by the name of their age, so they move with the chart. The README says where the numbers come from
const History = (function () {
	const make = rows => rows.map(([name, from, to, what, deposit]) => ({ name, from, to: to ?? undefined, what, deposit })).sort((a, b) => b.from - a.from);
	// The same, from the start of one named time to the end of another
	const during = rows => rows.map(([name, first, last, what]) => ({ name, from: Scale.get(first).from, to: Scale.get(last).to, what }));

	const EVENTS = make([
		['The Earth forms', 4567, null, 'Dust and rock around the young Sun clump together. The Moon follows, likely from a huge crash.'],
		['The oldest crystals known', 4400, null, 'Zircons from the Jack Hills, Australia, older than any whole rock.'],
		['The Acasta gneiss', 4031, null, 'In the Northwest Territories. Among the oldest rock known, and the start of the Archean.'],
		['Life', 3480, null, 'Mounds built by microbes, called stromatolites, in Australia. Life may be older still.'],
		['Oxygen builds up in the air', 2400, null, 'Microbes had been making it for a long time. Iron rusts out of the sea in banded iron formations.'],
		['The Sudbury impact', 1850, null, 'An asteroid or comet hits Ontario. The nickel and copper there settled out of the melt.'],
		['Northern Saskatchewan comes together', 1830, null, 'Older pieces of crust crash together in the Trans-Hudson mountains.'],
		['Cells with a nucleus', 1650, null, 'The first good fossils of them. Every plant, animal and fungus descends from these.'],
		['The Mackenzie dykes', 1267, null, 'Magma spreads thousands of kilometres across the Shield, from near the Arctic coast.'],
		['Animals everywhere', 520, null, 'In the Cambrian, most of the main kinds of animal show up as fossils within some 20 million years.'],
		['The Burgess Shale', 508, null, 'Soft-bodied sea animals buried in mud, near Field, British Columbia.'],
		['Plants on land', 470, null, 'Small and moss-like at first.'],
		['The potash sea', 385, null, 'A shallow sea over Saskatchewan gets cut off, and dries. It leaves salt, and the world\u2019s biggest potash beds.'],
		['Four legs', 370, null, 'Fish with limbs start to come ashore.'],
		['The Siberian eruptions', 252, null, 'Lava covers an area bigger than Saskatchewan several times over. Most sea life goes.'],
		['The Atlantic starts to open', 200, null, 'Huge eruptions as Pangaea splits.'],
		['A sea across the Prairies', 95, null, 'From the Arctic to the Gulf of Mexico. It leaves the grey shale under most of southern Saskatchewan.'],
		['The asteroid', 66, null, 'It hits Mexico, and ends the dinosaurs, except for birds. Its thin layer can be found in southern Saskatchewan.'],
		['The hot spike', 56, null, 'The world warms by about 5 °C within some thousands of years, from a burst of carbon. It\u2019s called the PETM.'],
		['India hits Asia', 50, null, 'The Himalayas start to rise. They\u2019re still rising.'],
		['Antarctica freezes', 34, null, 'The start of the ice age we\u2019re still in.'],
		['The Mediterranean dries', 5.97, null, 'Cut off from the Atlantic, it leaves salt over a kilometre thick. It refills 5.33 million years ago.'],
		['Northern ice sheets', 2.7, null, 'Big ones start to come and go over Canada and Europe.'],
		['Us', 0.3, null, 'The oldest fossils of our own species, in Africa.'],
		['The last ice at its biggest', 0.021, null, 'All of Saskatchewan but a few hilltops is under the ice.'],
	]);
	const EXTINCTIONS = make([
		['End-Ordovician extinction', 444, null, 'Ice in the south, and seas that dropped. About 86% of species went.'],
		['Late Devonian extinctions', 372, null, 'A string of them, over millions of years, in seas short of oxygen. About 75% of species went by the time they were done.'],
		['End-Permian extinction', 252, null, 'The worst of all: the Siberian eruptions made the sea hot, acid and short of oxygen. Up to about 96% of species went.'],
		['End-Triassic extinction', 201.4, null, 'Eruptions as the Atlantic opened. About 80% of species went. Dinosaurs took over after.'],
		['End-Cretaceous extinction', 66, null, 'The asteroid, with big eruptions in India around the same time. About 76% of species went, all the dinosaurs but birds included.'],
	]);
	const LIFE = make([
		['Stromatolites', 3480, 0, 'Mounds built by mats of microbes. Common until animals began to graze on them.'],
		['Ediacaran creatures', 575, 538.8, 'Soft, quilted things on the sea floor. Mistaken Point, Newfoundland, is one of the best places to see them.'],
		['Trilobites', 521, 252, 'Good for dating Cambrian rock.'],
		['Conodonts', 510, 201.4, 'Tiny teeth of an eel-like animal. They date Paleozoic and Triassic limestone, and their colour shows how hot it got.'],
		['Graptolites', 505, 320, 'Like pencil marks on black shale. Good for dating the Ordovician and Silurian.'],
		['Fish', 520, 0, 'Jaws came later, about 435 million years ago.'],
		['Land plants', 470, 0, 'With stems from about 430 million years ago.'],
		['Ammonoids', 410, 66, 'Coiled, with walls inside that make patterns. Among the best fossils for dating. Ammonites are the later ones.'],
		['Insects', 410, 0, 'With wings by about 325 million years ago.'],
		['Forests', 390, 0, 'Their coal is mostly younger.'],
		['Four-legged animals', 370, 0, 'Amphibians first.'],
		['Reptiles', 318, 0, 'The first are from Joggins, Nova Scotia. They could lay eggs on dry land.'],
		['Dinosaurs', 233, 66, 'Birds aside.'],
		['Mammals', 225, 0, 'Small for their first 160 million years.'],
		['Marine reptiles', 248, 66, 'Ichthyosaurs, plesiosaurs and mosasaurs, among others. Some have come out of the Bearpaw shale.'],
		['Birds', 150, 0, 'They\u2019re dinosaurs.'],
		['Flowering plants', 135, 0, 'They took over the land by the end of the Cretaceous.'],
		['Whales', 53, 0, 'Their ancestors walked.'],
		['Grasslands', 20, 0, 'Grass is older, but open plains of it spread in about the Miocene.'],
		['The human family', 7, 0, 'Our own genus, Homo, is about 2.8 million years old.'],
	]);
	const ICE = make([
		['Pongola', 2900, 2780, 'The oldest known, from South Africa. Not much is left of it.'],
		['Huronian', 2450, 2200, 'Three or four times of ice, named for rocks north of Lake Huron. Its ages are loose.'],
		['Sturtian', 717, 660, 'Ice reached sea level in the tropics. The longest known.'],
		['Marinoan', 645, 635, 'Ice reached the tropics again. The limestone laid down as it melted starts the Ediacaran.'],
		['Gaskiers', 580, 579, 'Short. Named for Gaskiers, Newfoundland.'],
		['Late Ordovician', 450, 430, 'At its worst in the Hirnantian, about 444 million years ago. The ice was on what\u2019s now the Sahara.'],
		['Late Paleozoic', 360, 260, 'Ice came and went over the southern continents. That made seas rise and fall, so coal beds repeat.'],
		['The one we\u2019re in', 34, 0, 'In Antarctica first, and in the north for about the last 2.7 million years.'],
	]);
	const CONTINENTS = make([
		['Nuna (Columbia)', 1800, 1350, 'Most of the continents, joined. How they fitted is still argued about.'],
		['Rodinia', 1000, 750, 'Joined by the Grenville mountains, with North America near the middle.'],
		['Gondwana', 550, 180, 'The southern continents, with India. It was part of Pangaea for a while.'],
		['Pangaea', 320, 180, 'Nearly all the land in one piece.'],
	]);
	const MOUNTAINS = make([
		['Kenoran', 2720, 2680, 'Joins up the Superior craton of Ontario, Quebec and Manitoba, with its greenstone gold.'],
		['Trans-Hudson', 1920, 1800, 'Closes an ocean across Saskatchewan and Manitoba. Volcanic islands get caught between old continents: La Ronge, Glennie and Flin Flon.'],
		['Grenville', 1190, 980, 'As high as the Himalayas, perhaps. Its worn roots are in southern Ontario and Quebec.'],
		['Taconic', 470, 440, 'Volcanic islands crash into the east coast.'],
		['Acadian', 420, 380, 'More pieces join the east coast. Many of its granites are from here.'],
		['Alleghanian', 325, 260, 'Africa hits, and Pangaea is whole.'],
		['The Cordillera', 185, 80, 'Pieces of crust join the west coast, one after another, and build British Columbia.'],
		['The Rockies (Laramide)', 80, 50, 'Rock is pushed east in sheets. Its weight bends down the Prairies, and its sand and mud fill them.'],
	]);
	const ORE = make([
		['Greenstone gold', 2720, 2600, 'The Abitibi, Red Lake, and Australia\u2019s Golden Mile. The biggest pulse of gold there was.', 'orogenic'],
		['Witwatersrand gold', 2985, 2780, 'Gold in old river gravel in South Africa. More has come from here than anywhere else.', 'placer'],
		['Elliot Lake uranium', 2450, null, 'Uranium grains in river gravel. They could only last because the air had almost no oxygen.', 'placer'],
		['The great iron formations', 2600, 1850, 'Hamersley, Labrador and Lake Superior: most of the world\u2019s iron ore.', 'ironformation'],
		['Bushveld platinum', 2055, null, 'A layered intrusion in South Africa, with most of the world\u2019s platinum and chromium.', 'layered'],
		['Flin Flon copper and zinc', 1890, null, 'Laid down by hot springs on the sea floor, beside volcanic islands.', 'vms'],
		['Thompson and Raglan nickel', 1880, null, 'Both from hot, dark magma around the edge of the Superior craton.', 'magmaticnickel'],
		['Sudbury nickel', 1850, null, 'Sulphide drops settled out of rock melted by an impact.', 'magmaticnickel'],
		['Trans-Hudson gold', 1830, 1750, 'In shear zones, as the mountains squeezed and after. Seabee, in Saskatchewan, is about 1,760 million years old.', 'orogenic'],
		['Athabasca uranium', 1600, 1000, 'Where the sandstone sits on the older rock. Metal moved in, and was moved again, more than once.', 'unconformity'],
		['Sullivan zinc and lead', 1470, null, 'At Kimberley, British Columbia. It came up onto the sea floor.', 'sedex'],
		['Voisey\u2019s Bay nickel', 1333, null, 'In Labrador, in the feeder of a dark intrusion.', 'magmaticnickel'],
		['Pine Point zinc and lead', 370, 300, 'In a Devonian reef in the Northwest Territories. The ore is younger than the reef, but how much younger is argued about.', 'mvt'],
		['Saskatchewan potash', 388, 384, 'The Prairie Evaporite, left by a sea that dried up.', 'potash'],
		['Highland Valley copper', 210, 205, 'A porphyry in British Columbia, from when it was a chain of volcanic islands.', 'porphyry'],
		['Fort à la Corne kimberlites', 106, 95, 'One of the biggest groups of kimberlites, erupted near the edge of the inland sea.', 'kimberlite'],
		['Lac de Gras diamonds', 73, 47, 'Ekati and Diavik, in the Northwest Territories.', 'kimberlite'],
		['Carlin gold', 42, 34, 'Gold too fine to see, in Nevada limestone.', 'carlin'],
		['Andes copper', 65, 4, 'The biggest porphyries of all, Chuquicamata and Escondida among them.', 'porphyry'],
		['Klondike gold', 5, 0, 'Gravel sorted by creeks. The gold in it is far older.', 'placer'],
	]);
	const SASKATCHEWAN = [
		...make([
			['Oldest Shield gneiss', 3100, 2500, 'Archean pieces in the far north and northwest, and under the Wollaston rocks.'],
			['Wollaston rocks', 2100, 1860, 'Sand, mud and lime on the edge of an old continent, later cooked to gneiss. The uranium mines\u2019 basement.'],
			['La Ronge and Flin Flon volcanoes', 1920, 1840, 'Volcanic islands, with their granites.'],
			['Trans-Hudson cooking', 1830, 1790, 'The mountains at their peak. Most of the Shield\u2019s gneiss got its look here.'],
			['Athabasca sandstone', 1740, 1540, 'River sand over the worn mountains, up to about 1.5 km of it now.'],
		]),
		...during([
			['Deadwood', 'furongian', 'tremadocian', 'Sand, silt and shale. The first sea over the Shield. Helium in the southwest.'],
			['Winnipeg', 'darriwilian', 'sandbian', 'Clean sand, then green shale.'],
			['Red River', 'katian', 'katian', 'Limestone and dolomite. Oil in the southeast. Tyndall Stone is part of it in Manitoba.'],
			['Interlake', 'llandovery', 'ludlow', 'Dolomite. There\u2019s a long gap above it.'],
			['Winnipegosis', 'eifelian', 'givetian', 'Dolomite, with reefs.'],
			['Prairie Evaporite', 'givetian', 'givetian', 'Salt, with the potash near its top.'],
			['Dawson Bay', 'givetian', 'givetian', 'Limestone and dolomite, just over the potash.'],
			['Souris River', 'givetian', 'frasnian', 'Limestone, dolomite and shale. It crosses from the Givetian to the Frasnian.'],
			['Duperow and Birdbear', 'frasnian', 'frasnian', 'Limestone, dolomite and anhydrite, over and over. Lithium in the Duperow\u2019s brine.'],
			['Torquay (Three Forks)', 'famennian', 'famennian', 'Red and green dolomite and shale. Makes oil.'],
			['Bakken', 'famennian', 'tournaisian', 'Two black shales with silt between. It crosses the line between the Devonian and Carboniferous.'],
			['Madison: Lodgepole to Charles', 'tournaisian', 'visean', 'Limestone, dolomite and anhydrite. The oil at Weyburn and Estevan.'],
			['Watrous', 'late-triassic', 'early-jurassic', 'Red beds and anhydrite, over a gap of more than 100 million years. Few fossils, so its age is loose.'],
			['Gravelbourg and Shaunavon', 'bajocian', 'bathonian', 'Limestone, shale and sand. Oil in the southwest.'],
			['Vanguard', 'callovian', 'oxfordian', 'Shale and sand.'],
			['Mannville', 'aptian', 'albian', 'Sand and shale from rivers, then a coast. Heavy oil at Lloydminster.'],
			['Viking', 'albian', 'albian', 'A thin sand in the shale. Oil around Kindersley.'],
			['Colorado shales', 'albian', 'santonian', 'Dark grey shale from the inland sea.'],
			['Lea Park and Belly River', 'campanian', 'campanian', 'Shale, then river and shore sand.'],
			['Bearpaw', 'campanian', 'maastrichtian', 'The last sea over the Prairies. It swells and slides.'],
			['Frenchman and Whitemud', 'maastrichtian', 'maastrichtian', 'White clay, then the sand Scotty the T. rex came out of.'],
			['Ravenscrag', 'danian', 'thanetian', 'Sand, silt and the brown coal at Estevan.'],
			['Cypress Hills gravel', 'priabonian', 'burdigalian', 'Gravel off the Rockies. It caps the hills, and is why they\u2019re still there. How long it took is loose.'],
			['Till and lake clay', 'pleistocene', 'pleistocene', 'Left by the ice.'],
		]),
	].sort((a, b) => b.from - a.from);

	// How hot it was, and how much CO2 was in the air (PhanDA: Judd and others, 2024). [younger end, older end, low, middle, high, CO2]:
	// average temperature at the surface in °C, with the range it's probably in, and CO2 in parts per million
	const CLIMATE = [[0, 0.0117, 13.6, 14.0, 14.3, 276], [0.0117, 0.129, 10.9, 11.4, 12.1, 240], [0.129, 0.774, 11.1, 11.8, 12.7, 239], [0.774, 1.8, 12.2, 12.8, 13.5, 253], [1.8, 2.58, 13.4, 14.2, 15.7, 297], [2.58, 3.6, 14.9, 15.6, 16.7, 263], [3.6, 5.33, 15.3, 16.3, 17.6, 295], [5.33, 7.25, 16.1, 16.9, 17.8, 374], [7.25, 11.63, 19.5, 20.6, 21.5, 420], [11.63, 13.82, 21.7, 23.6, 25.0, 559], [13.82, 15.99, 21.6, 23.8, 25.9, 778], [15.99, 20.45, 22.2, 24.1, 25.5, 593], [20.45, 23.04, 20.5, 22.1, 23.5, 585], [23.04, 27.29, 22.5, 23.4, 24.3, 521], [27.29, 33.9, 22.3, 23.4, 24.6, 621], [33.9, 37.71, 25.2, 26.1, 27.3, 805], [37.71, 41.03, 26.7, 28.0, 29.4, 879], [41.03, 48.07, 25.4, 27.0, 31.5, 1049], [48.07, 55.7, 30.8, 32.3, 35.9, 1183], [55.7, 56, 31.6, 33.6, 36.2, 1271], [56, 59.24, 24.9, 25.6, 27.1, 958], [59.24, 66, 26.9, 28.8, 30.9, 810], [66, 72.17, 22.7, 24.5, 25.9, 943], [72.17, 83.65, 26.1, 28.1, 29.9, 971], [83.65, 85.7, 29.1, 31.4, 35.8, 621], [85.7, 89.39, 30.4, 32.3, 38.1, 721], [89.39, 93.9, 33.0, 35.6, 40.9, 754], [93.9, 100.5, 30.6, 34.1, 39.2, 860], [100.5, 113.2, 24.3, 26.0, 28.6, 812], [113.2, 121.4, 26.7, 32.0, 36.7, 867], [121.4, 126.5, 25.1, 30.5, 33.7, 752], [126.5, 132.6, 22.6, 27.3, 30.5, 810], [132.6, 137.7, 24.7, 28.2, 33.0, 842], [137.7, 143.1, 23.4, 27.0, 31.1, 830], [143.1, 149.24, 24.9, 27.3, 29.5, 724], [149.24, 154.78, 22.3, 24.5, 27.6, 771], [154.78, 161.53, 22.2, 23.9, 27.9, 741], [161.53, 165.29, 18.4, 20.1, 22.3, 871], [165.29, 168.17, 14.4, 17.8, 19.5, 936], [168.17, 170.9, 18.2, 21.4, 23.1, 899], [170.9, 174.7, 20.0, 23.2, 26.1, 1092], [174.7, 184.2, 24.7, 26.4, 28.3, 797], [184.2, 192.9, 22.0, 24.1, 28.2, 822], [192.9, 201.36, 22.8, 25.1, 28.2, 1066], [201.36, 205.74, 19.8, 22.3, 24.5, 1266], [205.74, 227.3, 22.3, 25.0, 27.5, 1005], [227.3, 237, 20.3, 23.4, 27.1, 954], [237, 241.46, 12.5, 19.2, 23.1, 714], [241.46, 249.88, 22.6, 25.8, 29.3, 655], [249.88, 251.9, 26.0, 28.5, 31.0, 711], [251.9, 254.24, 16.0, 18.0, 19.7, 789], [254.24, 259.55, 20.5, 22.2, 23.7, 604], [259.55, 269.21, 16.0, 18.7, 20.8, 473], [269.21, 274.37, 10.8, 13.5, 16.4, 339], [274.37, 283.3, 16.5, 18.7, 21.5, 662], [283.3, 290.51, 17.6, 20.8, 23.0, 764], [290.51, 293.52, 16.1, 20.8, 24.2, 468], [293.52, 298.89, 17.3, 20.2, 23.4, 517], [298.89, 303.68, 15.1, 16.5, 18.3, 458], [303.68, 307.02, 12.6, 14.5, 16.8, 426], [307.02, 315.15, 16.2, 18.1, 20.7, 337], [315.15, 323.4, 11.8, 14.1, 18.2, 326], [323.4, 330.34, 10.0, 12.0, 14.3, 350], [330.34, 346.73, 9.2, 12.8, 15.7, 460], [346.73, 359.3, 20.0, 21.8, 24.0, 396], [359.3, 371.1, 21.6, 23.8, 26.1, 807], [371.1, 378.9, 25.3, 27.9, 30.6, 982], [378.9, 385.3, 22.8, 25.7, 27.9, 1004], [385.3, 394.3, 20.1, 22.5, 24.8, 708], [394.3, 410.5, 22.8, 25.3, 27.9, 2035], [410.5, 419, 25.4, 28.8, 31.9, 2018], [419, 422.73, 29.3, 33.2, 36.8, 1282], [422.73, 425.01, 31.3, 34.0, 37.3, 1245], [425.01, 426.74, 21.3, 25.6, 30.3, 1187], [426.74, 430.62, 17.7, 21.0, 24.6, 524], [430.62, 432.93, 16.4, 19.9, 23.8, 505], [432.93, 438.59, 20.7, 24.4, 28.6, 631], [438.59, 443.07, 15.6, 19.5, 22.7, 620], [443.07, 445.21, 17.3, 20.8, 25.3, 624], [445.21, 452.75, 24.4, 27.8, 31.5, 483], [452.75, 458.18, 23.8, 27.3, 31.7, 482], [458.18, 469.42, 28.4, 31.0, 33.9, 2553], [469.42, 471.26, 26.8, 30.9, 34.6, 3243], [471.26, 477.08, 27.1, 31.5, 35.6, 3326], [477.08, 486.85, 24.0, 32.1, 35.7, 3261]];

	// The Earth's magnetism: when it flipped (GTS2020). It's normal, like today, from 0 to the first, then reversed to the next, and so on
	const FLIPS = [0.773, 0.99, 1.07, 1.18, 1.215, 1.775, 1.934, 2.116, 2.14, 2.595, 3.032, 3.116, 3.207, 3.33, 3.596, 4.187, 4.3, 4.493, 4.631, 4.799, 4.896, 4.997, 5.235, 6.023, 6.272, 6.386, 6.727, 7.104, 7.214, 7.262, 7.305, 7.456, 7.499, 7.537, 7.65, 7.701, 8.125, 8.257, 8.3, 8.771, 9.105, 9.311, 9.426, 9.647, 9.721, 9.786, 9.937, 9.984, 11.056, 11.146, 11.188, 11.592, 11.657, 12.049, 12.174, 12.272, 12.474, 12.735, 12.77, 12.829, 12.887, 13.032, 13.183, 13.363, 13.608, 13.739, 14.07, 14.163, 14.609, 14.775, 14.87, 15.032, 15.16, 15.974, 16.268, 16.303, 16.472, 16.543, 16.721, 17.235, 17.533, 17.717, 17.74, 18.007, 18.497, 18.636, 19.535, 19.979, 20.182, 20.448, 20.765, 21.13, 21.204, 21.441, 21.519, 21.691, 21.722, 21.806, 21.985, 22.042, 22.342, 22.621, 22.792, 22.973, 23.04, 23.212, 23.318, 24.025, 24.061, 24.124, 24.459, 24.654, 24.766, 25.099, 25.264, 25.304, 25.987, 26.42, 27.439, 27.859, 28.087, 28.141, 28.278, 29.183, 29.477, 29.527, 29.97, 30.591, 30.977, 33.214, 33.726, 35.102, 35.336, 35.58, 35.718, 35.774, 36.351, 36.573, 37.385, 37.53, 37.781, 37.858, 38.081, 38.398, 39.582, 39.666, 40.073, 41.03, 41.18, 42.196, 43.45, 46.235, 47.76, 48.878, 49.666, 50.767, 50.996, 51.047, 51.724, 52.54, 52.93, 53.02, 53.12, 53.25, 53.9, 57.101, 57.656, 58.959, 59.237, 62.278, 62.53, 63.537, 64.645, 64.862, 65.7, 66.38, 68.178, 68.351, 69.271, 71.451, 71.691, 71.851, 73.651, 73.951, 74.051, 74.201, 79.9, 82.875];
	const CHRONS = [['C1n', 0], ['C1r', 0.773], ['C2n', 1.775], ['C2r', 1.934], ['C2An', 2.595], ['C2Ar', 3.596], ['C3n', 4.187], ['C3r', 5.235], ['C3An', 6.023], ['C3Ar', 6.727], ['C3Bn', 7.104], ['C3Br', 7.214], ['C4n', 7.537], ['C4r', 8.125], ['C4An', 8.771], ['C4Ar', 9.105], ['C5n', 9.786], ['C5r', 11.056], ['C5An', 12.049], ['C5Ar', 12.474], ['C5AAn', 13.032], ['C5AAr', 13.183], ['C5ABn', 13.363], ['C5ABr', 13.608], ['C5ACn', 13.739], ['C5ACr', 14.07], ['C5ADn', 14.163], ['C5ADr', 14.609], ['C5Bn', 14.775], ['C5Br', 15.16], ['C5Cn', 15.974], ['C5Cr', 16.721], ['C5Dn', 17.235], ['C5En', 18.007], ['C5Er', 18.497], ['C6n', 18.636], ['C6r', 19.535], ['C6An', 19.979], ['C6Ar', 20.765], ['C6AAn', 21.13], ['C6Bn', 21.806], ['C6Br', 22.342], ['C6Cn', 22.621], ['C6Cr', 23.318], ['C7n', 24.025], ['C7r', 24.459], ['C7An', 24.654], ['C7Ar', 24.766], ['C8n', 25.099], ['C8r', 25.987], ['C9n', 26.42], ['C9r', 27.439], ['C10n', 27.859], ['C10r', 28.278], ['C11n', 29.183], ['C11r', 29.97], ['C12n', 30.591], ['C12r', 30.977], ['C13n', 33.214], ['C13r', 33.726], ['C15n', 35.102], ['C15r', 35.336], ['C16n', 35.58], ['C16r', 36.351], ['C17n', 36.573], ['C17r', 38.081], ['C18n', 38.398], ['C18r', 40.073], ['C19n', 41.03], ['C19r', 41.18], ['C20n', 42.196], ['C20r', 43.45], ['C21n', 46.235], ['C21r', 47.76], ['C22n', 48.878], ['C22r', 49.666], ['C23n', 50.767], ['C23r', 51.724], ['C24n', 52.54], ['C24r', 53.9], ['C25n', 57.101], ['C25r', 57.656], ['C26n', 58.959], ['C26r', 59.237], ['C27n', 62.278], ['C27r', 62.53], ['C28n', 63.537], ['C28r', 64.645], ['C29n', 64.862], ['C29r', 65.7], ['C30n', 66.38], ['C30r', 68.178], ['C31n', 68.351], ['C31r', 69.271], ['C32n', 71.451], ['C32r', 73.651], ['C33n', 74.201], ['C33r', 79.9], ['C34n', 82.875]];
	const isNormal = age => age >= FLIPS.at(-1) || FLIPS.findIndex(flip => flip > age) % 2 === 0;
	const chron = age => CHRONS.filter(([, from]) => from <= age).at(-1)?.[0] ?? null;

	const LANES = [
		{ id: 'events', name: 'Big events', items: EVENTS },
		{ id: 'extinctions', name: 'Extinctions', items: EXTINCTIONS },
		{ id: 'life', name: 'Life', items: LIFE },
		{ id: 'saskatchewan', name: 'Saskatchewan', items: SASKATCHEWAN },
		{ id: 'ore', name: 'Ore', items: ORE },
		{ id: 'mountains', name: 'Mountains', items: MOUNTAINS },
		{ id: 'continents', name: 'Supercontinents', items: CONTINENTS },
		{ id: 'ice', name: 'Ice ages', items: ICE },
		{ id: 'temperature', name: 'Temperature', curve: { unit: '°C', low: 5, high: 42, value: row => row[3], range: row => [row[2], row[4]] } },
		{ id: 'carbon', name: 'CO\u2082', curve: { unit: 'ppm', low: 0, high: 3500, value: row => row[5] } },
		{ id: 'magnetism', name: 'Magnetic flips', chrons: true },
	];
	const climateAt = age => CLIMATE.find(([to, from]) => age >= to && age <= from) ?? null;
	// What was going on at a time. Things that happened at one moment count if they're close to it
	const near = age => Math.max(age * 0.02, 0.01);
	const goingOn = age => LANES.filter(({ items }) => items).map(({ id, name, items }) => ({ id, name, items: items.filter(({ from, to }) => to === undefined ? Math.abs(from - age) <= near(age) : age <= from && age >= to) })).filter(({ items }) => items.length);
	return { LANES, CLIMATE, FLIPS, CHRONS, isNormal, chron, climateAt, goingOn };
})();
