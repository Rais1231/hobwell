# Run: quote checker review (1 January 2027)

Page: /tools/quote-analyser. 5.5 screens at 1440. Rules: trust (R-), ethics (Q-), wording (P-), journeys (GJ-).

Checked in the code, true (keep): "Your quote isn't sent to us" (public/hobwell/quote-checker.js reads text, photos
and PDFs on the device with pdf.js and Tesseract; the only fetch is optional feedback). "We don't keep the quote"
(app/api/whatsapp, app/api/inbound/quote, lib/whatsapp*.ts store only the WhatsApp opt-in). Every FAQ answer cites
Citizens Advice; examples let people see a result first; no pressure.

Proposed, tested in the browser (nothing saved), highlighted before/after at 1440 and phone:
1 Top band "Both take seconds" (speed boast; names 2 of the 3 options) -> "Or check just the price, or compare 2 or
  3 quotes." (P-043, P-022)
2 FAQ "Is a quote legally binding?" left out Citizens Advice's exceptions and never said yes -> "Yes. A quote is a
  fixed price: once you accept it, the builder can't charge more unless you agree to extra work or the quote had an
  obvious mistake. An estimate is only a guide: the final bill can be higher, but it must be reasonable." (P-046,
  P-100; Citizens Advice "if you're charged more than you expected")
3 "A good quote includes" checklist moved from the price check to under the whole-quote box (P-090).
Height 1440: 4,964 -> 4,989px; phone 6,849 -> 6,903px. No errors. Rais: "Build all 3". BUILT (lib/pages/quote-checker.ts); live vs built checked at 1440 and phone, price-result page renders, no errors.
