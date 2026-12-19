"""One review per process. Framed file bytes in, newline-delimited progress and report out."""

import json
import sys
import time
from checks import compare, LABELS
from pricing import price_review
from evidence import read_pdf, photo, observe, MODEL


def emit(**event):
    print(json.dumps(event, allow_nan=False), flush=True)


def review(details, files, vision=observe):
    start = time.monotonic()
    notes, lines, seen = [], [], {}
    for key, value in details.items():
        if key in (*LABELS, "description") and isinstance(value, str) and value.strip():
            label = LABELS[key][0] if key in LABELS else "Damage description"
            lines.append(dict(source="intake", text=f"{label}: {value.strip()[:1000]}"))
    if not any(files) and not details.get("description", "").strip():
        raise ValueError("Describe the damage or attach at least one photo or document.")
    if files[0] and files[0] == files[1]:
        raise ValueError(
            "The same document was submitted twice. Choose a separate claim form and estimate."
        )
    for idx, source in enumerate(["claim", "estimate"]):
        if not files[idx]:
            continue
        emit(stage=["Reading claim form", "Reading repair estimate"][idx])
        lines.extend(read_pdf(files[idx], source, notes))
    for index, data in enumerate(files[2:]):
        emit(stage=f"Inspecting photo {index + 1} of {len(files) - 2}")
        encoded = photo(data, index + 1)
        line = dict(source="photo", index=index, analyzed=False, parts=[])
        if not encoded:
            line["text"] = "Too small or low contrast for a reliable visual check."
        elif encoded in seen:
            line["text"] = f"Same resized pixels as photo {seen[encoded] + 1}. Counted once."
        else:
            seen[encoded] = index
            try:
                text, parts = vision(encoded)
                line.update(text=text, parts=parts, analyzed=True)
            except (OSError, KeyError, ValueError, TypeError):
                line["text"] = (
                    "Vision unavailable or response incomplete. Check Ollama and run npm run setup to install the model."
                )
        if not line["analyzed"]:
            notes.append(f"Photo {index + 1} · " + line["text"])
        lines.append(line)
    emit(stage="Comparing sources and verifying citations")
    report = compare(lines, notes)
    report.update(
        pricing=price_review(lines, report), model=MODEL, elapsed=round(time.monotonic() - start, 2)
    )
    for check in report["findings"] + report["passed"]:
        if not check["refs"] or not all(
            0 <= ref < len(lines) and lines[ref]["text"] for ref in check["refs"]
        ):
            raise RuntimeError("Unresolved citation")
    return report


if __name__ == "__main__":
    try:
        head = json.loads(sys.stdin.buffer.readline())
        files = [sys.stdin.buffer.read(size) for size in head["sizes"]]
        emit(report=review(head["details"], files))
    except ValueError as error:
        emit(error=str(error))
    except Exception:
        emit(
            error="The evidence could not be processed. Check that attached documents and photos are readable."
        )
