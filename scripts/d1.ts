// 운영 D1 에서 한 회차의 원본 응답을 읽는다. DaleStudy Cloudflare 계정에 cf 로그인(`bunx cf auth login`)이 되어 있어야 한다.
import type { ResponseRow } from '../src/lib/csv'

const DATABASE_ID = '5b7f5ecb-24de-4b7e-b3b9-3c50f8265c42'

export async function readResponses(edition: string): Promise<ResponseRow[]> {
  const proc = Bun.spawn(
    ['bunx', 'cf', 'd1', 'query', DATABASE_ID, '--sql',
      `SELECT created_at, answers FROM responses WHERE edition = '${edition}' ORDER BY created_at`],
    { stdout: 'pipe', stderr: 'inherit' },
  )
  const out = await new Response(proc.stdout).text()
  if ((await proc.exited) !== 0) process.exit(1)

  const results = JSON.parse(out)[0].results as { created_at: string; answers: string }[]
  return results.map((r) => ({ createdAt: r.created_at, answers: JSON.parse(r.answers) }))
}
