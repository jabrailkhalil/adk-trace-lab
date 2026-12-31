"""Build the portable companion with only the Python standard library."""
import base64
import contextlib
import hashlib
import io
import json
from pathlib import Path
import textwrap
import zlib

root = Path(__file__).resolve().parent
raw = (root/'reference.json').read_bytes()
source = json.loads(raw)
cells = []
def md(body):
    cells.append({"cell_type":"markdown","metadata":{},"source":body.strip().splitlines(True)})
def code(body,fold=False):
    metadata = {"jupyter":{"source_hidden":True}} if fold else {}
    cells.append({"cell_type":"code","metadata": metadata,"execution_count":None,
                  "outputs":[],"source":body.strip().splitlines(True)})
md("""
# Would you score this conversation?
**Trace Lab · ADK Go** · [Jabrail (Dzhabrail) Khalilov](https://github.com/jabrailkhalil)

A shop assistant retries a price lookup, asks a person to confirm an order and receives a clipped result. Which conversations contain enough information for evaluation?

**Run the setup once.** Read each log, replace the three `None` values with your predictions, then run that cell. A wrong answer is useful here. Try to find the one event that explains the mismatch. Each exercise has a second session for comparison.

I captured the selected columns from `v_eval_turn` and `v_eval_session` using the [ADK Go test adapter](https://github.com/google/adk-go/blob/ca97e7d96849d76ee5459cce69d433e7a9f75e51/plugin/agentanalytics/views_test.go) and synthetic events. This notebook replays those results offline with Python 3.10 or newer. It needs no cloud credentials, model, pip install or warehouse.
""")
packed = '\n'.join(textwrap.wrap(base64.b64encode(zlib.compress(raw,9)).decode(),90))
code('''# Embedded JSON from the verified Go run. The compressed data is never executed.
import json, base64, zlib, hashlib
blob = """''' + packed + '''"""
payload = zlib.decompress(base64.b64decode(blob))
assert hashlib.sha256(payload).hexdigest() == "''' + hashlib.sha256(raw).hexdigest() + '''"
lab = json.loads(payload)
cases = lab["cases"]
print("ADK Go", lab["commit"][:8], "·", len(cases), "synthetic sessions")''',True)
code('''
def log(name):
    print("Time    ID   Event                                 Content")
    for e in cases[name]["events"]:
        flag = "   [truncated]" if e["is_truncated"] else ""
        print(e["timestamp"][14:19], " ", e["invocation_id"], " ",
              e["event_type"].ljust(37), json.dumps(e["content"]),
              e.get("error_message", ""), flag)

def views(name):
    c = cases[name]
    print("Row       calls  errors  loop   clipped  ready")
    for row in c["v_eval_turn"] + c["v_eval_session"]:
        print(row.get("invocation_id", "session").ljust(9),
              str(row["tool_call_count"]).ljust(6), str(row["tool_error_count"]).ljust(7),
              str(row["has_tool_loop"]).ljust(6), str(row["has_truncated_content"]).ljust(8),
              row["eval_ready"])

def trace(name):
    for turn in cases[name]["v_eval_session"][0]["trace"]["turns"]:
        for e in turn["events"]:
            print(turn["turn_id"], e["event_time"][14:19], e["content"]["role"].ljust(6),
                  json.dumps(e["content"]["parts"]))

def check(name, **predictions):
    c = cases[name]
    row = c["v_eval_session"][0]
    if None in predictions.values():
        print("Fill in your three predictions and run this cell again.")
        return
    for key, guess in predictions.items():
        actual = ([r["eval_ready"] for r in c["v_eval_turn"]]
                  if key == "turns" else row[key])
        correct = json.dumps(actual) == json.dumps(guess)
        print("Match" if correct else "Revisit", key, "· your answer", guess, "· ADK", actual)
    views(name)
''')
md("""
## 1 · A missing price

Count the starts. Will the successful retry erase the error flag? Would you still score the session? Use an integer followed by two booleans.
""")
code('log("retry")')
code('check("retry", tool_call_count=None, has_error=None, eval_ready=None)')
md("""
### Follow the result
Look between the two calls. Find the role and payload of the failed response. Compare with the same synthetic log after I remove only the error event. Does a clean-looking report prove the first attempt succeeded?
""")
code('''for name in ("retry", "no_error"):
    print(name)
    trace(name)
    views(name)''')
md("""
**Configuration experiment.** A dropped row in a saved log and a misconfigured collector are different problems. The Go validator checked two nonempty allowlists with `CreateEvalViews` enabled. Toggle the boolean and inspect its response.
""")
code('''include_tool_error = False
config = lab["allowlist"]["complete" if include_tool_error else "missing_tool_error"]
print("Accepted", config["accepted"])
print(config["error"] or "All required event kinds are present.")''')
md("""
## 2 · Waiting for a person

How many tool calls really count? What is the readiness of each invocation and of the entire session? For `turns` use a list of two booleans in i0, i1 order.
""")
code('log("approval")')
code('check("approval", tool_call_count=None, turns=None, eval_ready=None)')
md("""
### Follow the handoff

Find the request in i0 and the function response in i1. Check which tool name survives. The framework excludes `adk_request_confirmation`, `adk_request_input`, `adk_request_credential` and `transfer_to_agent` from tool counts. The dedicated human request breaks the sequence. Now inspect a separate conversation with three identical uninterrupted calls.
""")
code('''trace("approval")
print(cases["approval"]["v_eval_session"][0]["distinct_tools_used"])
log("loop")
views("loop")''')
md("""
## 3 · What was cut short?

Both turns contain a truncation flag. Which turn can still be scored? Does the session have truncated trace content? Use a pair of booleans for `turns` and booleans for the other two fields.
""")
code('log("truncated")')
code('check("truncated", turns=None, has_truncated_content=None, eval_ready=None)')
md("""
### Change one flag

I preserved the displayed price in both fixtures. Only the truncation flag on the original tool result changes. The later model request still has shortened history. Look for it in the reconstructed events.
""")
code('''for name in ("truncated", "history"):
    print(name, "· flagged events", [e["event_type"] for e in cases[name]["events"] if e["is_truncated"]])
    trace(name)
    views(name)''')
md("""
## Debrief

- [Failed response](https://github.com/google/adk-go/pull/3185) · A recovered error can be useful evidence. The trace retains a user-role function response carrying the timeout.
- [Human approval](https://github.com/google/adk-go/pull/3231) · A paused invocation and its continuation can form a complete session even when neither turn is independently scoreable.
- [Clipped data](https://github.com/google/adk-go/pull/3042) · The flag matters on events that contribute content. A clipped tool result can exclude a session while a later clean turn is still usable.

[Design discussion](https://github.com/google/adk-go/issues/2385#issuecomment-8240395069) · [Reproduction run](https://github.com/jabrailkhalil/adk-go/actions/runs/52928007054)

To regenerate the data, use the lab package's `harness/README.md`. The Go definitions emit GoogleSQL. Running them in stock SQLite without the test adapter will not work.
""")
env = {}
n = 0
for i,c in enumerate(cells):
    c['id'] = 'trace-'+str(i)
    if c['cell_type']!='code':
        continue
    n += 1
    c['execution_count']=n
    with contextlib.redirect_stdout(io.StringIO()) as out:
        exec(compile(''.join(c['source']),f'cell-{i}','exec'),env)
    if out.getvalue():
        c['outputs']=[dict(output_type='stream',name='stdout',text=out.getvalue().splitlines(True))]
with contextlib.redirect_stdout(io.StringIO()) as answers:
    env['check']('retry',tool_call_count=2,has_error=True,eval_ready=True)
    env['check']('approval',tool_call_count=1,turns=[False,False],eval_ready=True)
    env['check']('truncated',turns=[False,True],has_truncated_content=True,eval_ready=False)
assert answers.getvalue().count('Match ')==9
with contextlib.redirect_stdout(io.StringIO()) as bad:
    env['check']('approval',tool_call_count=2,turns=[True,True],eval_ready=False)
assert bad.getvalue().count('Revisit ')==3
book = dict(
    nbformat=4, nbformat_minor=5,
    metadata=dict(
        authors=[dict(name='Jabrail (Dzhabrail) Khalilov')],
        kernelspec=dict(name='python3',display_name='Python 3',language='python'),
        language_info=dict(name='python'),
    ),
    cells=cells,
)
(root/'dist').mkdir(exist_ok=True)
(root/'dist'/'Trace-Lab.ipynb').write_bytes((json.dumps(book,ensure_ascii=False,indent=1)+'\n').encode('utf8'))
print(n,"Python cells ran, 9 correct predictions and 3 negative controls passed.")
