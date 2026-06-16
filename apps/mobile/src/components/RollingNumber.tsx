import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

interface Props {
  value: number;
  format: (n: number) => string;
  fontSize?: number;
  color?: string;
  fontWeight?: TextStyle['fontWeight'];
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * 토스식 롤링 숫자. 바뀐 자릿수만 세로로 굴러가며 변한다(증가=위로, 감소=아래로).
 */
export function RollingNumber({ value, format, fontSize = 28, color = '#111827', fontWeight = '700' }: Props) {
  const text = format(value);
  const h = Math.round(fontSize * 1.25);
  const digitWidth = Math.round(fontSize * 0.6);

  return (
    <View style={styles.row}>
      {[...text].map((ch, i) =>
        /\d/.test(ch) ? (
          <RollingDigit
            key={i}
            digit={Number(ch)}
            height={h}
            width={digitWidth}
            fontSize={fontSize}
            color={color}
            fontWeight={fontWeight}
          />
        ) : (
          <Text key={i} style={{ fontSize, color, fontWeight, lineHeight: h }}>
            {ch}
          </Text>
        ),
      )}
    </View>
  );
}

interface DigitProps {
  digit: number;
  height: number;
  width: number;
  fontSize: number;
  color: string;
  fontWeight: TextStyle['fontWeight'];
}

function RollingDigit({ digit, height, width, fontSize, color, fontWeight }: DigitProps) {
  const translateY = useRef(new Animated.Value(-digit * height)).current;

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: -digit * height,
      duration: 350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [digit, height, translateY]);

  return (
    <View style={{ height, width, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        {DIGITS.map((n) => (
          <Text
            key={n}
            style={{ height, width, fontSize, color, fontWeight, lineHeight: height, textAlign: 'center' }}
          >
            {n}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
