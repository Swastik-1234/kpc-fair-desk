# Planning a plant visit

- If the buyer mentioned travelling to India ("Visiting India in Nov?"), offer **two concrete date options** inside that window, both Mon–Sat.
- Rajkot is reached via Rajkot (Hirasar) airport or Ahmedabad (3.5 h by road); offer pickup.
- The visit is a **promise to track**: it should appear in the lead book as a visit commitment with a window.
- Treat a "?" in the rep's note as a question to confirm with the buyer, not a booking.

## Times and booking
- Use `find_slots` with the buyer's time zone (`buyerTimeZone`, e.g. `Europe/Lisbon`, `Europe/Berlin`) and offer two slots that fall inside **their** working hours. Write both times: "Tue 15 Dec, 14:30 IST (09:00 in Lisbon)".
- If `find_slots` says the calendar wasn't checked, say "subject to confirmation" rather than presenting the slots as free.
- Book only after the buyer agrees to a time (`book_meeting`, `inviteBuyer: true`, linked to the visit promise). Before that, the visit stays a promise with a window.
