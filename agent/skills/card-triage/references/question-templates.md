# Question templates (use with ask_question)

## §1 Hidden phone digits
Question: "<Name>'s mobile is partly hidden on the photo (<masked>). How should we reach them?"
Options:
1. "Email on the card": we write to <email>; no WhatsApp until the number is confirmed.
2. "I'll type the number": paste it; I'll check it against the digits we can see.
3. "Send another photo": I'll read the new photo the same way.

## §2 Enthusiasm with no topic
Question: "You marked <Name> as '<note>'. What were they interested in?"
Options (pick the 3 most likely from their industry):
1. "Pump/valve castings": impellers, casings, valve bodies.
2. "Machined parts": shafts, flanges, couplings.
3. "Just general": no specific part discussed.

## §3 Possible duplicate (record_capture returned a proposal)
Question: "Is <incoming name, company> the same person as <existing name, company> (captured by <rep>)? For: <evidence>. Against: <against>."
Options: "Same person" / "Different people".
Then call `decide_merge` with the answer and who gave it.

## §4 Unknown company type
Question: "What is <Company>?"
Options: "Buyer", "Supplier to us", "Competitor or their agent".

## §5 Date unclear
Question: "When you wrote '<phrase>', did you mean <resolved date>?"
Options: "Yes, <date>" / "<other date>".
