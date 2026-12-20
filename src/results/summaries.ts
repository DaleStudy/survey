import type { QuestionStat } from './aggregate'

// 차트 카드의 제목과 그 아래 문장이 되는 한두 문장 요약. 첫 문장이 제목이고, 첫 문장에 나온 선택지를 차트에서 진하게 칠한다. 집계를 보고 사람이 쓴다. 키는 공유 차트 id(src/results/share.ts)와 같다.
// 숫자는 적지 않고 선택지 코드로 자리만 둔다. 집계에서 채우므로 차트와 어긋나지 않는다.
//   {a} 비율, {a+b} 합친 비율(하나만 고르는 문항에서만), {#a} 인원, {n} 답한 사람 수, {문항:a} 문항 비교에서 다른 문항의 값
// 30명보다 적게 답한 문항은 비율 대신 인원으로 쓰고, 10명보다 적으면 요약하지 않는다.
// 10%p보다 작은 차이로 순위를 매기지 않는다(highlights.ts 와 같은 기준). 이유를 짐작해 덧붙이지 않는다.
export const SUMMARIES: Record<string, Record<string, string>> = {
  '2026': {
    // 기본 정보
    status: '{employed}가 개발자로 일하고 있어요. 개발 일자리를 찾고 있는 사람은 {job_seeking}예요.',
    experience: '경력 1년 이상 6년 미만이 {1_2+3_5}로 절반을 넘어요. 10년 이상은 {10_14+15_plus}예요.',
    major: '{cs}가 컴퓨터 관련 전공이에요. 다른 이공계는 {stem}, 인문·사회·상경은 {humanities}예요.',
    role: '백엔드({backend})와 풀스택({fullstack})이 가장 많고, 프론트엔드({frontend})가 그다음이에요.',
    age: '25~34세가 {25_29+30_34}로 대부분이에요. 35세 이상은 {35_39+40_44+45_plus}예요.',
    // 일하지 않는 사람은 사는 곳을 골랐다
    region: '절반 남짓인 {seoul}가 서울에서 일하거나 지내요. 해외에서 일하거나 지내는 사람은 {abroad}예요.',
    // 일하는 곳
    employment_type: '{permanent}가 정규직이에요. 프리랜서, 창업, 계약직은 모두 합쳐 {freelance+founder+contract}예요.',
    company_type: '중소기업과 스타트업에서 일하는 사람이 {small+startup}로 절반을 넘어요. 대기업은 {large}예요.',
    company_size: '{lt_10+10_49}가 직원 50명 미만인 회사에서 일해요. 5,000명 이상인 회사는 {5000_plus}예요.',
    work_type: '{own_service}가 자사 서비스나 제품을 만들어요. SI와 SM은 합쳐서 {si+sm}예요.',
    contract_position: '{n} 중 {#prime}은 원청에서, {#sub_1+sub_2_plus}은 하청에서 일해요.',
    work_mode: '{onsite}는 매일 출근해요. 일주일에 하루 이하로 출근하거나 완전히 재택인 사람은 {remote+full_remote}예요.',
    weekly_hours: '주 40시간 이하로 일하는 사람은 {lte_40}예요. {gt_52}는 52시간 넘게 일한다고 답했어요.',
    // 보상
    salary: '3천만 원대와 4천만 원대가 합쳐서 {30_40+40_50}로 가장 많아요. 1억 원 이상은 {100_150+150_200+200_plus}예요.',
    salary_change: '{up_10_plus+up_lt_10+up_lt_5+up_lt_3+up_lt_2}가 1년 전보다 올랐어요. 5% 이상 오른 사람도 {up_10_plus+up_lt_10}예요.',
    total_comp: '절반 남짓인 {lt_20+20_30+30_40+40_50}가 5천만 원 미만이라고 답했어요. 1억 원 이상은 {100_150+150_200+200_plus}예요.',
    // 커리어
    job_satisfaction: '만족한다(4~5점)는 답이 {4+5}, 만족하지 않는다(1~2점)는 답이 {1+2}예요. 나머지 {3}는 가운데인 3점을 골랐어요.',
    job_good: '절반 가까운 {hours}가 근무 시간과 워라밸을 꼽았어요. 기술 스택과 코드 품질은 {tech}에 그쳤어요.',
    job_pain: '성장할 기회({growth})와 연봉({pay})을 가장 많이 꼽았어요.',
    first_job_route: '수시 채용으로 시작한 사람이 {rolling}로 가장 많아요. 신입 공채는 {open_recruit}, 지인 추천은 {referral}예요.',
    job_search: '지난 1년 사이 {applied+moved}가 일자리에 지원했고, {moved}는 실제로 옮기거나 취업했어요.',
    coding_test: '지원해 본 사람 중 {1_2+3_5+6_plus}가 코딩 테스트를 한 번 이상 봤어요. 세 번 이상 본 사람은 {3_5+6_plus}예요.',
    job_search_months: '{n} 모두 3개월 이상 일자리를 찾고 있어요. 그중 {#12_plus}은 1년 이상 찾고 있어요.',
    applications: '{n} 중 {#100_plus}은 100곳 이상 지원했어요. 10곳도 지원하지 않은 사람은 {#0+1_9}이에요.',
    job_search_hardest: '서류를 낸 뒤 연락이 없다는 답이 {#no_response}으로 가장 많았어요. 면접은 {#interview}, 적은 공고 수는 {#few_openings}이 꼽았어요.',
    company_criteria: '연봉({pay})과 성장할 기회({growth})를 가장 중요하게 봐요. 동료와 조직 문화를 꼽은 사람은 {culture}예요.',
    next_workplace: '국내외 빅테크({bigtech})와 대기업({large})을 가장 많이 꼽았어요. 지금 일하는 곳에 남고 싶은 사람은 {stay}예요.',
    career_concern: 'AI가 바꿀 일자리({ai})와 앞으로 나아갈 방향({direction})을 가장 많이 고민해요. 연봉을 꼽은 사람은 {pay}예요.',
    // 성장
    study_hours: '{1_2+3_5+6_10+gt_10}가 업무나 수업 밖에서도 개발 공부를 해요. 일주일에 10시간 넘게 하는 사람은 {gt_10}예요.',
    growth_activities: '절반 남짓인 {side_project}가 사이드 프로젝트를 꾸준히 했어요. 책 읽기와 컨퍼런스·밋업은 {reading}씩 꼽았어요.',
    learning_sources: '유튜브({youtube}), 뉴스레터와 큐레이션 사이트({newsletter}), SNS({social})에서 많이 접해요. AI에게 묻는다는 답도 {ai}예요.',
    // 기술
    main_language: 'TypeScript가 {typescript}로 가장 많아요. Java는 {java}, Python은 {python}예요.',
    want_language: 'Rust({rust})와 Python({python})을 가장 많이 골랐어요. TypeScript는 {typescript}예요.',
    backend_framework: 'Spring이 {spring}로 가장 많아요. Express와 FastAPI는 {express}씩이에요.',
    frontend_framework: '{react}가 React를 가장 많이 써요. 프레임워크 없이 개발하는 사람은 {none}, Vue를 가장 많이 쓰는 사람은 {vue}예요.',
    mobile_framework: '{n} 중 {#react_native}은 React Native로, {#ios_native}은 네이티브 iOS로 만들어요.',
    ai_work: '{n} 중 {#llm_app}이 LLM 앱이나 에이전트를 만들어요. 추론과 서빙 인프라를 맡은 사람은 {#serving}이에요.',
    // 올해의 주제 AI
    ai_policy: '회사가 AI 코딩 도구를 쓰라고 요구하거나 권한다는 답이 {required+provided}예요. 쓸 수 없다는 답은 {banned}예요.',
    ai_frequency: '{daily}가 매일 써요. 일주일에 몇 번 쓰는 사람까지 더하면 {daily+weekly}예요.',
    ai_model: '{claude}가 Claude를 가장 많이 써요. GPT를 가장 많이 쓰는 사람은 {gpt}예요.',
    ai_harness: 'Claude Code를 {claude_code}가 쓰고, Codex를 {codex}가 써요. ChatGPT 같은 대화형 앱에서 쓰는 사람은 {chat_app}예요.',
    ai_code_share: '절반이 넘는 {90_plus}가 코드의 90% 이상을 AI가 썼다고 답했어요. AI가 쓴 코드가 절반이 안 되는 사람은 {lt_10+10_25+25_50}예요.',
    ai_upsides: '작업 속도가 빨라졌다는 답이 {speed}예요. 낯선 영역의 일도 해낼 수 있게 됐다는 답도 {unfamiliar}예요.',
    ai_downsides: '검토할 코드가 늘었다는 답이 {review}, 실력이 줄어드는 것 같다는 답이 {skill}예요.',
    ai_outlook: '{delegate}는 일 대부분을 AI에게 맡기고 감독하게 될 것 같다고 답했어요. {replaced}는 일자리가 위태로워질 것 같다고 봤어요.',
    // 문항 비교
    'compare-workplace': '성장할 기회는 일할 곳을 고를 때 {company_criteria:growth}가 중요하게 봐요. 그런데 지금 일하는 곳에서는 만족하는 점({job_good:growth})보다 힘든 점({job_pain:growth})으로 더 많이 꼽았어요.',
    'compare-pay': '계약 연봉이 3천만 원 미만인 사람은 {salary:lt_20+20_30}인데, 지난해 총보상이 3천만 원 미만인 사람은 {total_comp:lt_20+20_30}예요.',
    'compare-ai': '{ai_upsides:speed}가 작업 속도가 빨라졌다고 했지만, {ai_downsides:review}는 검토할 코드가 늘었다고 했어요.',
    'compare-language': 'Rust를 가장 많이 쓴 사람은 {main_language:rust}지만, 내년에 더 써 보고 싶은 사람은 {want_language:rust}예요. TypeScript는 거꾸로 {main_language:typescript}에서 {want_language:typescript}로 낮아져요.',
  },
}

// 주제마다 크게 보여 주는 대표 문항과 그 숫자. 회차 ID → 섹션 id 순서다. 숫자는 요약과 같은 방식으로 집계에서 채운다.
export const LEADS: Record<string, Record<string, { question: string; figure: string }>> = {
  '2026': {
    about: { question: 'experience', figure: '{1_2+3_5}' },
    workplace: { question: 'work_mode', figure: '{onsite}' },
    compensation: { question: 'salary_change', figure: '{up_10_plus+up_lt_10+up_lt_5+up_lt_3+up_lt_2}' },
    career: { question: 'company_criteria', figure: '{pay}' },
    growth: { question: 'growth_activities', figure: '{side_project}' },
    tech: { question: 'main_language', figure: '{typescript}' },
    ai: { question: 'ai_outlook', figure: '{delegate}' },
  },
}

const SLOT = /\{(?:(n)|(#?)(?:(\w+):)?([\w+]+))\}/g

// 빈칸을 집계로 채운다. 문항 비교는 questions 에 견주는 문항을 모두 넘긴다. 없는 선택지를 가리키면 오류다(summaries.test.ts).
export function fillSlots(template: string, questions: QuestionStat[]): string {
  return template.replace(SLOT, (slot, total?: string, people?: string, question?: string, codes?: string) => {
    const q = question ? questions.find((x) => x.id === question) : questions[0]
    if (!q) throw new Error(`${slot} 의 문항이 없어요`)
    if (total) return `${q.answered.toLocaleString()}명`
    const count = codes!.split('+').reduce((sum, code) => {
      const option = q.options.find((o) => o.code === code)
      if (!option) throw new Error(`${q.id}: ${slot} 의 선택지가 없어요`)
      return sum + option.count
    }, 0)
    return people ? `${count.toLocaleString()}명` : `${Math.round((count / q.answered) * 100)}%`
  })
}

// 제목(첫 문장, 마침표 없이), 이어지는 문장, 제목에 나온 선택지 코드
export interface Summary {
  title: string
  detail?: string
  strong: Set<string>
}

export function summarize(edition: string, id: string, questions: QuestionStat[]): Summary | undefined {
  const template = SUMMARIES[edition]?.[id]
  if (!template) return undefined
  const end = template.indexOf('요. ')
  const [first, rest] = end < 0 ? [template, undefined] : [template.slice(0, end + 2), template.slice(end + 3)]
  return {
    title: fillSlots(first, questions).replace(/\.$/, ''),
    detail: rest && fillSlots(rest, questions),
    strong: new Set([...first.matchAll(SLOT)].flatMap(([, , , , codes]) => codes?.split('+') ?? [])),
  }
}
