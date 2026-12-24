"""Creates the game's sound effects as small WAV files (no recordings needed).

Soft, musical sounds: water drops, marimba and bell tones, a light room echo,
gentle fades and no harsh buzzes. All notes come from one C major pentatonic
scale, so every sound fits with the others.

Run from the project folder:  python3 tools/make_sounds.py
Writes to android/app/src/main/res/raw/ (for the app) and preview/sounds/.
"""
import math
import os
import random
import struct
import wave

RATE = 44100
random.seed(11)

# C major pentatonic notes (Hz)
C4, D4, E4, G4, A4 = 261.63, 293.66, 329.63, 392.00, 440.00
C5, D5, E5, G5, A5 = 523.25, 587.33, 659.25, 783.99, 880.00
C6, D6, E6, G6 = 1046.50, 1174.66, 1318.51, 1567.98


def blank(seconds):
    return [0.0] * int(RATE * seconds)


def add(track, sound, start, gain=1.0):
    """Mixes `sound` into `track` starting at `start` seconds (grows track if needed)."""
    i0 = int(RATE * start)
    need = i0 + len(sound)
    if need > len(track):
        track.extend([0.0] * (need - len(track)))
    for i, s in enumerate(sound):
        track[i0 + i] += s * gain
    return track


def partials(freq, parts, seconds, attack=0.004):
    """A tone built from (ratio, loudness, decay-per-second) partials."""
    n = int(RATE * seconds)
    out = []
    for i in range(n):
        t = i / RATE
        a = min(1.0, t / attack)
        s = sum(amp * math.exp(-decay * t) * math.sin(2 * math.pi * freq * ratio * t) for ratio, amp, decay in parts)
        out.append(s * a)
    # Short fade at the very end so nothing clicks.
    tail = min(n, int(RATE * 0.02))
    for k in range(tail):
        out[n - 1 - k] *= k / tail
    return out


def marimba(freq, seconds=0.6):
    # Warm wooden tone: strong fundamental, quick-fading overtones.
    return partials(freq, [(1, 1.0, 6), (3.93, 0.18, 22), (9.2, 0.05, 45)], seconds)


def bell(freq, seconds=1.2):
    # Soft glassy bell: slow fade, gentle shimmer.
    return partials(freq, [(1, 1.0, 3.2), (2.0, 0.35, 4.5), (3.0, 0.12, 7), (4.16, 0.06, 9)], seconds, attack=0.006)


def drop(freq, seconds=0.12):
    # Water drop: a sine that quickly glides up in pitch and fades.
    n = int(RATE * seconds)
    out, phase = [], 0.0
    for i in range(n):
        t = i / RATE
        f = freq * (1 + 0.9 * (1 - math.exp(-t * 60)))
        phase += 2 * math.pi * f / RATE
        env = min(1.0, t / 0.003) * math.exp(-t * 38)
        out.append(math.sin(phase) * env)
    return out


def soften(x, amount=0.35):
    """One-pole low-pass: rounds off any sharp edges."""
    y, prev = [], 0.0
    for s in x:
        prev += (s - prev) * (1 - amount)
        y.append(prev)
    return y


def room(x, wet=0.18, seconds=0.35):
    """Small, light echo (a simple Schroeder reverb)."""
    x = x + blank(seconds)
    combs = [(1116, 0.78), (1188, 0.77), (1277, 0.76), (1356, 0.75)]
    rev = [0.0] * len(x)
    for delay, fb in combs:
        buf = [0.0] * delay
        idx = 0
        for i, s in enumerate(x):
            out = buf[idx]
            buf[idx] = s + out * fb
            idx = (idx + 1) % delay
            rev[i] += out / len(combs)
    # One all-pass to smooth the echo.
    delay, g = 556, 0.5
    buf, idx = [0.0] * delay, 0
    for i, s in enumerate(rev):
        b = buf[idx]
        buf[idx] = s + b * g
        rev[i] = b - s * g
        idx = (idx + 1) % delay
    out = [d + r * wet for d, r in zip(x, rev)]
    # Fade the echo tail out.
    tail = int(RATE * seconds)
    for k in range(tail):
        out[len(out) - 1 - k] *= k / tail
    return out


def save(path, samples, peak):
    top = max(1e-9, max(abs(s) for s in samples))
    scale = peak / top
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(s * scale * 32767)) for s in samples))


def pour():
    # Three soft water drops, a little random so it sounds natural.
    t = []
    for k, f in enumerate([G5, E5, D5]):
        add(t, drop(f * random.uniform(0.97, 1.03)), k * 0.075, gain=1.0 - k * 0.15)
    return room(soften(t), wet=0.12, seconds=0.2)


def pop():
    # A bottle is complete: a drop, then a bright two-note bell (G5 + D6).
    t = drop(C6, 0.1)
    add(t, bell(G5, 0.9), 0.03, gain=0.6)
    add(t, bell(D6, 0.8), 0.09, gain=0.45)
    return room(soften(t, 0.25), wet=0.2)


def win():
    # Rising marimba run, then a soft bell chord that rings out.
    t = []
    for k, f in enumerate([C5, E5, G5, A5, C6]):
        add(t, marimba(f, 0.5), k * 0.095, gain=0.75)
    for f, g in [(C6, 0.5), (E6, 0.4), (G6, 0.3)]:
        add(t, bell(f, 1.4), 0.5, gain=g)
    return room(soften(t, 0.2), wet=0.22, seconds=0.5)


def wrong():
    # A gentle low "boop-boop" going down: says no without sounding harsh.
    t = marimba(A4 / 2, 0.28)
    add(t, marimba(E4 / 2, 0.32), 0.13)
    return room(soften(t, 0.45), wet=0.1, seconds=0.15)


def dice():
    # Dice tumbling: quick wooden knocks that slow down, then it settles.
    t = []
    for k, at in enumerate([0.0, 0.05, 0.11, 0.18, 0.27, 0.39]):
        knock = marimba(random.choice([D5, E5, G5, A5]) * random.uniform(0.96, 1.04), 0.09)
        add(t, knock, at, gain=1.0 - k * 0.08)
    add(t, bell(C6, 0.4), 0.45, gain=0.35)
    return room(soften(t, 0.2), wet=0.1, seconds=0.15)


def hop():
    # One step: a springy "boing" with a wooden tap, clear on a phone speaker.
    t = drop(E5, 0.13)
    add(t, marimba(E6, 0.1), 0.0, gain=0.45)
    return soften(t, 0.15)


def caught():
    # A player is sent home: notes tumbling down.
    t = []
    for k, f in enumerate([G5, E5, C5, G4]):
        add(t, marimba(f, 0.22), k * 0.075, gain=0.9)
    add(t, drop(C4, 0.16), 0.32, gain=0.8)
    return room(soften(t, 0.3), wet=0.14, seconds=0.2)


def laser():
    out = []
    phase = 0.0
    n = int(RATE * 0.22)
    for i in range(n):
        u = i / n
        phase += 2 * math.pi * (1800 - 1500 * u) / RATE
        out.append(math.sin(phase) * (1 - u) ** 2 * min(1, i / 80))
    return out


SOUNDS = [('laser', laser, 0.4), ('pour', pour, 0.45), ('pop', pop, 0.6), ('win', win, 0.7), ('wrong', wrong, 0.5),
          ('dice', dice, 0.6), ('hop', hop, 0.85), ('caught', caught, 0.6)]

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    targets = [os.path.join(root, 'android/app/src/main/res/raw'), os.path.join(root, 'preview/sounds')]
    made = {name: make() for name, make, _ in SOUNDS}
    for d in targets:
        os.makedirs(d, exist_ok=True)
        for name, _, peak in SOUNDS:
            save(os.path.join(d, name + '.wav'), made[name], peak)
    print('wrote sounds to', ', '.join(targets))
