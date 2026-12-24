// The big "DOTS & BOXES" lettering: white and gold with a thick blue edge.
import React from 'react';
import Svg, { Text as SvgText } from 'react-native-svg';
import { FONT } from '../text';

// The two words are placed either side of one point: Android doesn't centre a
// line made of differently coloured pieces.
const MIDDLE = 192;

export default function Title({ width }) {
  const layer = (y, white, gold, stroke) => {
    const look = {
      y,
      fontFamily: FONT,
      fontSize: 36,
      fontWeight: '900',
      ...stroke,
    };
    return (
      <>
        <SvgText {...look} x={MIDDLE} textAnchor="end" fill={white}>
          DOTS &amp;
        </SvgText>
        <SvgText {...look} x={MIDDLE + 12} textAnchor="start" fill={gold}>
          BOXES
        </SvgText>
      </>
    );
  };
  const edge = (color, strokeWidth) => ({ stroke: color, strokeWidth });
  return (
    <Svg width={width} height={(width * 58) / 360} viewBox="0 0 360 58">
      {layer(46, '#0b2a66', '#0b2a66', edge('#0b2a66', 9))}
      {layer(42, '#1f5fd0', '#b86a00', edge('#1f5fd0', 6))}
      {layer(42, '#ffffff', '#ffd23f')}
    </Svg>
  );
}
