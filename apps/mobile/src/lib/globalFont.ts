import { cloneElement } from 'react';
import { Text, TextInput } from 'react-native';

const FONT_FAMILY = 'Pretendard';

/**
 * RN 의 Text/TextInput 기본 폰트를 전역으로 Pretendard 로 지정.
 * render 를 감싸 fontFamily 를 맨 앞에 주입(컴포넌트가 지정한 style 이 뒤에 와서 우선).
 * 가변폰트라 fontWeight 는 그대로 반영된다.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function patch(Component: any) {
  if (!Component || Component.__pretendardPatched) return;
  const original = Component.render;
  if (typeof original !== 'function') return;
  Component.__pretendardPatched = true;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Component.render = function (...args: any[]) {
    const element = original.apply(this, args);
    return cloneElement(element, {
      style: [{ fontFamily: FONT_FAMILY }, element.props.style],
    });
  };
}

patch(Text);
patch(TextInput);
