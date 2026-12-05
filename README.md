# King of Light - the model

This repository holds the AI model for King of Light and nothing else: the model itself, the documents that explain it, the tests that
check it, and the tables it reads.

## What is here

- `src/ai/noor-brain/` - the model. Each file is one layer (who a person is, what he remembers, what he wants, how he speaks), and each
  one carries its research and the numbers that justify its shape at the top.
- `src/ai/noor-brain/data/` - the tables the speech layer reads. Built from the corpora, not hand-written.
- `src/ai/noor-brain/parked/` - work that was built and measured and did not beat what is shipped. Kept for later, wired to nothing.
- `docs/NOOR-BRAIN-*.md` - one document per layer: what it does, what was measured, what is a design choice and not a measured result.
- `tests/noor-brain-*.ts` - the checks. Each one prints pass or fail per claim; run any of them with `npx tsx <file>`.
- `tmp/` - the one-off measurement scripts that produced the numbers in the documents. Not part of the model; kept so a number can be
  checked by running the thing that made it.

## How the work is done

Every claim in a document is backed by a run, a source, or an explicit note that it is a design choice and not a measured result. When
two measurements disagree the larger sample wins. Nothing is tuned to raise a pass rate, and a change that gains on one thing by losing
on another is not a gain.
