import LimstackConfig from "../type/Config.type";

/**
 * 루트경로의 우선순위를 판단하고 절대 경로를 반환한다.
 * @param cliRoot CLI에서 제공한 루트경로
 * @param envRoot 환경변수파일에서 제공한 루트경로
 * @returns 루트경로
 */
export function resolveDocsRoot(
  cliRoot?: string,
  envRoot?: string
): string {
  throw new Error('Not implemented');
}

/**
 * 전달받은 문서루트 경로값을 통해 설정파일을 읽고 값을 검증한다.
 * @param root 루트경로
 * @returns LimstackConfig 형태의 설정값
 */
export function readDocsConfig(root: string): Promise<LimstackConfig> {
  throw new Error('Not implemented');
}
/**
 * TODO: 마크다운문서에 대한 Type 필요
 * 루트경로 아래 존재하는 자원식별
 * @param root 루트경로
 * @return
 */
export function listSources(root: string): Promise<any> {
  throw new Error('Not implemented');
}
