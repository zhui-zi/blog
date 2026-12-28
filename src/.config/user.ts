import type { UserConfig } from '~/types'

export const userConfig: Partial<UserConfig> = {
  site: {
    title: '黑川启太',
    subtitle: '',
    author: '黑川启太',
    description: '從瘋人院逃離後重新回到社會。',
    website: 'https://keita.cc/',
    pageSize: 10,
    socialLinks: [
      { name: 'email-outline', label: 'Email', href: 'mailto:hikeita@outlook.com' },
      { name: 'school-outline', label: 'Edu Email', href: 'mailto:cjm49@columbia.edu' },
      { name: 'github', label: 'GitHub', href: 'https://github.com/zhui-zi' },
      { name: 'twitter', label: 'X', href: 'https://x.com/azhuizi' },
      { name: 'steam', label: 'Steam', href: 'https://steamcommunity.com/id/hikeita/' },
      {
        name: 'nintendo-switch',
        label: 'Switch',
        copyText: 'SW-3339-4585-7885',
        copiedLabel: '已复制',
      },
      {
        name: 'discord',
        label: 'Discord',
        href: 'https://discordapp.com/users/890138577185435688',
      },
    ],
    navLinks: [
      { name: 'Archive', href: '/archive/' },
    ],
    categoryMap: [],
    footer: [
      '© 2025–%year <a href="%website">%author</a>',
      '除非特别说明，以 <a target="_blank" rel="license noopener noreferrer" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a> 协议授权',
    ],
  },
  appearance: {
    theme: 'system',
    locale: 'zh-cn',
    colorsLight: {
      primary: '#1f1f23',
      background: '#f5f5f7',
    },
    colorsDark: {
      primary: '#d4cfc7',
      background: '#202223',
    },
    fonts: {
      header: '"Noto Serif","Noto Serif SC","Noto Serif TC","Source Han Serif SC","Songti SC","Times New Roman",serif',
      ui: '"Noto Serif","Noto Serif SC","Noto Serif TC","Source Han Serif SC","Songti SC","Times New Roman",serif',
    },
  },
  seo: {
    twitter: '',
  },
  rss: {
    fullText: true,
  },
}
