"""Indicative Indian unit rates. Quantities are never inferred from image dimensions."""

import re
from checks import cost, excluded, PARTS

# Scope, low/high rupees per unit, sample quantity, unit, limitations, publisher, source
RATES = {
    "glass": (
        "Clear window glass",
        50,
        70,
        12,
        "sq ft",
        "4–6 mm plain glass only. Fitting, frame and delivery excluded.",
        "GlassQuick",
        "https://glassquick.in/glass/clear-glass/5mm-clear-glass",
    ),
    "paint": (
        "Interior repainting",
        20,
        40,
        100,
        "sq ft",
        "Premium emulsion scenario. Excludes structural repairs and leak treatment.",
        "Asian Paints",
        "https://www.asianpaints.com/resources/tools/paint-quotation-tool.html",
    ),
    "tile": (
        "Vitrified tiles",
        80,
        120,
        20,
        "sq ft",
        "Tiles only. Removal, labour and adhesives excluded.",
        "Livspace",
        "https://www.livspace.com/in/magazine/materials101-types-of-tiles",
    ),
    "water": (
        "Waterproofing",
        20,
        40,
        100,
        "sq ft",
        "Surface treatment only. Excludes structural and roofing work.",
        "NoBroker",
        "https://www.nobroker.in/painting-services/asian-paints-painting-cost-calculator",
    ),
    "body": (
        "Car dent repair",
        2050,
        2850,
        1,
        "panel",
        "Mumbai panel repair benchmark. Excludes replacement, sensors and hidden damage.",
        "GoMechanic",
        "https://gomechanic.in/mumbai/car-dent-paint",
    ),
    "leak": (
        "Visible plumbing leak",
        200,
        600,
        1,
        "point",
        "Labour for an accessible joint or tap. Parts and concealed pipework excluded.",
        "NoBroker community",
        "https://www.nobroker.in/forum/how-much-do-plumbers-charge-per-hour/",
    ),
    "windshield": (
        "Front windscreen",
        3500,
        5500,
        1,
        "unit",
        "New Delhi hatchback replacement scenario. Excludes sensor calibration.",
        "CarVaidya",
        "https://www.carvaidya.com/car-buy-windshield-glass-replacement%2Bin-new-delhi",
    ),
    "side": (
        "Car door glass",
        1800,
        3500,
        1,
        "unit",
        "New Delhi hatchback door glass scenario. Excludes regulator or door repairs.",
        "CarVaidya",
        "https://www.carvaidya.com/car-buy-windshield-glass-replacement%2Bin-new-delhi",
    ),
}
AREA = re.compile(
    r"(\d[\d,]*(?:\.\d+)?)\s*(?:sq\.?\s*(?:ft|feet)\.?|square (?:feet|foot)|ft²|sqft)\b", re.I
)
DIMS = re.compile(r"(\d+(?:\.\d+)?)\s*(?:ft|feet|\')?\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(?:ft|feet|\')", re.I)


def scopes(text):
    t = text.lower()

    def has(pattern):
        return bool(re.search(pattern, t))

    def part(key):
        return PARTS[key].search(t) and not excluded(key, t)

    if has(r"\b(?:no damage|undamaged|not damaged|damage is unclear)\b") and not has(
        r"\b(?:but|except)\b"
    ):
        return
    auto = has(
        r"\b(car|vehicle|automobile|suv|sedan|hatchback|maruti|swift|honda|hyundai|tata|toyota)\b"
    )
    glazing_damage = has(
        r"crack|shatter|smash|broken|broke|break|split|chip|damag|replac|repair|hole|fractur|bust|smashed"
    )
    if glazing_damage and part("windshield") and not has(r"rear wind"):
        yield "windshield"
    elif (
        glazing_damage
        and part("window")
        and not has(r"laminated|double.glaz|toughened|tempered|upvc frame")
    ):
        yield "side" if auto else "glass"
    if (
        has(r"\bdent(?:ed|s|ing)?\b|scratch|scuff|repaint")
        and (auto or part("bumper") or part("fender") or part("hood"))
        and not has(r"shatter|torn off|crushed|split in half")
    ):
        yield "body"
    if (
        not auto
        and (part("wall") or part("ceiling") or has(r"interior paint"))
        and has(r"paint|peel|flak|stain|discolou?r|damp|water damage|seepage")
    ):
        yield "paint"
    if has(r"\btiles?\b") and glazing_damage and not has(r"roof|ceramic|marble|granite"):
        yield "tile"
    if (part("roof") or has(r"waterproof")) and has(r"leak|waterproof|seep|damp"):
        yield "water"
    if (
        (part("plumbing") or has(r"\btap\b"))
        and has(r"leak|drip|burst")
        and not has(r"concealed|hidden")
    ):
        yield "leak"


def price_review(lines, report):
    sources, measures = {}, {}
    priced_refs = {item["ref"] for item in report["items"]}
    for i, l in enumerate(lines):
        text = l["text"]
        if l["source"] == "estimate" and i not in priced_refs:
            continue
        if l["source"] == "photo":
            if not l["analyzed"] or not l["parts"]:
                continue
            text += " " + " ".join(l["parts"])
        if l["source"] == "intake" and not text.startswith("Damage description:"):
            continue
        text = re.sub(
            r"^(?:damage description|description of damage|reported damage)\s*:?\s*",
            "",
            text,
            flags=re.I,
        )
        text = re.sub(r"\bsq\.?\s*ft\.", "sq ft", text, flags=re.I)
        for clause in re.split(r"(?<!sq\.)(?<!Rs\.)(?<=[.!?;])\s+|\n", text):
            if l["source"] == "photo":
                # Only components explicitly identified as damaged can trigger a rate.
                if not any(p.lower() in clause.lower() for p in l["parts"]):
                    continue
                clause = "Damaged " + clause
            if l["source"] == "claim" and re.match(
                r"^(?:name|policy|address|property address|claimant|date)\b", clause, re.I
            ):
                continue
            for k in scopes(clause):
                if l["source"] == "photo":
                    damaged = " ".join(l["parts"]).lower()
                    keywords = {
                        "glass": "window|glass|pane",
                        "side": "window|glass",
                        "windshield": "windshield|windscreen",
                        "body": "panel|bumper|door|fender|hood|bonnet|car|vehicle|body",
                        "leak": "plumb|pipe|tap|faucet",
                        "water": "roof|terrace|ceiling|wall",
                        "tile": "tile|floor",
                        "paint": "wall|ceiling|paint",
                    }
                    if not re.search(keywords[k], damaged):
                        continue
                sources.setdefault(k, []).append(i)
                if l["source"] == "photo":
                    continue
                if RATES[k][4] == "sq ft":
                    a, b = AREA.search(clause), DIMS.search(clause)
                    qty = float(a[1].replace(",", "")) if a else float(b[1]) * float(b[2]) if b else None
                else:
                    n = re.search(
                        r"\b(\d+)\s+(?:damaged |dented |scratched )?(?:car |body )?"
                        + RATES[k][4]
                        + r"s?\b",
                        clause,
                        re.I,
                    )
                    qty = int(n[1]) if n else None
                if qty and 0 < qty <= 100000:
                    measures.setdefault(k, {})[qty] = i
    if "side" in sources and "glass" in sources:
        sources["side"].extend(sources.pop("glass"))
    rates = []
    for k, refs in sources.items():
        label, low, high, default, unit, detail, publisher, url = RATES[k]
        quantities = measures.get(k, {})
        qty = next(iter(quantities)) if len(quantities) == 1 else default
        if len(quantities) > 1:
            report["notes"].append(
                f"Different quantities found for {label.lower()}. Confirm the area or count before using the example."
            )
        rates.append(
            dict(
                label=label,
                low=low,
                high=high,
                qty=qty,
                unit=unit,
                detail=detail,
                publisher=publisher,
                url=url,
                refs=sorted(set(refs)),
                measured=len(quantities) == 1,
            )
        )
    quote = None
    if report["totalRef"] is not None:
        ref = report["totalRef"]
        _, amount, symbol = cost(lines[ref]["text"])
        if symbol in ("₹", "") and all(i["unit"] in ("₹", "") for i in report["items"]):
            quote = dict(ref=ref, amount=amount / 100)
        else:
            report["notes"].append(
                "Non-INR amounts are preserved in source text. No currency conversion was applied."
            )
    return dict(rates=rates, quote=quote, asOf="19 Dec 2026")
