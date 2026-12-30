import {
  ArrowBigDown,
  ArrowBigUp,
  Bookmark,
  ChartNoAxesColumn,
  Ellipsis,
  Globe,
  Heart,
  MessageCircle,
  Music2,
  Repeat2,
  Send,
  Share2,
  ThumbsUp,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { splitReddit, type NetworkId } from '../lib/networks.ts'

function RichText({ text, bullets = false }: { text: string; bullets?: boolean }) {
  const shown = bullets ? text.replace(/^- /gm, '• ') : text
  const parts = shown.split(/(https?:\/\/\S+|(?<![\p{L}\p{N}])[#@][\p{L}\p{N}_]+)/u)
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <span className="link" key={index}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  )
}

const Avatar = () => (
  <span className="avatar" aria-hidden="true">
    YN
  </span>
)

function Post({ children, clamp }: { children: ReactNode; clamp: boolean }) {
  return (
    <p className="post-text" dir="auto" data-clamp={clamp}>
      {children}
    </p>
  )
}

interface Props {
  network: NetworkId
  text: string
  feedView: boolean
}

export function NetworkCard({ network, text, feedView }: Props) {
  if (network === 'linkedin') {
    return (
      <div className="card linkedin">
        <div className="card-head">
          <Avatar />
          <div>
            <strong>Your Name</strong>
            <span>Your headline</span>
            <span>
              Now · <Globe aria-hidden="true" />
            </span>
          </div>
          <Ellipsis className="more" aria-hidden="true" />
        </div>
        <Post clamp={feedView}>
          <RichText text={text} />
        </Post>
        <div className="card-actions" aria-hidden="true">
          <span><ThumbsUp />Like</span>
          <span><MessageCircle />Comment</span>
          <span><Repeat2 />Repost</span>
          <span><Send />Send</span>
        </div>
      </div>
    )
  }

  if (network === 'x') {
    return (
      <div className="card x">
        <Avatar />
        <div className="x-main">
          <div className="x-head">
            <strong>Your Name</strong>
            <span>@yourhandle · now</span>
          </div>
          <Post clamp={feedView}>
            <RichText text={text} />
          </Post>
          <div className="card-actions" aria-hidden="true">
            <MessageCircle />
            <Repeat2 />
            <Heart />
            <ChartNoAxesColumn />
            <Bookmark />
          </div>
        </div>
      </div>
    )
  }

  if (network === 'reddit') {
    const { title, body } = splitReddit(text)
    return (
      <div className="card reddit">
        <div className="reddit-head">
          <span className="avatar" aria-hidden="true">r/</span>
          <div>
            <strong>r/yourcommunity</strong>
            <span>u/yourname · now</span>
          </div>
        </div>
        <h4 dir="auto">{title}</h4>
        {body && (
          <Post clamp={feedView}>
            <RichText text={body} bullets />
          </Post>
        )}
        <div className="card-actions" aria-hidden="true">
          <span><ArrowBigUp />Vote<ArrowBigDown /></span>
          <span><MessageCircle />Reply</span>
          <span><Share2 />Share</span>
        </div>
      </div>
    )
  }

  return (
    <div className="card tiktok">
      <div className="tiktok-frame" aria-hidden="true">Your video</div>
      <div className="tiktok-caption">
        <strong>@yourhandle</strong>
        <Post clamp={feedView}>
          <RichText text={text} />
        </Post>
        <span className="tiktok-sound" aria-hidden="true">
          <Music2 />
          original sound
        </span>
      </div>
      <div className="tiktok-rail" aria-hidden="true">
        <Avatar />
        <Heart />
        <MessageCircle />
        <Bookmark />
        <Share2 />
      </div>
    </div>
  )
}
