import type { NetworkId } from './networks.ts'
import { DAYS, engagementRate, hash, sampleResult } from './sample.ts'
import type { Variation } from './variations.ts'

export type CallId = 'publish' | 'metrics'

export interface AgentCall {
  request: object
  response: object
}

/**
 * The payload shapes are invented for this demo. Nothing here is Treg's documented schema,
 * and nothing is sent.
 */
export function buildCall(call: CallId, network: NetworkId, variation: Variation): AgentCall {
  const postId = `sim_${hash(`${network}|${variation.id}|${variation.text}`).toString(16).padStart(8, '0')}`
  if (call === 'publish') {
    return {
      request: {
        simulated: true,
        tool: 'example.publish_post',
        arguments: { network, variation: variation.letter, text: variation.text },
      },
      response: {
        simulated: true,
        posted: false,
        post_id: postId,
        post_url: null,
        message: 'Nothing was posted.',
      },
    }
  }
  const { totals } = sampleResult(network, variation)
  return {
    request: {
      simulated: true,
      tool: 'example.get_post_performance',
      arguments: { post_id: postId, days: DAYS },
    },
    response: {
      simulated: true,
      sample_data: true,
      post_id: postId,
      totals: {
        impressions: totals.impressions,
        engagement_rate: Number(engagementRate(totals).toFixed(4)),
        reactions: totals.reactions,
        comments: totals.comments,
        clicks: totals.clicks,
      },
    },
  }
}
