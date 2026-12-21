---
title: "Ultrasound Knobology - What Every Control Does (and the SPI Trap for Each)"
date: "2026-12-05"
excerpt: "Ultrasound knobology explained control by control: what each knob changes, what it doesn't, the classic SPI exam trap, and a fix-this-image example for each."
author: "SonoBuddy Team"
tags: ["registry prep", "ARDMS", "SPI", "physics"]
metaTitle: "Ultrasound Knobology: Every Control Explained | SonoBuddy"
keyword: "ultrasound knobology"
---
Ultrasound knobology is the skill of knowing what each control on the machine actually changes, and what it costs you. On the SPI exam, it shows up as image optimization questions: here's a picture with a problem, which knob fixes it? Almost every wrong answer is a knob that does something real, just not the thing the image needs.

Each control below gets four parts: what it does, what it does **not** do, the classic SPI trap, and a fix-this-image example. A summary table is at the end.

## Overall gain

**What it does:** Amplifies all returning echoes equally, at every depth. The whole image gets brighter or darker.

**What it doesn't do:** It doesn't change the sound sent into the patient. It also amplifies noise along with signal, so it can't pull a weak echo out of noise.

**The SPI trap:** Questions offer "increase output power" and "increase gain" side by side. Both brighten the image. Only gain does it without raising patient exposure.

**Fix this image:** A liver looks uniformly dim from top to bottom. Raise overall gain.

## TGC (time gain compensation)

**What it does:** Adjusts amplification by depth, to make up for attenuation. Each slider controls a band of depth.

**What it doesn't do:** It doesn't change the transmitted pulse, and it's the wrong tool for a problem that's the same at every depth.

**The SPI trap:** An image with a bright band at one depth, or a dark far field, is a TGC problem, not an overall gain problem. Raising overall gain would over-brighten the parts that already look right.

**Fix this image:** The near field of a kidney looks fine but the far half fades to black. Raise the deeper TGC sliders.

## Output power (transmit power)

**What it does:** Changes the strength of the pulse sent into the patient. Stronger echoes come back, so the whole image brightens and the signal-to-noise ratio improves.

**What it doesn't do:** It doesn't change resolution or frequency.

**The SPI trap:** ALARA (as low as reasonably achievable). When an image is too dark, **raise receiver gain before output power**. When an image is too bright, the ALARA-friendly answer is often to **lower output power** rather than gain.

**Fix this image:** An obstetric image is over-bright with output set high. Lower the output power first.

## Depth

**What it does:** Sets how far into the patient the system displays. Deeper means the system waits longer for echoes on every line.

**What it doesn't do:** It doesn't change the transducer frequency or improve resolution by itself.

**The SPI trap:** Depth is inversely related to maximum PRF, frame rate and Nyquist limit. Increase depth and all three go down. Questions chain these: "depth increases, what happens to aliasing?" (More likely.)

**Fix this image:** The gallbladder sits in the top third of the screen. Reduce depth so it fills the field, and gain frame rate too.

## Focus (transmit focal zones)

**What it does:** Narrows the beam at a chosen depth, which improves lateral resolution there. Multiple focal zones narrow the beam over a longer range.

**What it doesn't do:** It doesn't change axial resolution, which depends on spatial pulse length. It doesn't brighten the image overall.

**The SPI trap:** Each extra focal zone means another pulse down every scan line, so **more focal zones lower the frame rate**. "Add focal zones" and "improve temporal resolution" pull in opposite directions.

**Fix this image:** A liver lesion at 6 cm looks smeared side to side, with the focus at 2 cm. Move the focus to the lesion.

## Frequency and transducer choice

**What it does:** Higher frequency gives a shorter wavelength and a shorter pulse, improving axial resolution, and usually a narrower beam, improving lateral resolution.

**What it doesn't do:** It doesn't increase penetration. Attenuation in soft tissue is about 0.5 dB/cm per MHz, so higher frequency loses more energy with depth.

**The SPI trap:** "Better resolution" and "better penetration" are opposite answers. A deep structure that's poorly seen calls for a **lower** frequency, even though resolution drops.

**Fix this image:** A thyroid scanned with a 3 MHz curved probe looks coarse. Switch to a high-frequency linear transducer.

## Dynamic range and compression

**What it does:** Sets how many shades of gray the display uses across the range of echo strengths. Low dynamic range (more compression of the display) means fewer shades and higher contrast. High dynamic range means more shades and a smoother, lower-contrast look.

**What it doesn't do:** It doesn't change the echoes received, the transmitted power or resolution.

**The SPI trap:** Questions ask which setting gives "more contrast" or "more shades of gray." Lower dynamic range gives more contrast. Higher dynamic range gives more gray shades.

**Fix this image:** A breast image looks washed-out and flat, with subtle borders hard to see. Lower the dynamic range to raise contrast.

## Frame rate and persistence

**What it does:** Frame rate is how many images the system makes per second, which sets temporal resolution. Persistence (frame averaging) blends several frames together for a smoother image with less noise.

**What it doesn't do:** Persistence doesn't make the system acquire frames faster. It averages what's already there, so moving structures can blur or lag.

**The SPI trap:** High persistence looks cleaner but **worsens temporal resolution**. For fast motion, such as heart valves, lower the persistence.

**Fix this image:** A fetal heart looks smeared during motion. Turn persistence down.

## Harmonics (tissue harmonic imaging)

**What it does:** Receives echoes at twice the transmitted (fundamental) frequency. Harmonics form in tissue, mostly in the strongest part of the beam, so the harmonic beam is narrower with weaker side lobes. Result: less clutter and reverberation, better contrast and lateral resolution.

**What it doesn't do:** It doesn't increase output power or fix a problem that's purely about TGC.

**The SPI trap:** The harmonic signal comes from the tissue, not the transducer's transmit. "Harmonics are generated by the transducer" is false. Some methods, such as pulse inversion, send two pulses per line, which lowers the frame rate.

**Fix this image:** A gallbladder in a large patient is full of haze and reverberation near the anterior wall. Turn on tissue harmonics.

## Spatial compounding

**What it does:** Combines frames steered from several angles into one image. Speckle and noise drop, and curved borders look smoother and more complete.

**What it doesn't do:** It doesn't improve temporal resolution or change frequency.

**The SPI trap:** Compounding reduces shadowing and enhancement. That sounds good, but those artifacts can be useful: a gallstone's shadow helps confirm it's a stone. Compounding also lowers the frame rate.

**Fix this image:** A grainy tendon image with poorly defined edges. Turn on compounding. Hunting for a stone's shadow? Turn it off.

## Zoom: read vs write

**What it does:** Enlarges a region of interest.

- **Write zoom** happens before storage. The system rescans the region with more lines and pixels, so it can improve spatial resolution.
- **Read zoom** happens after storage. It magnifies the stored pixels.

**What it doesn't do:** Read zoom doesn't add detail. It's like enlarging a photo on your phone.

**The SPI trap:** "Which zoom improves spatial resolution?" Write zoom. "Which zoom can be used on a frozen image?" Read zoom.

**Fix this image:** A small follicle looks pixelated when you zoom a frozen image. Unfreeze, write zoom over the ovary, then freeze and measure.

## Sector width

**What it does:** Sets how wide the image is.

**What it doesn't do:** It doesn't change depth or frequency.

**The SPI trap:** A narrower sector needs fewer scan lines, so frame rate goes up. If the system keeps the same number of lines instead, line density and spatial resolution go up.

**Fix this image:** A mitral valve view has a low frame rate and empty space on both sides. Narrow the sector.

## Ultrasound knobology summary table

| Control | Changes | Doesn't change | Trade-off |
|---|---|---|---|
| Overall gain | Brightness at all depths | Patient exposure, signal-to-noise | Amplifies noise too |
| TGC | Brightness at specific depths | Transmitted pulse | Easy to create bands if misset |
| Output power | Transmitted intensity, brightness, signal-to-noise | Frequency, resolution | Raises patient exposure (ALARA) |
| Depth | Displayed field, PRF, frame rate, Nyquist | Transducer frequency | Deeper = lower frame rate, more aliasing |
| Focus | Beam width at focal depth (lateral resolution) | Axial resolution | More zones = lower frame rate |
| Frequency | Axial and lateral resolution | Speed of sound | Higher = less penetration |
| Dynamic range | Number of gray shades, contrast | Received echoes, exposure | Low = more contrast, fewer shades |
| Persistence | Smoothness, noise | Acquired frame rate | Worse temporal resolution |
| Harmonics | Clutter, reverberation, contrast | Output power | Weaker signal; some methods lower frame rate |
| Compounding | Speckle, edge definition | Frequency | Lower frame rate; hides useful shadows |
| Write zoom | Lines and pixels in region | Transducer frequency | Smaller field of view; live images only |
| Read zoom | Display size | Detail (no new data) | Pixelated if overused |
| Sector width | Lines per frame or line density | Depth | Wider = lower frame rate |

## Practice knobology the way the exam tests it

The SPI describes an image and offers four knobs that all do something. Practice picking the one that fixes the problem at the smallest cost.

Registry Prep has **370+ SPI practice questions**, each with a **detailed explanation and a hint**. Use **Study Mode** to drill image optimization by category, and the **24-question SPI Artifact Drill** to connect knobs to the artifacts they cause or remove. When you're ready, take one of the **3 full-length SPI mocks** (110 questions, 2 hours).

Try one free **Quick 10** a day, or go Pro for all 9 registries: $39.99 a year, or $79.99 one-time for Pro Lifetime. **[Download SonoBuddy Registry Prep](/prep)** and test your knobology today.

Want to check yourself first? Try our [12 free SPI practice questions](/blog/free-spi-practice-questions). For the physics behind these controls, see [SPI exam formulas](/blog/spi-exam-formulas) and [ultrasound artifacts on the SPI exam](/blog/ultrasound-artifacts-spi-exam).

<!-- FAQ -->
Q: What is ultrasound knobology?
A: Knobology is knowing what each control on an ultrasound machine does, what it doesn't do, and what it costs, such as gain, TGC, output power, depth, focus, frequency and dynamic range. On the SPI it's tested through image optimization questions.
Q: What's the difference between gain and output power?
A: Gain amplifies returning echoes after they're received and doesn't change patient exposure. Output power changes the strength of the transmitted pulse, which brightens the image but raises exposure. Under ALARA, raise gain before power.
Q: Does adding focal zones lower the frame rate?
A: Yes. Each focal zone needs another pulse down every scan line, so more focal zones take longer per frame and lower the frame rate and temporal resolution.
Q: Which zoom improves resolution?
A: Write zoom, because the system rescans the region of interest with more lines and pixels before storage. Read zoom only magnifies stored pixels.
Q: What does dynamic range do on ultrasound?
A: It sets how many shades of gray are displayed. Lower dynamic range gives a higher-contrast image with fewer shades. Higher dynamic range gives more shades and lower contrast.
