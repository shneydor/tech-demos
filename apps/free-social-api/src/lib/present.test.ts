import { describe, expect, test } from 'bun:test'
import replay from '../data/replay.json' with { type: 'json' }
import {
  creatorFromOutput,
  extractSearchItems,
  finiteNumber,
  hookFromText,
  mentionCount,
  postsFromOutput,
} from './present.ts'
import { transcriptHook } from './replay.ts'

const redditPage = {
  posts: [
    {
      id: 'low',
      title: 'Quiet thread',
      author: 'ada',
      url: 'https://www.reddit.com/r/space/comments/low',
      text: null,
      likes: 12,
      comments: 1,
      postedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'top',
      title: 'Roman telescope update',
      author: { handle: 'spaceporn' },
      url: 'https://www.reddit.com/r/spaceporn/comments/top',
      text: 'The mirror arrived on Tuesday. More photos tomorrow.',
      likes: 5228,
      comments: 79,
      postedAt: '2026-12-08T12:00:00Z',
    },
    {
      id: 'blank',
      title: 'Score missing',
      author: 'sam',
      url: 'https://www.reddit.com/r/test/comments/blank',
      text: '',
      likes: null,
      comments: null,
    },
  ],
}

describe('postsFromOutput', () => {
  test('sorts by score and leaves a null score unsorted to the end', () => {
    const posts = postsFromOutput('reddit', redditPage)
    expect(posts.map((post) => post.title)).toEqual([
      'Roman telescope update',
      'Quiet thread',
      'Score missing',
    ])
    expect(posts[0]?.metric).toBe(5228)
    expect(posts[2]?.metric).toBeNull()
    expect(posts[0]?.hook).toBe('The mirror arrived on Tuesday.')
    expect(posts[1]?.hook).toBeNull()
    expect(posts[0]?.author).toBe('spaceporn')
  })

  test('does not turn a null likes field into zero', () => {
    expect(finiteNumber(null)).toBeNull()
    expect(postsFromOutput('tiktok', { videos: [{ id: 'v', text: 'hello', likes: null, views: null }] })[0]?.metric).toBeNull()
  })

  test('reads a top-level array', () => {
    expect(extractSearchItems([{ id: 'a' }])).toHaveLength(1)
  })
})

describe('creatorFromOutput', () => {
  test('labels Reddit followers as total karma', () => {
    const card = creatorFromOutput('reddit', {
      handle: 'nasa',
      displayName: 'NASA',
      followers: 432305,
      postKarma: 261985,
      commentKarma: 170320,
      posts: 924,
      url: 'https://www.reddit.com/user/nasa/',
    })
    expect(card?.stats[0]).toEqual({ label: 'Total karma', value: '432.3K' })
    expect(card?.stats.find((stat) => stat.label === 'Followers')).toBeUndefined()
  })
})

describe('mentionCount', () => {
  test('404 is zero matches and a failed call is not a count', () => {
    expect(mentionCount({ posts: [] }, 404)).toBe(0)
    expect(mentionCount(null, 500)).toBeNull()
    expect(mentionCount(redditPage, 200)).toBe(3)
  })
})

describe('hookFromText', () => {
  test('uses the first sentence', () => {
    expect(hookFromText('These are the keys. The rest is later.')).toBe('These are the keys.')
  })
})

describe('replay file', () => {
  test('contains no API key', () => {
    const raw = JSON.stringify(replay)
    expect(raw.includes('monid_live_')).toBe(false)
    expect(raw.includes('sk-')).toBe(false)
  })

  test('nasa recording keeps the API score and the transcript opening', () => {
    const nasa = replay.radars.find((item) => item.topic === 'nasa')
    expect(nasa).toBeTruthy()
    const posts = postsFromOutput('reddit', nasa?.reddit.output)
    expect(posts[0]?.metric).toBe(52904)
    expect(posts[0]?.title).toContain('Roman')
    const videos = postsFromOutput('tiktok', nasa?.tiktok.output)
    expect(videos[0]?.metric).toBe(16585410)
    expect(transcriptHook(nasa!).text).toContain('standard model of the universe')
    const creators = nasa?.creators.map((run) => creatorFromOutput(
      run.endpoint.includes('reddit') ? 'reddit' : run.endpoint.includes('tiktok') ? 'tiktok' : 'youtube',
      run.output,
    ))
    expect(creators?.[0]?.stats[0]?.label).toBe('Total karma')
    expect(creators?.[2]?.stats[0]?.label).toBe('Subscribers')
  })

  test('automat-it keeps the company videos and the unfiltered other pages', () => {
    const radar = replay.radars.find((item) => item.id === 'automat-it')
    expect(radar?.topic).toBe('automat-it')
    expect(radar?.reddit.requestInput).toEqual({
      query: 'automat-it',
      limit: 5,
      postedWithin: 'all-time',
    })
    const youtube = postsFromOutput('youtube', radar?.youtube.output)
    expect(youtube.length).toBe(5)
    expect(youtube.every((post) => /automat-it/i.test(`${post.title} ${post.author}`))).toBe(true)
    expect(postsFromOutput('tiktok', radar?.tiktok.output)).toHaveLength(5)
    expect(postsFromOutput('reddit', radar?.reddit.output).every((post) => !/automat-it/i.test(post.title))).toBe(true)
    expect(transcriptHook(radar!).text).toBe("I'm Josh Hill.")
    expect(JSON.stringify(radar?.transcript?.output).toLowerCase()).toContain('pelago')
    expect(radar?.note).toContain('unfiltered')
  })

  test('automat-it vs doit international keeps company videos and unfiltered other pages', () => {
    const pair = replay.mentions.find((item) => item.id === 'automat-it-doit')
    expect(pair?.left.name).toBe('automat-it')
    expect(pair?.right.name).toBe('doit international')
    expect(pair?.left.reddit.httpStatus).toBe(404)
    expect(pair?.right.reddit.httpStatus).toBe(404)
    expect(mentionCount(pair?.left.reddit.output, 404)).toBe(0)
    const automat = postsFromOutput('youtube', pair?.left.youtube.output)
    const doit = postsFromOutput('youtube', pair?.right.youtube.output)
    expect(automat.every((post) => /automat-it/i.test(`${post.title} ${post.author}`))).toBe(true)
    expect(doit.filter((post) => /doit/i.test(`${post.title} ${post.author}`)).length).toBeGreaterThanOrEqual(4)
    expect(postsFromOutput('tiktok', pair?.left.tiktok.output)).toHaveLength(5)
    expect(postsFromOutput('tiktok', pair?.right.tiktok.output)).toHaveLength(5)
    expect(pair?.note).toContain('unfiltered')
    expect(pair?.note).toContain('at most 5')
  })

  test('every successful run has an output field', () => {
    const runs = []
    for (const radar of replay.radars) {
      runs.push(radar.reddit, radar.tiktok, radar.youtube, ...radar.creators)
      if (radar.transcript) runs.push(radar.transcript)
    }
    for (const pair of replay.mentions) {
      for (const side of [pair.left, pair.right]) {
        runs.push(side.reddit, side.tiktok, side.youtube)
      }
    }
    for (const run of runs) {
      if (run.httpStatus >= 200 && run.httpStatus < 300) {
        expect(run.output).not.toBeUndefined()
      }
      expect(run.recordedOn.length).toBeGreaterThan(0)
    }
  })
})
