---
name: teach
description: 'Tutor mode. Explains an engineering or architecture concept, or a finding from a review or audit, in plain language using concrete examples from this repo, then checks understanding with a short quiz. Use when the user types "teach: <topic>" or "/teach <topic>".'
argument-hint: <concept or finding to explain>
---

# Teach

Topic: $ARGUMENTS

1. **Ground it in this repo.** Find one or two real examples of the concept in the code (cite
   `file:line`). Use a good example and a problem example if both exist. Use glossary terms.
   If the topic is a finding from an earlier review or audit in this conversation, start from
   that finding.
2. **Explain in plain language,** in about 200–400 words:
   - what it is, in one sentence,
   - why it matters here (what goes wrong without it, using the repo example),
   - what "good" looks like, with a small before/after snippet adapted from the real code
     (don't edit files),
   - when **not** to apply it.
3. **Quiz.** Ask 2–3 short questions, **one at a time**, and wait for each answer. Use
   applied questions ("In `maintenance.html`, which function would you test first, and why?")
   rather than definition recall. After each answer, say what's right, correct what's not, and
   briefly explain.
4. **Close.** Give a one-line takeaway. Offer to add a glossary entry or coding-standard rule if
   the concept should become a repo convention.

Don't change any files in tutor mode.
