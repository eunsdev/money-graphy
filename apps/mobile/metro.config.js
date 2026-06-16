// Expo Router + pnpm 모노레포용 Metro 설정.
//
// ⚠️ @nx/expo 의 withNxMetro 커스텀 리졸버는 expo-router 의 require.context('./src/app')
//    상대경로(./src/app/index)를 해석하지 못해 라우트가 통째로 번들에서 누락된다.
//    이 앱은 워크스페이스 lib 를 직접 import 하지 않으므로(자체 src 만 사용) expo 기본
//    리졸버만으로 충분하다. 추후 @money-graphy/* lib 가 필요하면 pnpm hoisted node_modules
//    로 해석되거나, resolver.extraNodeModules 로 매핑한다.

const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// pnpm 모노레포: 워크스페이스 루트까지 감시하고, 루트(hoisted) node_modules 도 탐색.
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// react-native-svg 트랜스포머 (svg 를 컴포넌트로 import)
config.transformer.babelTransformerPath = require.resolve('react-native-svg-transformer');
config.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg');
config.resolver.sourceExts = [...config.resolver.sourceExts, 'cjs', 'mjs', 'svg'];

// echarts/zrender 의 `import { __extends } from "tslib"` 대응.
// tslib 의 exports 가 modules/index.js 래퍼로 해석되는데, 이 래퍼는 CJS tslib.js 를
// default import 로 가져와 재export 한다. Metro 의 CJS→ESM interop 에서 그 default 가
// undefined 가 되어 `tslib.__extends` 가 터진다. → 순수 ESM(tslib.es6.js, named export)로 강제.
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'tslib') {
    return context.resolveRequest(context, 'tslib/tslib.es6.js', platform);
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
