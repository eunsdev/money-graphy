import { ApiProperty } from '@nestjs/swagger';
import { UserEntity } from '../../entity/UserEntity';

/** 사용자 정보 응답 (비밀번호 등 민감 필드 제외). */
export class UserResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'lee@money.app' })
  email: string;

  @ApiProperty({ example: '이상은' })
  name: string;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  constructor(user: UserEntity) {
    this.id = user.id;
    this.email = user.email;
    this.name = user.name;
    this.createdAt = user.createdAt.toISOString();
  }
}
