import { randomUUID } from 'node:crypto';

/**
 * 사용자 영속화 모델.
 *
 * 현재 v1 은 인메모리 저장소를 사용하므로 ORM 데코레이터가 없는 순수 도메인 엔티티다.
 * 추후 infrastructure/database 에 TypeORM 을 도입하면 이 클래스에 매핑을 추가한다.
 * (entity 는 절대 응답에 그대로 노출하지 않고 Response DTO 로 변환한다.)
 */
export class UserEntity {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly name: string;
  readonly createdAt: Date;

  private constructor(id: string, email: string, passwordHash: string, name: string, createdAt: Date) {
    this.id = id;
    this.email = email;
    this.passwordHash = passwordHash;
    this.name = name;
    this.createdAt = createdAt;
  }

  /** 신규 사용자 생성 (id/createdAt 자동 부여). */
  static create(email: string, passwordHash: string, name: string): UserEntity {
    return new UserEntity(randomUUID(), email, passwordHash, name, new Date());
  }

  /** 영속 데이터(예: Prisma row)로부터 엔티티 복원. */
  static fromPersistence(props: {
    id: string;
    email: string;
    passwordHash: string;
    name: string;
    createdAt: Date;
  }): UserEntity {
    return new UserEntity(props.id, props.email, props.passwordHash, props.name, props.createdAt);
  }
}
