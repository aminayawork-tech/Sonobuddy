---
title: "The Doppler Equation in Ultrasound, Explained With Worked Examples"
date: "2026-12-05"
excerpt: "The Doppler equation in ultrasound, term by term: the cosine table, why angles stay at 60° or less, solving for velocity, worked examples and aliasing."
author: "SonoBuddy Team"
tags: ["registry prep", "ARDMS", "SPI", "physics"]
metaTitle: "Doppler Equation in Ultrasound, Explained | SonoBuddy"
keyword: "Doppler equation ultrasound"
---
The Doppler equation in ultrasound is **Δf = 2 × f0 × v × cos θ / c**. It says the Doppler shift (Δf) grows with the transmitted frequency, the blood's speed and the cosine of the angle between the beam and the flow, and shrinks as propagation speed rises. The machine runs this equation backward to turn a measured shift into a velocity, which is why your angle matters so much.

Below: each term, the relationships the SPI tests, a cosine table, why labs keep the angle at 60° or less, how angle errors distort velocity, three worked examples, the four Doppler modes compared, and how it all connects to aliasing.

## The Doppler equation, term by term

**Δf = (2 × f0 × v × cos θ) / c**

- **Δf (Doppler shift):** the difference between the transmitted and received frequency, in Hz. In diagnostic ultrasound it usually falls in the audible range, which is why you can hear Doppler.
- **2:** the sound makes a round trip. Moving blood shifts the frequency once as it receives the sound and again as it reflects it back.
- **f0 (transmitted frequency):** the operating frequency of the transducer, in Hz.
- **v (velocity):** the speed of the blood (the red blood cells reflecting the sound).
- **cos θ:** θ is the angle between the sound beam and the direction of flow.
- **c (propagation speed):** about **1540 m/s** in soft tissue.

A positive shift (received frequency higher than transmitted) means flow toward the transducer. A negative shift means flow away from it.

## The relationships to memorize

| If this goes up… | Doppler shift… |
|---|---|
| Transmitted frequency (f0) | Goes **up** (direct) |
| Blood velocity (v) | Goes **up** (direct) |
| cos θ (angle closer to 0°) | Goes **up** (direct) |
| Angle θ (toward 90°) | Goes **down** |
| Propagation speed (c) | Goes **down** (inverse) |

Double the transmitted frequency and you double the shift. That's useful for detecting slow flow, but a bigger shift also aliases more easily. Keep that trade-off in mind.

## The cosine table you need

| Angle θ | cos θ | Shift compared with 0° |
|---|---|---|
| 0° | 1.0 | 100% |
| 30° | ≈ 0.87 | ≈ 87% |
| 45° | ≈ 0.71 | ≈ 71% |
| 60° | 0.5 | 50% |
| 90° | 0 | 0% (no shift detected) |

At **0°** the beam is parallel to the flow and you measure the full shift. At **90°** the beam is perpendicular and the system detects **no shift**, even though blood is moving. That's why a vessel running straight across a linear image can look empty on color Doppler until you steer the beam.

## Why labs keep the angle at 60° or less

The machine solves for velocity:

**v = (Δf × c) / (2 × f0 × cos θ)**

Because cos θ sits in the denominator, small errors in the angle estimate matter more as cos θ gets smaller. The cosine curve is flat near 0° and steep near 90°. Past 60°, a few degrees of error cause a large velocity error. Keeping the angle at **60° or less** keeps that error manageable.

Align the angle cursor with the vessel walls or the flow direction, and follow your lab's protocol for angle placement.

## Angle-correction error, by the numbers

When you place the angle cursor, you tell the machine what θ is. If you're off by 5°, here's what happens to a true velocity of 100 cm/s.

- **True angle 65°, cursor set to 60°:** reported velocity = 100 × cos 65° / cos 60° = 100 × 0.423 / 0.5 ≈ **85 cm/s**. That's about **15% low**.
- **True angle 25°, cursor set to 20°:** reported velocity = 100 × cos 25° / cos 20° = 100 × 0.906 / 0.940 ≈ **96 cm/s**. That's about **4% low**.

The same 5° mistake costs far more at steep angles. In vascular work, where velocity cutoffs help grade stenosis, a 15% error can move a result across a threshold. That's one reason vascular protocols care so much about angle. For the clinical side, see our [RVT exam study guide](/blog/rvt-exam-study-guide).

## Worked examples

Use c = 1540 m/s. Convert MHz to Hz (1 MHz = 1,000,000 Hz) and cm/s to m/s.

### Example 1: Find the Doppler shift

f0 = 5 MHz, v = 0.5 m/s (50 cm/s), θ = 0°.

Δf = 2 × 5,000,000 × 0.5 × 1 / 1540
= 5,000,000 / 1540
≈ **3,247 Hz** (about 3.2 kHz)

Now change the angle to 60°. cos 60° = 0.5, so the shift halves to about **1,623 Hz**.

### Example 2: Solve for velocity

The system measures a shift of 2,000 Hz with f0 = 4 MHz and θ = 60°.

v = (2,000 × 1540) / (2 × 4,000,000 × 0.5)
= 3,080,000 / 4,000,000
= **0.77 m/s (77 cm/s)**

### Example 3: What doubles, what halves

The original shift is 1,000 Hz. The sonographer switches from a 2.5 MHz to a 5 MHz transducer, with the same vessel, velocity and angle. The shift doubles to **2,000 Hz**, because Δf is directly related to f0. The blood didn't speed up, and the calculated velocity stays the same, because the machine also uses the new f0 when it solves for v.

## Pulsed, color, power and continuous-wave Doppler compared

| Mode | What it shows | Depth (range) specific? | Aliasing? | Best for | Main trade-off |
|---|---|---|---|---|---|
| Pulsed-wave (PW) | Spectrum of velocities at one sample gate | Yes | Yes, above the Nyquist limit | Measuring velocities at a chosen spot | Limited maximum velocity at depth |
| Color Doppler | Mean velocity and direction, color-coded over an area | Yes | Yes | Seeing flow direction and turbulence quickly | Lower frame rate; mean, not peak, velocity |
| Power Doppler | Strength (amplitude) of the Doppler signal | Yes | Not displayed | Slow or low-volume flow; less angle-dependent | Usually no direction or velocity; prone to flash artifact |
| Continuous-wave (CW) | Spectrum of all velocities along the beam | No (range ambiguity) | No | Very high velocities | Can't tell which depth the signal came from |

CW Doppler uses separate transmit and receive elements, so it never stops transmitting. Pulsed modes use the same elements to send and listen, which gives them depth information and also a speed limit.

## The link to aliasing

Pulsed modes sample the Doppler signal once per pulse. The highest shift they can measure correctly is the **Nyquist limit = PRF / 2**. A shift above that wraps around the baseline, which is **aliasing**.

The Doppler equation tells you what makes aliasing more likely:

- **Higher f0** → bigger shift → more aliasing.
- **Faster flow** → bigger shift → more aliasing.
- **Smaller angle** (toward 0°) → bigger shift → more aliasing.
- **Deeper vessel** → lower maximum PRF → lower Nyquist limit → more aliasing.

**Example:** at 10 cm deep, the maximum PRF is about 77,000 / 10 ≈ 7,700 Hz, so the Nyquist limit is about 3,850 Hz. The 3,247 Hz shift from Example 1 displays correctly. Raise the velocity to 0.7 m/s at the same settings and the shift becomes 2 × 5,000,000 × 0.7 / 1540 ≈ 4,545 Hz, which aliases.

Fixes include raising the PRF (scale), lowering the baseline, using a lower-frequency transducer, reducing depth, or switching to CW. Our guide to [how to fix aliasing on ultrasound](/blog/how-to-fix-aliasing-ultrasound) goes through each one. For the rest of the SPI math, see [SPI exam formulas](/blog/spi-exam-formulas).

## Practice Doppler until it's automatic

Doppler concepts are one of the largest areas on the SPI under the September 2023 outline, so it's worth drilling until the relationships come instantly.

Registry Prep has **370+ SPI practice questions**, each with a **detailed explanation and a hint**. Drill Doppler in **Study Mode**, warm up with a 5-minute **Quick 10**, and test your pacing on **3 full-length SPI mocks** (110 questions, 2 hours). Pro covers all 9 registries, including **Vascular (RVT)** with 510 questions, for $39.99 a year, or $79.99 one-time for Pro Lifetime.

**[Start free](/prep)** with one Quick 10 a day. Want a quick check first? Try our [12 free SPI practice questions](/blog/free-spi-practice-questions).

<!-- FAQ -->
Q: What is the Doppler equation in ultrasound?
A: Doppler shift = (2 × f0 × v × cos θ) / c, where f0 is the transmitted frequency, v is blood velocity, θ is the angle between the beam and flow, and c is propagation speed (about 1540 m/s in soft tissue).
Q: Why is there a 2 in the Doppler equation?
A: The sound makes a round trip. Moving blood shifts the frequency once when it receives the sound and again when it reflects it back toward the transducer.
Q: Why should the Doppler angle be 60 degrees or less?
A: The machine divides by cos θ to calculate velocity. Past 60°, cos θ changes quickly, so a small error in angle placement causes a large velocity error.
Q: What happens to the Doppler shift at 90 degrees?
A: cos 90° is 0, so the system detects no Doppler shift even though blood is moving. Steer the beam or reposition the transducer to get a better angle.
Q: Which Doppler mode doesn't alias?
A: Continuous-wave Doppler has no Nyquist limit, so it doesn't alias. The trade-off is range ambiguity: it can't tell which depth along the beam the signal came from.
