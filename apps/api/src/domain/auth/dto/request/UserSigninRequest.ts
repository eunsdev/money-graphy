import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

/** 로그인 요청. POST /api/v1/auth/signin */
export class UserSigninRequest {
  @ApiProperty({ example: 'lee@money.app', description: '이메일' })
  @IsEmail({}, { message: '올바른 이메일 형식이 아닙니다.' })
  email!: string;

  @ApiProperty({ example: 'password123', description: '비밀번호' })
  @IsString()
  @MinLength(1, { message: '비밀번호를 입력해주세요.' })
  password!: string;
}
