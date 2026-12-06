# ✈︎ Pilot Mental Math

Quick mental-math drills for pilots, made for a phone or tablet in the cockpit.

**Open the app:** https://paulromainah64-debug.github.io/pilot-mental-math/

## Features

- **Questions are generated at random**, so you rarely see the same one twice.
- **23 topics** that you can switch on or off:
  - **Basic maths:** times tables, addition, subtraction, multiplication tricks (×11, ×5, ×9, ×25, squares ending in 5, near 100…), division (÷3, ÷6, ÷1.5, ÷25…), percentages and factors (×0.8, ÷0.8…), time (decimal hours, ETA).
  - **Aviation:** unit conversions, time/speed/distance (base factor), fuel planning (fuel used, endurance, holding time before diverting), IAS → TAS and ISA, descent (rate of descent, top of descent, height on a 3° path, slopes), the 1 in 60 rule, wind components (clock method and thirds method), drift, rate-one turns, QNH and altimetry, heading arithmetic.
  - **Planning formulas:** PET and PNR, endurance / range / fuel required, pressure and density altitude, glide ratio and glide distance.
- **Three modes:**
  - **Practice:** no clock.
  - **Timed:** a countdown on every question.
  - **Sprint:** as many correct answers as you can in 1, 2, 3 or 5 minutes. Your best score is saved.
- **Three difficulty levels:** Easy, Normal and Hard.
- **Aircraft profiles:** enter your aircraft's cruise TAS, approach speed, fuel flow, fuel unit, usable fuel and final reserve. Speed, fuel, descent, drift and turn questions then use those numbers. You can also choose random values.
- **Answer margin for aviation and planning:** Precise, Relaxed (default, about ±8 %: ±5 kt, ±3 min, ±2 NM, ±100 ft, ±3°) or Wide (double). Basic maths stays exact.
- **Rule-of-thumb answers are accepted:** you don't need the exact value. After each answer, the app shows the quick method and the exact result.
- **Stats:** accuracy and average time for each topic, plus a "Weak spots" button that selects your 3 weakest topics.
- **Times tables section:** choose which tables to revise (2 to 20, or the hard ones: 6, 7, 8, 9, 12), view them, and drill products, missing factors and division facts.
- **Built-in cheat sheet.**
- **On-screen keypad** with large keys, and three themes: Dark, Day, and red Night mode for night flying.
- **Works offline once loaded.** On your phone, open the link and choose **Add to Home Screen**. The app then opens without any network.

## Safety

Fly the aircraft first. Only practise when your workload allows it: in cruise, on autopilot, or as a passenger. The rules of thumb are for estimating and cross-checking. They do not replace flight planning, the aircraft flight manual, or your instructor.

## Files

This is a static site with no build step: `index.html`, `app.js` (the interface), `gen.js` (the question generators) and `sw.js` (the offline cache).
