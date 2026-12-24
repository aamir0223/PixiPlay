// A picture that melts into the next one when it changes. The colors of a top
// have the same shape, so only the color seems to change.
import React, { useEffect, useState } from 'react';
import { G, Image } from 'react-native-svg';

export default function Fade({ href, ...box }) {
  const [state, setState] = useState({ from: href, to: href, shown: 1 });
  if (href !== state.to) setState({ from: state.to, to: href, shown: 0 });
  useEffect(() => {
    if (state.shown >= 1) return;
    const frame = requestAnimationFrame(() =>
      setState(s => ({ ...s, shown: Math.min(1, s.shown + 0.07) })),
    );
    return () => cancelAnimationFrame(frame);
  }, [state]);
  return (
    <G>
      {state.shown < 1 && (
        <Image href={state.from} {...box} preserveAspectRatio="none" />
      )}
      <Image
        href={state.to}
        {...box}
        opacity={state.shown}
        preserveAspectRatio="none"
      />
    </G>
  );
}
