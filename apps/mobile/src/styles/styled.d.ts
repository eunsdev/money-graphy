import 'styled-components/native';
import type { AppTheme } from './theme';

// styled-components 의 props.theme 자동완성/타입체크를 위해 DefaultTheme 확장.
declare module 'styled-components/native' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface DefaultTheme extends AppTheme {}
}
