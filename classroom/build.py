"""Build a local teaching exercise from the pinned ADK Trace Lab export (Python 3.10+)."""
from pathlib import Path
import hashlib, json

HERE = Path(__file__).resolve().parent
HASH = "d11fbfb05a81457373d0e84b4683116dc837ce35847320636c7df11657c5a80c"
COMMIT = "ca97e7d96849d76ee5459cce69d433e7a9f75e51"
NAMES = ["retry", "no_error", "approval", "loop", "truncated", "history"]


def records(raw):
    if hashlib.sha256(raw).hexdigest() != HASH:
        raise ValueError("Unexpected bytes in reference.json")
    ref=json.loads(raw)
    if ref["commit"] != COMMIT or set(ref["cases"]) != set(NAMES):
        raise ValueError("Wrong reference revision or cases")
    rows=[]
    for key in NAMES:
        case=ref["cases"][key]
        session,=case['v_eval_session']
        turns=case['v_eval_turn']
        events=case['events']
        mapped={(turn['turn_id'],e['event_time']):e['content']
                for turn in session['trace']['turns'] for e in turn['events']}
        def xid(e): return (e["invocation_id"],e["timestamp"])
        raw_keys={xid(e) for e in events}
        if len(raw_keys)!=len(events) or len(mapped)!=sum(len(t["events"]) for t in session['trace']['turns']) or not set(mapped)<=raw_keys:
            raise ValueError("Ambiguous row-to-trace mapping")
        rows.append(dict(calls=session['tool_call_count'],errors=session['tool_error_count'],
                         loop=session['has_tool_loop'],session=session['eval_ready'],
                         turns=[t['eval_ready'] for t in turns],
                         events=[dict(id=e['event_id'],turn=e['invocation_id'],kind=e['event_type'],
                                 clipped=e['is_truncated'],data=e['content'],error=e.get('error_message'),
                                 part=mapped.get(xid(e))) for e in events]))
    return rows


def render():
    data=records((HERE.parent/'reference.json').read_bytes())
    template=(HERE/'exercise.template.html').read_text(encoding="utf-8")
    if template.count('@@CAPTURE@@') != 1:
        raise ValueError("Missing capture slot")
    return template.replace('@@CAPTURE@@',json.dumps(data,separators=(',',':')).replace('<',r'\u003c'))


if __name__=='__main__':
    out=HERE.parent/'dist'/'classroom'/'index.html'
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_bytes(render().encode())
    print("Built classroom/index.html from verified observations.")
