import type { Post } from '~/types'
import { getCollection } from 'astro:content'
import dayjs from 'dayjs'
import MarkdownIt from 'markdown-it'
import sanitizeHtml from 'sanitize-html'

export async function getCategories() {
  const posts = await getPosts()
  const categories = new Map<string, Post[]>()

  for (const post of posts) {
    if (post.data.categories) {
      for (const c of post.data.categories) {
        const list = categories.get(c) || []
        list.push(post)
        categories.set(c, list)
      }
    }
  }

  return categories
}

export async function getPosts(isArchivePage = false) {
  const posts = await getCollection('posts')

  posts.sort((a, b) => {
    if (isArchivePage) {
      return dayjs(a.data.pubDate).isBefore(dayjs(b.data.pubDate)) ? 1 : -1
    }

    const aDate = a.data.modDate ? dayjs(a.data.modDate) : dayjs(a.data.pubDate)
    const bDate = b.data.modDate ? dayjs(b.data.modDate) : dayjs(b.data.pubDate)

    return aDate.isBefore(bDate) ? 1 : -1
  })

  if (import.meta.env.PROD) {
    return posts.filter(post => post.data.draft !== true)
  }

  return posts
}

export function getPostId(post: Post | string) {
  const id = typeof post === 'string' ? post : post.id
  return id
    .split('/')
    .map(slugifyPathSegment)
    .join('/')
}

export function getPostPath(post: Post | string) {
  return `/posts/${getPostId(post)}/`
}

export function getPostTransitionName(post: Post | string) {
  const safe = getPostId(post).replace(/[^\w-]/g, '-')
  return `post-title-${safe}`
}

function slugifyPathSegment(segment: string) {
  return segment
    .normalize('NFKC')
    .trim()
    .toLocaleLowerCase('en-US')
    .replace(/[’']/g, '')
    .replace(/[^\p{Letter}\p{Number}.]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}

const parser = new MarkdownIt()
const postDescriptionLength = 220

export function getPostDescription(post: Post, maxLength = postDescriptionLength) {
  if (post.data.description) {
    return post.data.description.slice(0, maxLength)
  }

  const html = parser.render(post.body || '')
  const sanitized = sanitizeHtml(html, { allowedTags: [] })
  const normalized = sanitized.replace(/\s+/g, ' ').trim()
  return normalized.slice(0, maxLength)
}

export function countPostWords(post: Post): number {
  const raw = post.body || ''
  const stripped = raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*`>~\-[\]()!|_]/g, ' ')
  const cjk = (stripped.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length
  const latin = (stripped.replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu, ' ').match(/\w+/g) || []).length
  return cjk + latin
}

export interface MonthlyWordStat {
  month: string
  words: number
  posts: number
}

export function getMonthlyWordCounts(posts: Post[]): {
  months: MonthlyWordStat[]
  totalWords: number
  totalPosts: number
  maxWords: number
} {
  const monthMap = new Map<string, { words: number, posts: number }>()
  let totalWords = 0

  for (const post of posts) {
    const words = countPostWords(post)
    totalWords += words
    const ym = dayjs(post.data.pubDate).format('YYYY-MM')
    const current = monthMap.get(ym) ?? { words: 0, posts: 0 }
    current.words += words
    current.posts += 1
    monthMap.set(ym, current)
  }

  const keys = Array.from(monthMap.keys()).sort()
  const months: MonthlyWordStat[] = []

  if (keys.length > 0) {
    let cursor = dayjs(`${keys[0]}-01`)
    const end = dayjs(`${keys[keys.length - 1]}-01`)
    while (cursor.isBefore(end) || cursor.isSame(end, 'month')) {
      const ym = cursor.format('YYYY-MM')
      const entry = monthMap.get(ym) ?? { words: 0, posts: 0 }
      months.push({ month: ym, words: entry.words, posts: entry.posts })
      cursor = cursor.add(1, 'month')
    }
  }

  const maxWords = Math.max(1, ...months.map(m => m.words))
  return {
    months,
    totalWords,
    totalPosts: posts.length,
    maxWords,
  }
}

export function formatDate(date: Date, format: string = 'YYYY-MM-DD') {
  return dayjs(date).format(format)
}

export function formatEnglishDate(date: Date): string {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]
  const d = dayjs(date)
  return `${months[d.month()]} ${d.date()}, ${d.year()}`
}

export function formatChineseDate(date: Date): string {
  const d = dayjs(date)
  return `${d.year()}年${d.month() + 1}月${d.date()}日`
}

export function getPathFromCategory(
  category: string,
  category_map: { name: string, path: string }[],
) {
  const mappingPath = category_map.find(l => l.name === category)
  return mappingPath ? mappingPath.path : category
}
