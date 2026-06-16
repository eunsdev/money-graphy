import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

/** 비밀번호 해시/검증. bcryptjs(순수 JS) 사용 — 네이티브 빌드 불필요. */
@Injectable()
export class PasswordEncoder {
  private readonly rounds = 10;

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }

  matches(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }
}
