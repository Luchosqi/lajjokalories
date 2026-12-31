"""Read the tab-separated Open Food Facts export from stdin in a single pass.

Input fields can also be preselected by name. Write only public product data.
Derived database distributed under ODbL 1.0, see docs/product.md.
"""
import json
import re
import sys
from pathlib import Path

columns = sys.stdin.readline().rstrip('\r\n').split('\t')
fields = [columns.index(k) for k in ['code','product_name','brands','countries_tags',
          'energy-kcal_100g','proteins_100g','carbohydrates_100g','fat_100g','serving_size','quantity']]
products = {}
for line in sys.stdin:
    parts = line.rstrip('\r\n').split('\t')
    if len(parts) <= max(fields):
        continue
    code, name, brand, countries, kcal, protein, carbs, fat, serving, qty = [parts[i].strip() for i in fields]
    if not (code.startswith('780') or 'en:chile' in countries.split(',')):
        continue
    if not re.fullmatch(r'(?:[0-9]{8}|[0-9]{12,14})', code):
        continue
    if sum(int(x)*(3 if i%2 else 1) for i,x in enumerate(code[::-1])) % 10:
        continue
    name = ' '.join(name.split())
    brand = ' '.join(brand.split())[:65]
    if not 2 <= len(name) <= 108 or not any(c.isalpha() for c in name):
        continue
    if re.search(r'[<>@]|https?://|www\.|[\x00-\x1f]',name+brand,re.I):
        continue
    try:
        energy,p,c,f = map(float, (kcal,protein,carbs,fat))
    except ValueError:
        continue
    if not (0 <= energy <= 910 and all(0 <= x <= 100 for x in (p,c,f)) and p+c+f <= 103):
        continue
    if abs(4*p+4*c+9*f-energy)>max(25,energy*.32) or (energy>25 and p+c+f==0):
        continue
    if energy==0 and not re.search('agua|water|zero|sin az[uú]car|cero|light|sal |soda|diet|bebida',name,re.I):
        continue
    match=re.search(r'(?<![\d.,])([0-9]+(?:[.,][0-9]+)?)\s*(ml|cc|g|gr)\b',serving,re.I)
    unit=('ml' if (match and match[2].lower() in ('cc','ml')) or
          (not match and re.search(r'\d\s*(ml|cc|l|litros?)\b',qty,re.I)) else 'g')
    weight=float(match[1].replace(',','.')) if match else None
    if not weight or not 1<=weight<=1500:
        weight=None
    if weight:
        weight=round(weight,1)
    products[code]=[code,name,brand,round(energy,2),round(p,2),round(c,2),round(f,2),weight,unit]
if len(products)<100:
    sys.exit('El extracto no tiene suficientes productos')
out=Path('public/catalog/chile.json')
out.write_text(json.dumps(list(products.values()),ensure_ascii=False,separators=(',',':'))+'\n')
print(f'{len(products)} productos, {out.stat().st_size} bytes')
