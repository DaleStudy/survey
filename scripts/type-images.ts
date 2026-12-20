// 개발자 유형 일러스트와 대표 이미지를 만든다. 공유 미리보기(og:image)와 유형 카드에 쓴다.
// OPENAI_API_KEY=$(op read op://dev/OPENAI_DALESTUDY/credential) bun scripts/type-images.ts <출력 폴더> [slug...]
// 가로 1536×1024 로 받아 가운데를 1200×630 으로 잘라 public/types/<slug>.jpg 에 둔다(sips, macOS).
// 배경이 화면 끝까지 차게 그린다. 위아래를 비우라고 하면 장면이 직선으로 끊기고 빈 띠가 남는다.
import { mkdir } from 'node:fs/promises'
import { $ } from 'bun'

const STYLE =
  'Flat vector illustration in a consistent series style. Friendly, soft rounded shapes, gentle shading, simple friendly faces. ' +
  'Color palette: deep violet #5333E1, mint teal #24EACA, soft lavender background #F7F8FF, white, a little warm yellow accent. ' +
  'Wide landscape composition. Full-bleed scene: the setting fills the whole frame edge to edge, with no plain margins or empty bands. ' +
  'Keep faces, hands and key objects within the central 75% of the height, because the top and bottom will be cropped. ' +
  'Every person has exactly two anatomically correct hands; give each hand one clear action. ' +
  'Absolutely no text, no letters, no numbers, no logos, no code on screens (use abstract shapes instead).'

const SCENES: Record<string, string> = {
  'ai-explorer':
    'A Korean woman developer in her twenties with a ponytail and a backpack, exploring a stylized outdoor landscape of purple rocks and teal plants with a small cute robot companion. Her right hand raises a glowing compass. The robot holds an open map with both of its own hands, and her left hand reaches across to touch the map with one finger. Sparkles around them, curious and excited mood.',
  'ai-pragmatist':
    'A Korean man developer in his thirties, relaxed at a tidy desk while a small cute robot assistant hands over a finished checklist, a wall clock and a bag ready to go home, efficient and satisfied mood.',
  'careful-experimenter':
    'A Korean woman developer in her thirties with short hair and round glasses, wearing safety goggles on her head, carefully looking at a small cute robot inside a glass flask on a lab table, with a notebook, cautious curious smile.',
  'balanced-realist':
    'A Korean man developer in his thirties, calm, balancing a laptop on one side and a coffee cup with a small plant on the other side of a simple seesaw, peaceful and steady mood.',
  'handcraft-artisan':
    'A Korean man developer in his twenties as a craftsman with rolled-up sleeves and an apron at a wooden workbench typing on a mechanical keyboard, handcraft tools neatly arranged, focused and proud, no robots.',
  'steady-veteran':
    'A Korean woman developer in her late forties with shoulder-length hair and a few gray streaks, holding a warm mug and standing calmly beside a sturdy server rack shaped like a small mountain, reliable and composed, no robots.',
  home:
    'A cozy developer community meetup: about eight Korean developers of different ages and genders (women and men, twenties to fifties) sitting around a long shared table with laptops covered in small stickers, coffee mugs and snacks, chatting and smiling. On the wall behind them, a large whiteboard where colorful sticky notes are stacked into a friendly bar chart, and one person is adding a sticky note to it. Warm, collaborative study-group mood.',
  welcome:
    'Four Korean developers of different ages and genders (two women and two men, twenties to fifties) sitting around a round wooden table in a bright cozy study room, each with their own laptop and mug. They smile and wave toward the viewer, and one of them pulls out an empty cushioned chair at the front of the table to invite the viewer to join. In the center of the table, a once-dried potted plant is sprouting fresh teal leaves. Small floating hearts and sparkles, warm, equal and welcoming mood.',
  // 모든 회차 결과의 머리 그림과 공개 전 공유 미리보기. 응답이 모여 결과가 공개되는 순간
  results:
    'A bright community meetup where about six Korean developers of different ages and genders (women and men, twenties to fifties) gather in front of a large wall board and celebrate the reveal of survey results. The board shows friendly abstract charts made of colorful paper shapes: a bar chart of sticky notes, a square grid of small tiles in several colors, and a dumbbell-shaped line with two dots. One person peels off a cover sheet from the board, others clap or point at the charts with surprised, delighted faces, one holds a laptop. A few paper confetti pieces float. Warm, curious and celebratory mood.',
  // 2026 결과 화면의 머리 그림과 공유 미리보기. 첫 화면 제목(src/results/highlights.ts 의 HEADLINES)의 장면
  'results-2026':
    'A bright modern office seen from the side. In the left foreground one Korean woman developer in her thirties sits contentedly at her desk with a laptop, a mug and a small plant, looking over her shoulder with a gentle, slightly amused smile. Behind her, six Korean developers of different ages and genders with backpacks, tote bags and one small cardboard box walk away from empty desks toward a wide open doorway on the right that glows with warm light, curious and hopeful, not sad. The empty desks are tidy. Calm, thoughtful, lightly humorous mood. No confetti, no celebration, no crying, no anger.',
  default:
    'Six diverse Korean developers of different ages and genders (women and men, from twenties to fifties) standing together in a friendly row, some with laptops, one with a small cute robot, a few speech-bubble shapes with check marks above them, welcoming mood.',
}

// 자르지 않은 그림(1200×800)도 <slug>-full.jpg 로 두는 것. 결과 첫 화면에 크게 쓴다.
const FULL = new Set(['results-2026'])

const [out, ...only] = process.argv.slice(2)
if (!out) throw new Error('usage: bun scripts/type-images.ts <출력 폴더> [slug...]')
const key = process.env.OPENAI_API_KEY
if (!key) throw new Error('OPENAI_API_KEY is not set')
await mkdir(out, { recursive: true })
await mkdir('public/types', { recursive: true })

await Promise.all(
  Object.entries(SCENES)
    .filter(([slug]) => only.length === 0 || only.includes(slug))
    .map(async ([slug, scene]) => {
      const r = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'gpt-image-2', prompt: `${STYLE}\n\nScene: ${scene}`, size: '1536x1024', quality: 'medium', output_format: 'png' }),
      })
      const body = (await r.json()) as { data?: { b64_json: string }[]; error?: { message: string } }
      if (!r.ok || !body.data) return console.log(`${slug}: FAILED ${r.status} ${body.error?.message ?? ''}`)
      const raw = `${out}/${slug}.png`
      await Bun.write(raw, Buffer.from(body.data[0].b64_json, 'base64'))
      await $`sips --cropToHeightWidth 806 1536 ${raw} --out ${out}/${slug}-crop.png`.quiet()
      await $`sips -z 630 1200 -s format jpeg -s formatOptions 82 ${out}/${slug}-crop.png --out public/types/${slug}.jpg`.quiet()
      if (FULL.has(slug)) await $`sips -z 800 1200 -s format jpeg -s formatOptions 82 ${raw} --out public/types/${slug}-full.jpg`.quiet()
      console.log(`${slug}: ok`)
    }),
)
