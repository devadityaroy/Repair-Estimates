"""Conservative, inspectable comparisons over source lines. All references index the evidence list."""

import re
from datetime import datetime
from decimal import Decimal

LABELS = {
    "name": (
        "Claimant name",
        r"(?:claimant|insured|policy\s*holder|customer)(?:[’\']s)?(?: name)?|name of insured",
    ),
    "policy": ("Policy number", r"policy(?:\s*(?:number|no\.?|id|#))?"),
    "date": ("Date of loss", r"date of (?:loss|incident|accident)|(?:incident|loss|accident) date"),
    "address": (
        "Property address",
        r"(?:property|risk|incident|loss|site|service) (?:address|location)|location of loss",
    ),
    "claimId": ("Claim number", r"claim\s*(?:number|no\.?|id|#)"),
    "vin": ("Vehicle ID", r"vin(?: number)?|vehicle identification number"),
}
COMPONENTS = {
    "roof": r"roof(?:s|ing)?|shingles?|flashing|terrace",
    "gutter": r"gutters?|downspouts?",
    "siding": r"siding|cladding",
    "window": r"windows?|windowpanes?|glazing|panes?",
    "ceiling": r"ceilings?",
    "wall": r"walls?|drywall|plasterboard|sheetrock",
    "floor": r"floors?|flooring|carpets?|hardwood|laminate",
    "door": r"doors?",
    "fence": r"fenc(?:e|es|ing)",
    "deck": r"deck(?:s|ing)?",
    "plumbing": r"pipe(?:s|work)?|plumbing|faucets?",
    "cabinet": r"cabinets?|cabinetry",
    "foundation": r"foundations?",
    "HVAC": r"hvac|air condition(?:er|ing)|furnace",
    "bumper": r"bumpers?",
    "windshield": r"windshields?|windscreens?",
    "mirror": r"mirrors?",
    "hood": r"hood|bonnet",
    "fender": r"fenders?|quarter panels?",
    "headlight": r"headlights?|headlamps?",
    "tail light": r"tail ?(?:light|lamp)s?",
    "wheel": r"wheels?|tires?|tyres?|rims?",
    "engine": r"engine",
    "trunk": r"trunk|tailgate",
    "airbag": r"air ?bags?",
    "sensor": r"sensors?",
}
PARTS = {k: re.compile(r"\b(?:" + v + r")\b", re.I) for k, v in COMPONENTS.items()}
PRICE = re.compile(
    r"(?<![\d.,/])(?P<neg>\(?-?)\s*(?P<symbol>USD|INR|Rs\.?|GBP|EUR|CAD|AUD|[$₹£€])?\s*"
    r"(?P<number>(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d{1,2})?)\s*\)?\s*$",
    re.I,
)
SYMBOLS = {"RS": "₹", "RS.": "₹", "USD": "$", "INR": "₹", "GBP": "£", "EUR": "€"}
TOTAL = re.compile(
    r"^(?:(?:grand|final|estimate|estimated|repair|invoice|net|overall) )?total(?: (?:amount|cost|estimate|due|repairs?|rcv|with tax|including tax))?$|^(?:amount|balance) due$|^replacement cost value(?: \(rcv\))?$",
    re.I,
)


def normalized(key, value):
    if key == "date":
        forms = set()
        for fmt in [
            "%Y-%m-%d",
            "%Y/%m/%d",
            "%m/%d/%Y",
            "%d/%m/%Y",
            "%d-%m-%Y",
            "%m-%d-%Y",
            "%B %d, %Y",
            "%b %d, %Y",
            "%d %B %Y",
            "%d %b %Y",
        ]:
            try:
                forms.add(datetime.strptime(value, fmt).date())
            except ValueError:
                pass
        return forms
    s = re.sub(r"[^\w]+", " ", value.casefold()).strip()
    if key == "address":
        for long, short in [
            ("street", "st"),
            ("road", "rd"),
            ("avenue", "ave"),
            ("lane", "ln"),
            ("drive", "dr"),
            ("boulevard", "blvd"),
        ]:
            s = re.sub(r"\b" + long + r"\b", short, s)
    if key == "name":
        s = " ".join(sorted(s.split()))
    return {s.replace(" ", "")} if s else set()


def fields(lines):
    result = {}
    for i, line in enumerate(lines):
        for key, (_, pattern) in LABELS.items():
            match = re.match(r"^(?:" + pattern + r")\s*(?:[:#\-]\s*|\s+)(.+)$", line["text"], re.I)
            if not match:
                continue
            value = match[1].strip()
            if key in ("policy", "claimId", "vin"):
                value = value.split()[0]
                if not any(c.isdigit() for c in value):
                    continue
            if normalized(key, value):
                result.setdefault(key, []).append((i, value))
            break
    return result


def cost(text):
    text = re.sub(r"\s*/-\s*$", "", text)
    text = re.sub(r"\s+-\s+(?=(?:Rs\.?|INR|[₹$£€]|\d))", " ", text, flags=re.I)
    match = PRICE.search(text)
    if not match:
        return None
    label = text[: match.start()].rstrip(" :.-\t")
    if not label or not re.search("[A-Za-z]", label):
        return None
    # Accept plain integers only when the line looks like a price, not a phone, date or ID.
    if not (
        match["symbol"]
        or "." in match["number"]
        or "," in match["number"]
        or TOTAL.fullmatch(label)
        or re.search(
            r"\b(?:claimed|claim amount|amount of loss|estimated loss|sub[ -]?total|labou?r|materials?|repairs?|replac(?:e|ement)|installation|remove|paint(?:ing)?|gst|tax|discount|parts?|charges?|services?|fees?)\b",
            label,
            re.I,
        )
    ):
        return None
    unit = (match["symbol"] or "").upper()
    cents = int(Decimal(match["number"].replace(",", "")) * 100)
    if match["neg"] or re.search(r"\b(?:discount|credit|less)\b", label, re.I):
        cents = -cents
    return label, cents, SYMBOLS.get(unit, unit)


def money(cents, symbol):
    amount = f"{abs(cents) // 100}"
    if symbol == "₹" and len(amount) > 3:
        head = amount[:-3]
        amount = ",".join(
            ([head[0]] if len(head) % 2 else [])
            + [head[i : i + 2] for i in range(len(head) % 2, len(head), 2)]
            + [amount[-3:]]
        )
    else:
        amount = f"{int(amount):,}"
    return f"{'-' if cents < 0 else ''}{symbol}{amount}.{abs(cents) % 100:02d}"


def excluded(part, text):
    for m in PARTS[part].finditer(text):
        left = text[: m.start()].lower()
        right = text[m.end() :].lower()
        if re.search(
            r"\b(?:no|without) (?:visible |reported |other |apparent )?(?:damage to (?:the )?)?(?:(?:front|rear|left|right|interior|exterior) )?$",
            left,
        ):
            return True
        if re.match(
            r" (?:is |was |appears? )?(?:undamaged|unaffected|intact|fine|not damaged|has no damage)\b",
            right,
        ):
            return True
    return False


def compare(lines, notes):
    findings, passed, items = [], [], []

    def alert(kind, title, detail, refs):
        findings.append(dict(kind=kind, title=title, detail=detail, refs=list(dict.fromkeys(refs))))

    extracted = fields(lines)
    for key, values in extracted.items():
        i, value = values[0]
        for j, other in values[1:]:
            if not normalized(key, value).intersection(normalized(key, other)):
                alert(
                    "Mismatch",
                    LABELS[key][0] + " differs",
                    f"Compare “{value}” with “{other}”. Check the original records before combining them.",
                    [i, j],
                )
            else:
                passed.append(dict(label=LABELS[key][0] + " agrees", refs=[i, j]))
    if any(l["source"] == "claim" for l in lines) and not any(len(v) > 1 for v in extracted.values()):
        notes.append("No shared labeled identity or loss fields were found to compare.")

    totals, claimed, subtotals = [], [], []
    for i, line in enumerate(lines):
        if line["source"] not in ("estimate", "claim"):
            continue
        price = cost(line["text"])
        if not price:
            continue
        label, cents, unit = price
        if line["source"] == "claim":
            if re.fullmatch(
                r"(?:total )?(?:amount claimed|claimed amount|claim amount|amount of loss|estimated loss)",
                label,
                re.I,
            ):
                claimed.append((i, cents, unit))
        elif TOTAL.fullmatch(label):
            totals.append((i, cents, unit))
        elif re.search(r"\bsub[ -]?total\b", label, re.I):
            subtotals.append((i, cents, unit))
        elif not re.match(
            r"^(?:previous balance|deposit paid|amount paid|policy limit|amount claimed|claim amount|date|page|policy no|claim no)\b",
            label,
            re.I,
        ):
            items.append(
                dict(ref=i, label=label, cents=cents, unit=unit, matches=[], mentions=[], parts=[])
            )

    units = {u for _, _, u in totals + claimed + subtotals if u} | {
        x["unit"] for x in items if x["unit"]
    }
    symbol = next(iter(units)) if len(units) == 1 else ""
    has_estimate = any(l["source"] == "estimate" for l in lines)
    if not units:
        symbol = "₹"
        if items or totals:
            notes.append("Unmarked amounts are assumed to be INR. Confirm the currency.")
    if has_estimate and not items:
        notes.append(
            "No priced repair lines were identified. Check the estimate layout, currency and amounts manually."
        )
    if has_estimate and len(units) > 1:
        notes.append("Multiple currencies or currency symbols found. No totals compared.")
    elif has_estimate and len(totals) != 1:
        notes.append("No single labeled estimate total could be established. Check all totals manually.")
    elif has_estimate:
        t, total, _ = totals[0]
        if len(claimed) == 1:
            c, amount, _ = claimed[0]
            if total != amount:
                alert(
                    "Review",
                    "Claimed amount and estimate differ",
                    f"The estimate is {money(abs(total - amount), symbol)} {'above' if total > amount else 'below'} the claimed amount. Verify changes in scope, tax and deductibles.",
                    [c, t],
                )
            else:
                passed.append(dict(label="Claimed amount matches the estimate total", refs=[c, t]))
        if items:
            calculated = sum(x["cents"] for x in items)
            refs = [t] + [x["ref"] for x in items]
            if calculated != total:
                alert(
                    "Review",
                    "Estimate does not reconcile",
                    f"Extracted rows sum to {money(calculated, symbol)}. The printed total is {money(total, symbol)}, a difference of {money(abs(total - calculated), symbol)}. Check for missed rows, tax or adjustments.",
                    refs,
                )
            else:
                passed.append(dict(label="Extracted rows add up to the estimate total", refs=refs))

    photos = [i for i, l in enumerate(lines) if l["source"] == "photo" and l.get("analyzed")]
    narrative = [
        i
        for i, l in enumerate(lines)
        if l["source"] in ("claim", "intake")
        and not re.match(
            r"^(?:property address|claimant|policy|date of loss|address|name|location)\b",
            l["text"],
            re.I,
        )
    ]
    seen, groups = {}, {}
    for item in items:
        ref = item["ref"]
        description = re.sub(r"^\d+[.)]?\s+", "", item["label"].casefold())
        key = (description, item["cents"], item["unit"])
        if key in seen:
            alert(
                "Review",
                "Repeated estimate line",
                "Description and amount repeat. Confirm separate quantities or locations.",
                [seen[key], ref],
            )
        seen[key] = ref
        for part, pattern in PARTS.items():
            if not pattern.search(description):
                continue
            item["parts"].append(part)
            matches = [i for i in photos if pattern.search(" ".join(lines[i]["parts"]))]
            mentions = [i for i in narrative if pattern.search(lines[i]["text"])]
            denials = [i for i in mentions if excluded(part, lines[i]["text"])]
            item["matches"] = sorted(set(item["matches"] + matches))
            item["mentions"] = sorted(set(item["mentions"] + mentions))
            group = groups.setdefault(
                part, dict(refs=[], matches=matches, mentions=mentions, denials=denials)
            )
            group["refs"].append(ref)
    for part, g in groups.items():
        if g["denials"]:
            alert(
                "Review",
                f"Check the {part} work",
                "The loss description appears to exclude damage to this component, but the estimate bills for it. Confirm the scope with the adjuster.",
                g["denials"] + g["refs"] + (g["matches"] or photos),
            )
        elif not g["matches"] and photos:
            alert(
                "Evidence gap",
                f"Confirm {part} damage",
                "The photo review did not identify damage to this component. Request a closer view or an inspection note. This alone cannot rule out damage.",
                g["refs"] + g["mentions"] + photos,
            )
        elif not g["mentions"] and narrative and not photos:
            alert(
                "Evidence gap",
                f"Check {part} scope",
                "A repair is listed for this component. No matching term was found in the loss description. Check the scope before relying on this line.",
                g["refs"],
            )
        elif not g["mentions"] and g["matches"] and narrative:
            alert(
                "Evidence gap",
                f"Check {part} scope",
                "The estimate and photo observation mention this component. No corresponding term was found in the loss description.",
                g["refs"] + g["matches"],
            )
    # Compare the reported component with the photos even before a quotation arrives.
    if photos and not items:
        for part, pattern in PARTS.items():
            mentions = [
                i
                for i in narrative
                if pattern.search(lines[i]["text"])
                and re.search(
                    r"damag|crack|shatter|dented|scratch|broken|leak|stain|smashed|broke",
                    lines[i]["text"].removeprefix("Damage description:"),
                    re.I,
                )
            ]
            matches = [i for i in photos if pattern.search(" ".join(lines[i]["parts"]))]
            if not mentions:
                continue
            if any(excluded(part, lines[i]["text"]) for i in mentions):
                if matches:
                    alert(
                        "Review",
                        f"Check the {part} description",
                        "The text appears to exclude damage that the photo model identified. Inspect the original image.",
                        mentions + matches,
                    )
            elif not matches:
                alert(
                    "Evidence gap",
                    f"Confirm {part} damage",
                    "The description mentions this component, but the photo review did not identify it as damaged. Verify against the originals.",
                    mentions + photos,
                )
            else:
                passed.append(
                    dict(
                        label=f"{part.capitalize()} mentioned in both text and photo review",
                        refs=mentions + matches,
                    )
                )
    unknown = sum(not x["parts"] for x in items)
    if unknown:
        notes.append(
            f"{unknown} priced row(s) had no recognized component. Check these separately, including any fees or labor."
        )
    if any(l.get("ocr") for l in lines):
        notes.append(
            "OCR was used. Confirm transcribed text and amounts against the highlighted source pages."
        )
    if not photos and any(l["source"] == "photo" for l in lines):
        notes.append("Visual comparison was unavailable. Review every photo manually.")
    return dict(
        findings=findings,
        passed=passed,
        items=items,
        notes=notes,
        lines=lines,
        totalRef=totals[0][0] if len(totals) == 1 else None,
        fields=[
            dict(label=LABELS[k][0], value=v, ref=i)
            for k, values in extracted.items()
            for i, v in values
        ],
    )
