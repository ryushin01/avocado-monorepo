// 정적 데모 빌드에서 `next-auth/providers/credentials` 대신 쓴다. 설정을 그대로 돌려줘 authorize를 브라우저에서 부를 수 있게 한다.
export type CredentialsConfig = {
  authorize: (credentials: Record<string, string> | undefined) => Promise<{ id: string } | null>;
};

export default function CredentialsProvider<T extends CredentialsConfig>(config: T): T {
  return config;
}
