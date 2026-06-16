import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

/** 회원가입 요청. POST /api/v1/auth/signup */
export class UserSignupRequest {
  @ApiProperty({ example: 'lee@money.app', description: '이메일' })
  @IsEmail({}, { message: '올바른 이메일 형식이 아닙니다.' })
  email!: string;

  @ApiProperty({ example: 'password123', minLength: 8, maxLength: 64, description: '비밀번호(8자 이상)' })
  @IsString()
  @MinLength(8, { message: '비밀번호는 8자 이상이어야 합니다.' })
  @MaxLength(64)
  password!: string;

  @ApiProperty({ example: '이상은', maxLength: 20, description: '이름' })
  @IsString()
  @MinLength(1, { message: '이름을 입력해주세요.' })
  @MaxLength(20)
  name!: string;
}
