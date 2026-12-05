// 정적 데모 빌드는 마이그레이션 SQL 파일을 문자열로 가져온다(next.config.ts의 "*.sql" 규칙).
declare module "*.sql" {
  const text: string;
  export default text;
}
