import { UserEntity } from '../entity/UserEntity';

/**
 * 사용자 저장소 포트(인터페이스).
 * 도메인은 이 포트에만 의존하고, 실제 구현(infrastructure)은 DI 로 주입한다.
 * → v1: InMemoryUserRepository, 추후: TypeORM 구현으로 교체.
 */
export interface UserRepository {
  findById(id: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
  existsByEmail(email: string): Promise<boolean>;
  save(user: UserEntity): Promise<UserEntity>;
}

/** DI 주입 토큰. @Inject(USER_REPOSITORY) 로 사용. */
export const USER_REPOSITORY = Symbol('UserRepository');
