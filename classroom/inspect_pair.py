"""Run in Python 3.10+ after making your prediction. Read-only, no cloud."""
from pathlib import Path
import json


def describe(example):
    session, = example["v_eval_session"]
    turns = example["v_eval_turn"]
    in_trace={(t["turn_id"],e["event_time"]) for t in session["trace"]["turns"]
              for e in t["events"]}
    clipped=[event["event_id"] for event in example["events"]
             if event["is_truncated"]
             and (event["invocation_id"], event["timestamp"]) in in_trace]
    return [row["eval_ready"] for row in turns], session["eval_ready"], clipped


if __name__ == "__main__":
    cases=json.loads((Path(__file__).resolve().parents[1]/"reference.json").read_bytes())["cases"]
    for label, name in [("A","truncated"), ("B","history")]:
        turns, ready, ids=describe(cases[name])
        print(label,"turns",turns,"session",ready,"clipped events in trace",ids)
