# Contributing to Trace Lab

For a missing event or a surprising readiness flag, please identify the exercise, case A or B, event ID and the conclusion you expected. Include a minimal fictional example. Keep real logs, student answers, names, credentials and account details out of issues and patches. For display problems include the browser and viewport width.

For the short walkthrough edit the source at the repository root. For the longer lesson edit `classroom/exercise.template.html`. Avoid hand-editing the generated files in `docs/`. Keep questions, scoring guidance and test expectations in sync. Document the checks you ran.

From the repository root with Python 3.10 or later, run

~~~sh
python -B harness/verify.py reference.json
python -B build.py
python -B notebook.py
python -B package_lab.py --site
python -B classroom/inspect_pair.py
~~~

The packager regenerates both HTML pages and verifies the six sessions, nine turns and event mappings. To check the classroom interface use Node 22 and Playwright Core 1.56.1 with its corresponding Chromium browser. After installing the dependencies, run `node classroom/check.cjs`. For the original lab see the [browser instructions](README.md#reproduction). Run these scripts from the source checkout.

Before opening a pull request, try a blank explanation, a wrong prediction and a second attempt. For the refund task, check that no options appear until the initial explanation is recorded. Going back should preserve the initial answer. Reloading the page should clear it.

For changes to the reference data, regenerate the export with the [pinned Go harness](harness/README.md). Compare the events, turns, traces and sessions with the old export before updating checksums. A manual edit to the stored JSON does not run the evaluation views.
