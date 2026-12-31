"""Generate common foods from USDA FoodData Central SR Legacy, April 2018 CSV ZIP."""
import csv
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

archive = ZipFile(sys.argv[1])


def rows(name):
    entry = next(n for n in archive.namelist() if n.endswith('/' + name + '.csv'))
    with archive.open(entry) as stream:
        yield from csv.DictReader(io.TextIOWrapper(stream, encoding='utf-8'))


lookup = {int(r['NDB_number']): int(r['fdc_id']) for r in rows('sr_legacy_food') if r['NDB_number'].isdigit()}
foods = []
by_id = {}
for line in Path(__file__).with_name('basics.tsv').read_text().splitlines():
    ndb, name, grams, *aliases = line.split('\t')
    code = lookup[int(ndb)]
    by_id[code] = {}
    foods.append(dict(name=name, grams=int(grams), aliases=' '.join(aliases), fdc=code))
keys = {'1008': 'kcal', '1003': 'protein', '1004': 'fat', '1005': 'carbs'}
for r in rows('food_nutrient'):
    values = by_id.get(int(r['fdc_id']))
    if values is not None and r['nutrient_id'] in keys:
        values[keys[r['nutrient_id']]] = float(r['amount'])
for food in foods:
    nutrients = by_id[food['fdc']]
    if len(nutrients) != 4:
        raise ValueError(food['name'])
    food.update(nutrients)
Path('src/domain/catalog/basics.json').write_text(json.dumps(foods, ensure_ascii=False, indent=2) + '\n')
