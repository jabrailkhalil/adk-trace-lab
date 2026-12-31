"""Semantic regression checks, Python standard library only."""
from pathlib import Path
import copy, json, hashlib
from build import records, render, HERE
from inspect_pair import describe

if not __debug__:
    raise RuntimeError('Do not pass -O')
raw=(HERE.parent/'reference.json').read_bytes()
rows=records(raw)
src=json.loads(raw)
assert (HERE.parent/'dist'/'classroom'/'index.html').read_bytes()==render().encode('utf8')
assert len(rows)==6 and sum(len(r['turns']) for r in rows)==9
expected=[
    (2,1,False,True,[True]),
    (2,0,False,True,[True]),
    (1,0,False,True,[False,False]),
    (3,0,True,True,[True]),
    (1,0,False,False,[False,True]),
    (1,0,False,True,[True,True]),
]
assert [(r['calls'],r['errors'],r['loop'],r['session'],r['turns']) for r in rows]==expected
for row in rows:
    seq=row['events']
    calls=[e for e in seq if e['kind']=='TOOL_STARTING' and e['data']['tool']!='adk_request_confirmation']
    assert len(calls)==row['calls']
    assert sum(e['kind']=='TOOL_ERROR' for e in seq)==row['errors']
    assert len({(e['id'],e['turn']) for e in seq})==len(seq)
    if row['loop']:
        assert len(calls)==3 and all(e['data']==calls[0]['data'] for e in calls)
def ev(i,j): return next(e for e in rows[i]['events'] if e['id']=='e%02d'%j)
assert ev(0,2)['part']['parts'][0]['function_response']['response']=={'error':'timeout'}
assert ev(0,2)['part']['role']=='user'
assert ev(1,2)['kind']=='TOOL_STARTING'
for i in (0,1):
    result=next(e['data']['result']['price'] for e in rows[i]['events'] if 'result' in e['data'])
    response=next(e['data']['response'] for e in rows[i]['events'] if 'response' in e['data'])
    assert result=='$24' and response=='A17 costs '+result+'.'
assert ev(2,3)['part'] is None
assert ev(2,4)['part']['parts'][0]['function_call']['name']=='adk_request_confirmation'
assert ev(2,7)['part']['parts'][0]['function_response']['response']=={'confirmed':True}
assert ev(2,4)['turn']!=ev(2,7)['turn']
for i in (4,5):
    assert ev(i,6)['part'] is None and ev(i,6)['clipped']
    assert ev(i,2)['part'] is not None and ev(i,2)['clipped']==(i==4)
a,b=src['cases']['truncated'],src['cases']['history']
assert describe(a)==([False,True],False,['e02']) and describe(b)==([True,True],True,[])
ablation=copy.deepcopy(a)
ablation['events'][2]['is_truncated']=False
assert describe(ablation)==([False,True],False,[])  # frozen outputs
assert rows[2]['session'] != any(rows[2]['turns'])
assert rows[4]['session'] != any(rows[4]['turns'])
assert rows[0]['session'] and rows[0]['errors'] and rows[3]['session'] and rows[3]['loop']
assert not any(e['part'] for row in rows for e in row['events'] if e['kind']=='LLM_REQUEST')
try:
    records(raw + b" ")
except ValueError as err:
    assert 'Unexpected bytes' in str(err)
else: raise AssertionError("Changed export accepted")
# Simulate two candidate files with legitimate updated hashes but ambiguous
# row identifiers. Neither raw nor reconstructed timestamps may collide in a turn.
import build
for source in ('raw','trace'):
    wrong=copy.deepcopy(src)
    case=wrong['cases']['retry']
    events=case['events'] if source=='raw' else case['v_eval_session'][0]['trace']['turns'][0]['events']
    field='timestamp' if source=='raw' else 'event_time'
    events[1][field]=events[0][field]
    data=json.dumps(wrong).encode()
    original=build.HASH
    try:
        build.HASH=hashlib.sha256(data).hexdigest()
        records(data)
    except ValueError as err:
        assert 'Ambiguous' in str(err)
    else: raise AssertionError("Ambiguity accepted")
    finally: build.HASH=original
assert records(raw)==rows
print(json.dumps(dict(sessions=len(rows),turns=sum(len(r['turns']) for r in rows),
    raw_events=sum(len(r['events']) for r in rows),mapped_events=sum(e['part'] is not None for r in rows for e in r['events']),
    mismatched_hash_rejected=True,ambiguous_inputs_rejected=2,frozen_counterexample=True,sha256=hashlib.sha256(render().encode('utf8')).hexdigest()),indent=2))
