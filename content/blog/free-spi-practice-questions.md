---
title: "12 Free SPI Practice Questions (with Answers and Explanations)"
date: "2026-12-05"
excerpt: "Free SPI practice questions with answers: 12 original questions on Doppler, image optimization, resolution, artifacts, bioeffects and QA, each explained."
author: "SonoBuddy Team"
tags: ["registry prep", "ARDMS", "SPI", "physics", "practice questions"]
metaTitle: "12 Free SPI Practice Questions with Answers | SonoBuddy"
keyword: "SPI practice questions free"
---
Looking for SPI practice questions, free, with real explanations instead of a bare answer key? Below are 12 original multiple-choice questions written in the style of the ARDMS Sonography Principles and Instrumentation (SPI) exam. They are not real exam questions. They are built to test the same skills: predicting what happens when you change one setting, one angle or one depth.

The set leans toward Doppler and image optimization, because those are the largest areas on the current SPI content outline. You'll also see resolution, artifacts, bioeffects and quality assurance. Cover the answer, commit to a letter, then read the explanation, even when you got it right.

## Set 1: Doppler (questions 1–4)

Doppler questions on the SPI are mostly about relationships. Know the Doppler equation, **shift = 2 × f0 × v × cos θ / c**, and know that the Nyquist limit is **PRF / 2**. If those two feel shaky, read our guide to the [SPI exam formulas you actually need](/blog/spi-exam-formulas) first.

### Question 1

A sonographer measures flow with the beam parallel to a vessel (0°). Velocity and transmitted frequency stay the same, but the angle between the beam and the flow changes to 60°. What happens to the Doppler shift?

- A. It doubles
- B. It halves
- C. It stays the same
- D. It falls to zero

**Answer: B**

The shift is directly related to cos θ. Cos 0° is 1 and cos 60° is 0.5, so the shift drops to half. D is the trap: the shift falls to zero only at 90°, where cos θ = 0.

### Question 2

A pulsed-wave Doppler spectrum from a deep vessel shows aliasing. Which change is most likely to remove it?

- A. Increase the Doppler gain
- B. Switch to a higher-frequency transducer
- C. Increase the PRF (scale)
- D. Move the sample volume deeper

**Answer: C**

Raising the PRF raises the Nyquist limit (PRF / 2), so higher shifts display without wrapping. B makes things worse: a higher transmitted frequency produces a larger Doppler shift, which aliases more easily. Gain changes brightness, not the Nyquist limit.

### Question 3

Which Doppler mode cannot alias but suffers from range ambiguity?

- A. Pulsed-wave Doppler
- B. Color Doppler
- C. Power Doppler
- D. Continuous-wave Doppler

**Answer: D**

Continuous-wave Doppler transmits and receives all the time, so there is no PRF and no Nyquist limit. The trade-off is that it can't tell you where along the beam the signal came from. Power Doppler is the distractor: it doesn't display aliasing either, but it uses pulses, so it does know depth.

### Question 4

A pulsed Doppler system operates at a PRF of 6,000 Hz. What is the highest Doppler shift it can display without aliasing?

- A. 12,000 Hz
- B. 6,000 Hz
- C. 3,000 Hz
- D. 1,500 Hz

**Answer: C**

The Nyquist limit is PRF / 2, so 6,000 / 2 = 3,000 Hz. Any shift above 3,000 Hz wraps around the baseline. B is the common slip: the PRF itself is not the limit. For every fix, see [how to fix aliasing on ultrasound](/blog/how-to-fix-aliasing-ultrasound).

## Set 2: Image optimization (questions 5–8)

These questions describe an image problem and ask which knob fixes it, or what a knob costs you. The best answer is usually the one that fixes the problem with the smallest trade-off. Our [ultrasound knobology guide](/blog/ultrasound-knobology) walks through every control.

### Question 5

An abdominal image is evenly too dark at every depth. Following ALARA, what should the sonographer try first?

- A. Increase the output power
- B. Increase the overall (receiver) gain
- C. Increase the TGC in the far field only
- D. Decrease the dynamic range

**Answer: B**

Receiver gain amplifies returning echoes without changing what goes into the patient, so ALARA says to try it before output power. A would also brighten the image, but it raises patient exposure. C only helps one depth, and the image is dark everywhere.

### Question 6

A sonographer increases the number of transmit focal zones from one to four. What happens?

- A. Frame rate increases
- B. Lateral resolution worsens
- C. Frame rate decreases
- D. Axial resolution improves

**Answer: C**

Each focal zone needs its own pulse down every scan line, so four zones take roughly four times as long per frame. Lateral resolution improves over a longer range, not worse. Axial resolution depends on spatial pulse length, which focal zones don't change.

### Question 7

Image depth is reduced from 16 cm to 8 cm, with all other settings unchanged. What happens to the maximum PRF and the frame rate?

- A. Both increase
- B. Both decrease
- C. PRF increases, frame rate decreases
- D. Neither changes

**Answer: A**

The system no longer has to wait for echoes from 16 cm, so each line takes about half the time. That allows a higher PRF and builds frames faster. C is tempting if you mix up the relationships, but depth is inversely related to both.

### Question 8

Which type of zoom can improve spatial resolution because the system rescans the region of interest with more scan lines?

- A. Read zoom
- B. Write zoom
- C. Both equally
- D. Neither

**Answer: B**

Write zoom is applied before the data is stored, so the system re-acquires the region of interest with more lines and pixels. Read zoom magnifies an image that's already stored, so it enlarges the same pixels without adding detail.

## Set 3: Resolution, artifacts, bioeffects and QA (questions 9–12)

These are the topics that round out the outline. They're often quick points if you know the definitions cold.

### Question 9

Which change improves axial resolution?

- A. More cycles per pulse
- B. Lower transducer frequency
- C. Shorter spatial pulse length
- D. Wider beam

**Answer: C**

Axial resolution equals spatial pulse length / 2, so a shorter pulse gives a smaller (better) number. More cycles and lower frequency both lengthen the pulse. Beam width affects lateral resolution, not axial.

### Question 10

Behind a strong reflector, the image shows several equally spaced bright lines that get weaker with depth. Which artifact is this?

- A. Mirror image
- B. Reverberation
- C. Acoustic shadowing
- D. Refraction

**Answer: B**

Reverberation happens when sound bounces back and forth between two strong reflectors (or a reflector and the transducer face), so extra echoes appear at regular intervals deeper in the image. Mirror image creates a duplicate copy of a whole structure on the far side of a strong reflector such as the diaphragm, not a ladder of lines. Our guide to [ultrasound artifacts on the SPI exam](/blog/ultrasound-artifacts-spi-exam) covers the rest.

### Question 11

Which displayed index relates to the likelihood of cavitation?

- A. Thermal index
- B. Mechanical index
- C. Duty factor
- D. Spatial pulse length

**Answer: B**

The mechanical index is linked to nonthermal effects such as cavitation. It rises with peak rarefactional pressure and falls as frequency increases. The thermal index relates to tissue heating, which is a separate bioeffect.

### Question 12

A QA phantom has a row of pins placed one above another along the direction of the beam, spaced progressively closer together. The smallest spacing at which two pins still appear as separate dots measures what?

- A. Lateral resolution
- B. Axial resolution
- C. Dead zone
- D. Sensitivity

**Answer: B**

Pins stacked along the beam's path test the ability to separate two reflectors parallel to the beam, which is axial resolution. Lateral resolution is tested with pins placed side by side, perpendicular to the beam. The dead zone is tested with pins very close to the transducer face.

## Your score, and what it means

- **10–12 correct:** your relationships are solid. Move to timed, mixed sets.
- **7–9 correct:** look at which set cost you points. That's your next study block.
- **6 or fewer:** go back to the formulas and the knobs before doing more questions.

Twelve questions is a quiz, not a diagnosis. Treat it as a pointer to your next topic.

## How to use SPI practice questions well

Practice questions help most when you use them to find gaps, not to collect scores.

1. **Commit before you look.** Pick a letter before reading the answer. A half-guess you "would have gotten" doesn't count.
2. **Read every explanation.** On right answers, check that your reason matches. A lucky guess is a weak spot.
3. **Say the relationship out loud.** "Depth up, PRF down, Nyquist down." The exam rewords the same idea many ways.
4. **Track misses by topic.** Five misses in Doppler and one in QA tells you where the next hour goes.
5. **Practice the clock.** The SPI gives you about 110 questions in 2 hours, so roughly a minute each. Do at least a few full-length timed runs before exam day.

For the full study plan, read [how to pass the ARDMS SPI exam on your first try](/blog/how-to-pass-ardms-spi-exam-first-try).

## Keep going with Registry Prep

These 12 questions are a sample of the format. Registry Prep has **370+ SPI practice questions**, each with a **detailed explanation and a hint** so you can work toward the answer before revealing it.

- **3 full-length SPI mocks**, each **110 questions in 2 hours**, with a question grid, flagging, a review screen and auto-submit when time runs out.
- A **24-question SPI Artifact Drill** for the artifact questions that trip people up.
- **Study Mode** by category, so you can drill Doppler or image optimization on its own.
- **Progress tracking** that shows your accuracy, streak and weak categories, plus an exam-date countdown.

The free plan includes **one Quick 10 a day**, about 5 minutes. Pro unlocks everything across all 9 registries: $39.99 a year, or $79.99 one-time for Pro Lifetime. Study on iPhone, Android or the web, and your progress syncs to your account.

**[Start free](/prep)** and do today's Quick 10.

<!-- FAQ -->
Q: Are these real SPI exam questions?
A: No. They are original questions written in the SPI style to practice the same skills. Real ARDMS exam questions are confidential.
Q: How many questions are on the SPI exam?
A: The SPI has about 110 multiple-choice questions in 2 hours, which includes a short survey. It's scored on a 300–700 scale, and 555 passes.
Q: What topics should SPI practice questions focus on?
A: Doppler concepts and image optimization are the largest areas on the September 2023 SPI outline. Also cover resolution, artifacts, bioeffects and quality assurance, and check the official outline on ardms.org.
Q: How many SPI practice questions should I do before the exam?
A: There's no magic number. Aim to cover every outline topic, review every explanation, and take a few full-length timed mocks until your scores are steady.
Q: Where can I get more free SPI practice questions?
A: Registry Prep gives you one free Quick 10 a day, about 5 minutes of questions with explanations. Pro adds 370+ SPI questions, 3 full-length mocks and a 24-question Artifact Drill.
