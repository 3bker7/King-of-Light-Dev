import json, sys, re
log = open(sys.argv[1]).read()
m = re.search(r'JSON_BEGIN\n(.*)\nJSON_END', log, re.S)
data = json.loads(m.group(1))
kid = sys.argv[2]
r = [x for x in data['results'] if x['id'] == kid][0]
# strip timing fields only; everything else is compared exactly
for k in ['msPerMonthFirst', 'msPerMonthLast', 'msPerMonthAvg']:
    r.pop(k, None)
out = {'result': r}
if 'diversity' in data: out['diversity_note'] = 'pooled across kingdoms in that run - excluded from per-kingdom compare'
print(json.dumps(out, ensure_ascii=False, sort_keys=True, indent=1))
