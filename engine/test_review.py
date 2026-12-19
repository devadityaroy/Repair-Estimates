import contextlib
import io
import unittest
from pathlib import Path
from unittest.mock import Mock

import pymupdf
from PIL import Image

from checks import cost, compare, money
from review import review

SAMPLE = Path(__file__).parents[1] / "public" / "sample"
FORM = (SAMPLE / "claim.pdf").read_bytes()
ESTIMATE = (SAMPLE / "estimate.pdf").read_bytes()
PHOTO = (SAMPLE / "window.webp").read_bytes()


def run(text="", claim=b"", estimate=b"", photos=(), vision=None, **fields):
    with contextlib.redirect_stdout(io.StringIO()):
        return review(
            dict(description=text, **fields),
            [claim, estimate, *photos],
            vision or Mock(side_effect=AssertionError("unexpected model call")),
        )


def pdf(*pages):
    with pymupdf.open() as doc:
        for page in pages:
            doc.new_page().insert_text((45, 65), page)
        return doc.tobytes()


class Tests(unittest.TestCase):
    def test_input_required(self):
        with self.assertRaises(ValueError):
            run("  ", name="Test")

    def test_text_only(self):
        r = run("20 sq. ft. window shattered.")
        (rate,) = r["pricing"]["rates"]
        self.assertEqual((rate["low"] * rate["qty"], rate["high"] * rate["qty"]), (1000, 1400))
        self.assertTrue(rate["measured"])
        self.assertFalse(r["findings"])

    def test_dimensions(self):
        self.assertEqual(run("3 x 6 ft broken window")["pricing"]["rates"][0]["qty"], 18)

    def test_ambiguity(self):
        r = run("Cracked window 25 sq ft.", claim=FORM)
        self.assertFalse(r["pricing"]["rates"][0]["measured"])
        self.assertTrue(any("Different quantities" in s for s in r["notes"]))

    def test_abstention(self):
        for text in [
            "Nothing to report",
            "My window is intact",
            "No window damage",
            "A man standing by a window",
            "No damage to the car window",
            "A car accident",
            "The car hit a tree",
        ]:
            self.assertEqual(run(text)["pricing"]["rates"], [], text)

    def test_other_rates(self):
        for text, price in [
            ("Leaking tap", 200),
            ("Front bumper scratched", 2050),
            ("2 dented car panels", 2050),
            ("Peeling paint on the wall", 20),
            ("Roof leaking", 20),
            ("Broken floor tiles", 80),
            ("Windscreen cracked", 3500),
            ("Broken car window", 1800),
        ]:
            self.assertEqual(run(text)["pricing"]["rates"][0]["low"], price, text)

    def test_identity_does_not_set_price(self):
        a = run("Broken 20 sq ft window", name="Roof leaking", policy="P-123")
        b = run("Broken 20 sq ft window", name="Window broken", policy="P-124")
        self.assertEqual(a["pricing"], b["pricing"])

    def test_invalid_evidence(self):
        for bad in [dict(estimate=b"not a pdf"), dict(photos=[b"bad"]), dict(claim=FORM, estimate=FORM)]:
            with self.assertRaises(ValueError):
                run(**bad)

    def test_sample(self):
        r = run(
            claim=FORM,
            estimate=ESTIMATE,
            photos=[PHOTO],
            vision=lambda data: ("Broken window", ["window"]),
        )
        self.assertEqual(r["pricing"]["quote"]["amount"], 10320)
        self.assertEqual(len(r["findings"]), 3)
        self.assertIn("₹1,000.00", r["findings"][1]["detail"])
        self.assertTrue(all(item["matches"] for item in r["items"][:2]))
        self.assertEqual(r["items"][2]["matches"], [])
        self.assertEqual(
            {r["lines"][i]["source"] for i in r["findings"][2]["refs"]}, {"claim", "estimate", "photo"}
        )

    def test_corrected_estimate(self):
        estimate = pdf(
            "Repair estimate\nPolicy number POL-2846\nWindow replacement INR 1,320.00\nTotal INR 1,320.00"
        )
        r = run(
            claim=FORM,
            estimate=estimate,
            photos=[PHOTO],
            vision=lambda data: ("Broken window", ["window"]),
        )
        self.assertFalse(r["findings"])
        self.assertTrue(any("add up" in x["label"] for x in r["passed"]))

    def test_scan(self):
        with pymupdf.open(stream=FORM, filetype="pdf") as doc:
            image = doc[0].get_pixmap(dpi=160).tobytes("png")
        r = run(claim=image)
        self.assertTrue(any(l["ocr"] and "1,320" in l["text"] for l in r["lines"]))

    def test_duplicate(self):
        model = Mock(return_value=("A cracked pane", ["window"]))
        r = run(photos=[PHOTO, PHOTO], vision=model)
        model.assert_called_once()
        self.assertIn("Counted once", r["notes"][0])

    def test_unavailable_model(self):
        r = run(photos=[PHOTO], vision=Mock(side_effect=OSError()))
        self.assertFalse(r["pricing"]["rates"])
        self.assertTrue(any("unavailable" in s for s in r["notes"]))

    def test_blank(self):
        buf = io.BytesIO()
        Image.new("RGB", (250, 250), "white").save(buf, format="PNG")
        r = run(photos=[buf.getvalue()])
        self.assertFalse(r["pricing"]["rates"])
        self.assertIn("low contrast", r["notes"][0])

    def test_multipage_mismatch(self):
        r = run(
            claim=FORM,
            estimate=pdf(
                "Repair estimate for this address",
                "Policy number POL-999\nNew glazing INR 1320\nGrand total INR 1320",
            ),
        )
        f = r["findings"][0]
        self.assertEqual(f["title"], "Policy number differs")
        self.assertEqual(r["lines"][f["refs"][1]]["page"], 2)

    def test_currency(self):
        for text, expected in [
            ("Repair - Rs. 3,200/-", 320000),
            ("Total ₹1,23,456.78", 12345678),
            ("Credit INR 200", -20000),
            ("Labour 1200", 120000),
            ("Total 1,234.50", 123450),
        ]:
            self.assertEqual(cost(text)[1], expected)
        self.assertEqual(money(12345678, "₹"), "₹1,23,456.78")
        self.assertIsNone(cost("Policy number 4000"))

    def test_currency_separation(self):
        r = run(estimate=pdf("Repair estimate\nRoof repair USD 500.00\nGrand total USD 500.00"))
        self.assertIsNone(r["pricing"]["quote"])

    def test_duplicate_and_decimal(self):
        r = compare(
            [
                dict(source="estimate", text=t)
                for t in ["Glass INR 0.10", "Glass INR 0.10", "Tax INR 0.20", "Total INR 0.40"]
            ],
            [],
        )
        self.assertEqual([f["title"] for f in r["findings"]], ["Repeated estimate line"])

    def test_text_and_photo_disagreement(self):
        r = run("My window broke", photos=[PHOTO], vision=lambda _: ("Dented bumper", ["bumper"]))
        self.assertEqual(r["findings"][0]["kind"], "Evidence gap")
