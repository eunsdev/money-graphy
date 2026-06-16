/** user 도메인 공유 타입. (Figma 2-604 헤더 "이상은님") */

export interface User {
  id: string;
  /** 표시 이름 (예: "이상은") */
  name: string;
  email?: string;
  profileImageUrl?: string;
}
