module.exports=[
 {
  "id": "question",
  "text": "The blood in this artery is racing in one direction. But the top of the waveform is cut off, and the rest shows up at the bottom. Did the blood turn around?"
 },
 {
  "id": "why",
  "text": "No. Think of a fan on video. Spin it fast enough, and the blades seem to turn backward. The fan didn't change direction. The camera just isn't taking enough pictures. Pulsed Doppler has the same problem. It sends a pulse, waits, and looks again. How often it looks is called the pulse repetition frequency."
 },
 {
  "id": "limit",
  "text": "It needs at least two looks for every cycle of the shift. So the highest shift it can show is half the pulse repetition frequency. That's the Nyquist limit. Say it sends six thousand pulses a second. The limit is three kilohertz. A shift of four is too much, so it wraps to the other side. That's aliasing."
 },
 {
  "id": "depth",
  "text": "Depth makes it harder. Each pulse has to come back before the next one goes out. A deeper vessel means a longer wait, so there are fewer pulses, and a lower limit."
 },
 {
  "id": "fix",
  "text": "So how do you fix it? Start with the scale. Raising it sends pulses more often. Or drop the baseline, to give the peak more room. Still wrapping? Try a lower frequency, or a shallower window. Continuous wave Doppler never aliases, but it can't tell you how deep the signal came from."
 },
 {
  "id": "traps",
  "text": "Two exam traps. Dropping the baseline does not raise the Nyquist limit. It only shares the space differently. And in color, flow that truly reverses passes through black. Aliasing jumps straight from one bright color to the other."
 },
 {
  "id": "remember",
  "text": "Here's the line to remember. Your limit is half the pulse rate, and deeper means a lower limit. Now try the quick check. Next, we'll read the space inside the waveform."
 }
];
