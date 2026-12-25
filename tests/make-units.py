#!/usr/bin/env python3
"""Makes docs/assets/js/units.js from the ICS's own data file. Run it when a new chart comes out.

    git clone --depth 1 https://github.com/i-c-stratigraphy/chart
    pip install rdflib
    python3 make-units.py chart/chart.ttl 2026/06 > ../docs/assets/js/units.js

Then run the tests, and check what changed against the printed chart (stratigraphy.org/chart).
"""
import re, sys
import rdflib
from rdflib import RDF, SKOS, Namespace, URIRef

SOURCE, VERSION = sys.argv[1], sys.argv[2]
GTS = 'http://resource.geosciml.org/ontology/timescale/gts#'
TIME = Namespace('http://www.w3.org/2006/time#')
RANKS = ['Eon', 'Era', 'Period', 'Sub-Period', 'Epoch', 'Age']
PARTS = {'Lower': 'Early', 'Middle': 'Middle', 'Upper': 'Late'}

graph = rdflib.Graph()
graph.parse(SOURCE, format='turtle')
last = lambda value: re.split(r'[/#]', str(value))[-1]

units = {}
for one in set(graph.subjects(RDF.type, SKOS.Concept)):
    rank = graph.value(one, URIRef(GTS + 'rank'))
    if rank is None or last(rank) not in RANKS:
        continue  # the Precambrian isn't a formal unit
    key = last(one)
    begins = {last(name): str(value) for name, value in graph.predicate_objects(graph.value(one, TIME.hasBeginning))}
    part = re.match(r'(Lower|Middle|Upper)([A-Z].*)', key)
    numbered = re.match(r'Cambrian(Stage|Series)(\d+)', key)
    name = f'{PARTS[part[1]]} {part[2]}' if part else f'{numbered[1]} {numbered[2]}' if numbered else key
    units[key] = dict(
        id=re.sub(r'\s+', '-', (f'Cambrian {name}' if numbered else name).lower()), name=name, rank=RANKS.index(last(rank)),
        parent=last(graph.value(one, SKOS.broader) or ''), base=begins['inMYA'], error=begins.get('marginOfError', '0'),
        rough=1 if 'note' in begins else 0, colour=str(graph.value(one, URIRef('https://schema.org/color'))),
        spike=2 if (one, URIRef(GTS + 'ratifiedGSSP'), None) in graph else 1 if (one, URIRef(GTS + 'ratifiedGSSA'), None) in graph else 0)

# Two slips in the data file, put right from the printed chart: the Aquitanian starts with the Miocene, at 23.04, and
# the Pridoli is an epoch of its own (it has no ages in it)
units['Aquitanian']['base'] = units['Miocene']['base']
units['Pridoli']['rank'] = RANKS.index('Epoch')
# The spike at the base of the Neoproterozoic is its first period's round number; the data marks both
units['Neoproterozoic']['spike'] = 1

order = sorted(units.values(), key=lambda unit: (float(unit['base']), -unit['rank']))
print(f'''// Every unit of geologic time, youngest first. Made by tests/make-units.py from the International Commission on
// Stratigraphy's own data (github.com/i-c-stratigraphy/chart, CC BY 4.0). Don't edit it by hand: make it again.
//   VERSION   which chart it is
//   ROWS      [id, name, rank, id of what it's in, base in millions of years, ± ('0': none given), 1 if the base is approximate,
//              colour, how the base is set (2: a golden spike, 1: a round number everyone agreed on, 0: not settled yet)]
//             rank is a place in Scale.RANKS: 0 eon, 1 era, 2 period, 3 part of the Carboniferous, 4 epoch, 5 age
const ChartData = {{
	VERSION: '{VERSION}',
	ROWS: [''')
for unit in order:
    parent = units[unit['parent']]['id'] if unit['parent'] in units else ''
    print(f"\t\t['{unit['id']}', '{unit['name']}', {unit['rank']}, '{parent}', '{unit['base']}', '{unit['error']}', {unit['rough']}, '{unit['colour'].lower()}', {unit['spike']}],")
print('\t],\n};')
