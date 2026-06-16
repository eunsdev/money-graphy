/**
 * 모든 API 응답의 공통 포맷.
 * 성공/실패와 무관하게 이 형태로 직렬화된다.
 *
 *   { success, code, message, data, timestamp }
 *
 * - success   : 처리 성공 여부
 * - code       : HTTP 상태 코드 (예: 200, 201, 401)
 * - message    : 사람이 읽는 메시지. 성공 시 보통 null.
 * - data       : 실제 payload. 실패 시 null.
 * - timestamp  : 응답 생성 시각 (ISO-8601)
 */
export class BaseResponse<T> {
  readonly success: boolean;
  readonly code: number;
  readonly message: string | null;
  readonly data: T | null;
  readonly timestamp: string;

  private constructor(
    success: boolean,
    code: number,
    message: string | null,
    data: T | null,
  ) {
    this.success = success;
    this.code = code;
    this.message = message;
    this.data = data;
    this.timestamp = new Date().toISOString();
  }

  static success<T>(data: T, code = 200, message: string | null = null): BaseResponse<T> {
    return new BaseResponse<T>(true, code, message, data);
  }

  static error(code: number, message: string): BaseResponse<null> {
    return new BaseResponse<null>(false, code, message, null);
  }
}
