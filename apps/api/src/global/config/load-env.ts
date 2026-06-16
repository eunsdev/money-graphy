/**
 * .env 로딩 (사이드 이펙트 전용 모듈).
 *
 * ⚠️ main.ts 의 **가장 첫 import** 여야 한다.
 *    이후 import 되는 모듈들(jwt.config 등)이 process.env 를 읽기 전에 먼저 채워야 하기 때문.
 *    (CommonJS 컴파일 결과에서 require 는 위→아래 순서로 실행된다.)
 */
import { config } from 'dotenv';

config();
