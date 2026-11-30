/**
 * Halden Goods — a fictional company, authored in Graphiti's data model.
 *
 * This is a recreation. Graphiti's `add_episode` was not run: the environment
 * has no LLM API key and no graph database. Fields on episodes, entities, and
 * edges match EpisodicNode, EntityNode, and EntityEdge (name, fact, episodes,
 * valid_at, invalid_at, created_at, expired_at, reference_time, group_id).
 *
 * Contradiction timestamps follow `resolve_edge_contradictions` in
 * graphiti_core/utils/maintenance/edge_operations.py: when a new fact
 * contradicts an older one and starts later, the old edge is kept,
 * `invalid_at` becomes the new edge's `valid_at`, and `expired_at` becomes
 * the ingestion time (`created_at`) of the episode that taught the change.
 *
 * Two ends are stated in the note rather than by a same-pair replacement:
 * free shipping ends as the flat-rate fact begins (those two timestamps
 * match), and the Kettle No. 1 sale and its $110 price end when the spring
 * catalog says the kettle is discontinued.
 *
 * `label`, `x`, `y`, and `focusEdge` are layout for this page. `summary` is
 * the end-state entity summary and is not rendered, so playback cannot spoil
 * a later role.
 */

export const GROUP_ID = 'halden-goods'

/** "Now" for the gallery visitor this demo was built for. */
export const NOW_ISO = '2026-11-30T12:00:00.000Z'

export const RECREATION = {
  mode: 'recreation' as const,
  library: 'graphiti',
  license: 'Apache-2.0',
  sourceUrl: 'https://github.com/getzep/graphiti',
}

const at = {
  foundingValid: '2024-02-12T12:00:00.000Z',
  foundingCreated: '2024-02-12T18:00:00.000Z',
  mayValid: '2024-05-20T12:00:00.000Z',
  mayCreated: '2024-05-20T18:00:00.000Z',
  leadValid: '2024-08-01T12:00:00.000Z',
  leadCreated: '2024-08-01T18:00:00.000Z',
  shipValid: '2024-11-18T12:00:00.000Z',
  shipCreated: '2024-11-18T18:00:00.000Z',
  shipEnd: '2025-01-01T00:00:00.000Z',
  catalogValid: '2025-03-04T12:00:00.000Z',
  catalogCreated: '2025-03-04T18:00:00.000Z',
  juneValid: '2025-06-16T12:00:00.000Z',
  juneCreated: '2025-06-16T18:00:00.000Z',
} as const

const id = {
  epFounding: 'bef446bb-c337-5ed2-9af7-6c4627b0abb9',
  epMay: 'd012c770-2266-52ce-8b84-ff2737e7f576',
  epLead: '7ba7d0f2-b47f-5bba-9538-23ef57c8b032',
  epShip: 'a990ec17-1e58-5202-ad5f-8885ec7f3444',
  epCatalog: 'dfd45519-6234-51d8-961e-047fade69e2b',
  epJune: '5d0d2746-4ee5-51a3-83a3-c5e924518edb',
  maya: '3e619fab-1a01-5339-b2a4-e04ef978bb6a',
  jonah: '26a84afa-9258-5cb1-af6b-f9c5dce0b741',
  halden: '55487a7e-3bb7-5fb7-9a3a-6b75588771c0',
  kettle1: '7c2b5c14-a55d-56cb-accf-2afae4788a0c',
  kettle2: 'dd6ff418-cf5b-5999-9c1d-6b8fbbcfcf00',
  shipping: '86f0dc46-d01d-5fef-ac2a-77dcf32c7ccb',
  founded: 'd24f2623-7e94-5c43-be14-d23427661780',
  ceoMaya: '0fd931fb-eeaa-536b-b175-4f1dc1ea7c57',
  chairMaya: '6866188c-72d1-5706-9835-f75949109c0a',
  ceoJonah: '4e187dfd-43d3-517d-899b-66d77fba1301',
  sellsK1: '8d0dbec5-9138-5d8c-a99a-51febb3af5e9',
  price89: '34dbbdd2-6904-5365-bd7c-2c0a8af1f3ec',
  price110: '3c11559a-8870-57e6-bb45-13fb0596d9e2',
  sellsK2: '176b3a04-2ab6-5d8c-8288-6c8800661c60',
  price148: '1a0d6b16-2dc0-53fe-8a94-76aee81dee9f',
  price132: 'f0f07718-5a85-573c-8288-2a560c51c8e1',
  shipFree: '32907492-2cac-59f1-8d4f-d101830904df',
  shipFlat: 'e4d8ec8f-dd8b-5cda-ae00-6ebb61127dda',
} as const

export interface Episode {
  uuid: string
  name: string
  content: string
  source: 'text'
  source_description: string
  group_id: string
  valid_at: string
  created_at: string
  entity_edges: string[]
  episode_metadata: null
  /** Edge to open in the detail pane when this episode lands. */
  focusEdge: string
}

export interface EntityNode {
  uuid: string
  name: string
  summary: string
  labels: string[]
  group_id: string
  created_at: string
  introduced_by: string
  x: number
  y: number
}

export interface EntityEdge {
  uuid: string
  name: string
  fact: string
  label: string
  source_node_uuid: string
  target_node_uuid: string
  episodes: string[]
  group_id: string
  fact_embedding: null
  valid_at: string
  invalid_at: string | null
  created_at: string
  expired_at: string | null
  reference_time: string
  attributes: Record<string, never>
}

export interface Question {
  id: string
  prompt: string
  edgeUuids: string[]
}

export const episodes: Episode[] = [
  {
    uuid: id.epFounding,
    name: 'Founding note',
    content:
      'Maya Chen starts Halden Goods, a Portland kitchen company. Maya is CEO. The first product is the Kettle No. 1 at $89. Orders over $50 ship free.',
    source: 'text',
    source_description: 'Internal founding note',
    group_id: GROUP_ID,
    valid_at: at.foundingValid,
    created_at: at.foundingCreated,
    entity_edges: [id.founded, id.ceoMaya, id.sellsK1, id.price89, id.shipFree],
    episode_metadata: null,
    focusEdge: id.price89,
  },
  {
    uuid: id.epMay,
    name: 'May price memo',
    content: 'The Kettle No. 1 now costs $110. The $89 price is no longer in effect.',
    source: 'text',
    source_description: 'Pricing memo',
    group_id: GROUP_ID,
    valid_at: at.mayValid,
    created_at: at.mayCreated,
    entity_edges: [id.price110],
    episode_metadata: null,
    focusEdge: id.price110,
  },
  {
    uuid: id.epLead,
    name: 'August leadership note',
    content: 'Maya Chen moves from CEO to Chair. Jonah Hale is CEO of Halden Goods.',
    source: 'text',
    source_description: 'Leadership note',
    group_id: GROUP_ID,
    valid_at: at.leadValid,
    created_at: at.leadCreated,
    entity_edges: [id.chairMaya, id.ceoJonah],
    episode_metadata: null,
    focusEdge: id.ceoJonah,
  },
  {
    uuid: id.epShip,
    name: 'Holiday shipping note',
    content:
      'Free shipping on orders over $50 ends on 31 December 2024. From 1 January 2025, shipping is a flat $8.',
    source: 'text',
    source_description: 'Shipping policy note',
    group_id: GROUP_ID,
    valid_at: at.shipValid,
    created_at: at.shipCreated,
    entity_edges: [id.shipFlat],
    episode_metadata: null,
    focusEdge: id.shipFree,
  },
  {
    uuid: id.epCatalog,
    name: 'Spring catalog',
    content:
      'The Kettle No. 1 is discontinued. Halden Goods now sells the Kettle No. 2 for $148.',
    source: 'text',
    source_description: 'Spring catalog',
    group_id: GROUP_ID,
    valid_at: at.catalogValid,
    created_at: at.catalogCreated,
    entity_edges: [id.sellsK2, id.price148],
    episode_metadata: null,
    focusEdge: id.sellsK1,
  },
  {
    uuid: id.epJune,
    name: 'June price note',
    content: 'The Kettle No. 2 price drops from $148 to $132.',
    source: 'text',
    source_description: 'Pricing memo',
    group_id: GROUP_ID,
    valid_at: at.juneValid,
    created_at: at.juneCreated,
    entity_edges: [id.price132],
    episode_metadata: null,
    focusEdge: id.price132,
  },
]

export const entities: EntityNode[] = [
  {
    uuid: id.maya,
    name: 'Maya Chen',
    summary: 'Founder of Halden Goods. Served as CEO, then as Chair.',
    labels: ['Entity', 'Person'],
    group_id: GROUP_ID,
    created_at: at.foundingCreated,
    introduced_by: id.epFounding,
    x: 200,
    y: 108,
  },
  {
    uuid: id.jonah,
    name: 'Jonah Hale',
    summary: 'CEO of Halden Goods from August 2024.',
    labels: ['Entity', 'Person'],
    group_id: GROUP_ID,
    created_at: at.leadCreated,
    introduced_by: id.epLead,
    x: 800,
    y: 108,
  },
  {
    uuid: id.halden,
    name: 'Halden Goods',
    summary: 'A fictional Portland kitchen company.',
    labels: ['Entity', 'Organization'],
    group_id: GROUP_ID,
    created_at: at.foundingCreated,
    introduced_by: id.epFounding,
    x: 500,
    y: 292,
  },
  {
    uuid: id.kettle1,
    name: 'Kettle No. 1',
    summary: 'First kettle. Priced at $89, then $110, then discontinued.',
    labels: ['Entity', 'Product'],
    group_id: GROUP_ID,
    created_at: at.foundingCreated,
    introduced_by: id.epFounding,
    x: 118,
    y: 508,
  },
  {
    uuid: id.shipping,
    name: 'Shipping',
    summary: 'Free over $50 through 2024, then a flat $8.',
    labels: ['Entity', 'Policy'],
    group_id: GROUP_ID,
    created_at: at.foundingCreated,
    introduced_by: id.epFounding,
    x: 500,
    y: 532,
  },
  {
    uuid: id.kettle2,
    name: 'Kettle No. 2',
    summary: 'Second kettle. Launched at $148, then $132.',
    labels: ['Entity', 'Product'],
    group_id: GROUP_ID,
    created_at: at.catalogCreated,
    introduced_by: id.epCatalog,
    x: 840,
    y: 500,
  },
]

export const edges: EntityEdge[] = [
  {
    uuid: id.founded,
    name: 'FOUNDED',
    fact: 'Maya Chen founded Halden Goods.',
    label: 'Founded',
    source_node_uuid: id.maya,
    target_node_uuid: id.halden,
    episodes: [id.epFounding],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.foundingValid,
    invalid_at: null,
    created_at: at.foundingCreated,
    expired_at: null,
    reference_time: at.foundingValid,
    attributes: {},
  },
  {
    uuid: id.ceoMaya,
    name: 'HOLDS_ROLE',
    fact: 'Maya Chen is CEO of Halden Goods.',
    label: 'CEO',
    source_node_uuid: id.maya,
    target_node_uuid: id.halden,
    episodes: [id.epFounding],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.foundingValid,
    invalid_at: at.leadValid,
    created_at: at.foundingCreated,
    expired_at: at.leadCreated,
    reference_time: at.foundingValid,
    attributes: {},
  },
  {
    uuid: id.chairMaya,
    name: 'HOLDS_ROLE',
    fact: 'Maya Chen is Chair of Halden Goods.',
    label: 'Chair',
    source_node_uuid: id.maya,
    target_node_uuid: id.halden,
    episodes: [id.epLead],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.leadValid,
    invalid_at: null,
    created_at: at.leadCreated,
    expired_at: null,
    reference_time: at.leadValid,
    attributes: {},
  },
  {
    uuid: id.ceoJonah,
    name: 'HOLDS_ROLE',
    fact: 'Jonah Hale is CEO of Halden Goods.',
    label: 'CEO',
    source_node_uuid: id.jonah,
    target_node_uuid: id.halden,
    episodes: [id.epLead],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.leadValid,
    invalid_at: null,
    created_at: at.leadCreated,
    expired_at: null,
    reference_time: at.leadValid,
    attributes: {},
  },
  {
    uuid: id.sellsK1,
    name: 'SELLS',
    fact: 'Halden Goods sells the Kettle No. 1.',
    label: 'Sells',
    source_node_uuid: id.halden,
    target_node_uuid: id.kettle1,
    episodes: [id.epFounding],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.foundingValid,
    invalid_at: at.catalogValid,
    created_at: at.foundingCreated,
    expired_at: at.catalogCreated,
    reference_time: at.foundingValid,
    attributes: {},
  },
  {
    uuid: id.price89,
    name: 'LISTS_PRICE',
    fact: 'The Kettle No. 1 costs $89.',
    label: '$89',
    source_node_uuid: id.halden,
    target_node_uuid: id.kettle1,
    episodes: [id.epFounding],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.foundingValid,
    invalid_at: at.mayValid,
    created_at: at.foundingCreated,
    expired_at: at.mayCreated,
    reference_time: at.foundingValid,
    attributes: {},
  },
  {
    uuid: id.price110,
    name: 'LISTS_PRICE',
    fact: 'The Kettle No. 1 costs $110.',
    label: '$110',
    source_node_uuid: id.halden,
    target_node_uuid: id.kettle1,
    episodes: [id.epMay],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.mayValid,
    invalid_at: at.catalogValid,
    created_at: at.mayCreated,
    expired_at: at.catalogCreated,
    reference_time: at.mayValid,
    attributes: {},
  },
  {
    uuid: id.sellsK2,
    name: 'SELLS',
    fact: 'Halden Goods sells the Kettle No. 2.',
    label: 'Sells',
    source_node_uuid: id.halden,
    target_node_uuid: id.kettle2,
    episodes: [id.epCatalog],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.catalogValid,
    invalid_at: null,
    created_at: at.catalogCreated,
    expired_at: null,
    reference_time: at.catalogValid,
    attributes: {},
  },
  {
    uuid: id.price148,
    name: 'LISTS_PRICE',
    fact: 'The Kettle No. 2 costs $148.',
    label: '$148',
    source_node_uuid: id.halden,
    target_node_uuid: id.kettle2,
    episodes: [id.epCatalog],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.catalogValid,
    invalid_at: at.juneValid,
    created_at: at.catalogCreated,
    expired_at: at.juneCreated,
    reference_time: at.catalogValid,
    attributes: {},
  },
  {
    uuid: id.price132,
    name: 'LISTS_PRICE',
    fact: 'The Kettle No. 2 costs $132.',
    label: '$132',
    source_node_uuid: id.halden,
    target_node_uuid: id.kettle2,
    episodes: [id.epJune],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.juneValid,
    invalid_at: null,
    created_at: at.juneCreated,
    expired_at: null,
    reference_time: at.juneValid,
    attributes: {},
  },
  {
    uuid: id.shipFree,
    name: 'OFFERS',
    fact: 'Orders over $50 ship free.',
    label: 'Free',
    source_node_uuid: id.halden,
    target_node_uuid: id.shipping,
    episodes: [id.epFounding],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.foundingValid,
    invalid_at: at.shipEnd,
    created_at: at.foundingCreated,
    expired_at: at.shipCreated,
    reference_time: at.foundingValid,
    attributes: {},
  },
  {
    uuid: id.shipFlat,
    name: 'OFFERS',
    fact: 'Shipping is a flat $8.',
    label: '$8',
    source_node_uuid: id.halden,
    target_node_uuid: id.shipping,
    episodes: [id.epShip],
    group_id: GROUP_ID,
    fact_embedding: null,
    valid_at: at.shipEnd,
    invalid_at: null,
    created_at: at.shipCreated,
    expired_at: null,
    reference_time: at.shipValid,
    attributes: {},
  },
]

export const questions: Question[] = [
  {
    id: 'kettle1',
    prompt: 'What does the Kettle No. 1 cost?',
    edgeUuids: [id.price89, id.price110],
  },
  {
    id: 'ceo',
    prompt: 'Who is CEO?',
    edgeUuids: [id.ceoMaya, id.ceoJonah],
  },
  {
    id: 'shipping',
    prompt: 'What is the shipping policy?',
    edgeUuids: [id.shipFree, id.shipFlat],
  },
  {
    id: 'sells',
    prompt: 'Which kettles does Halden sell?',
    edgeUuids: [id.sellsK1, id.sellsK2],
  },
]

export const DEFAULT_QUESTION_ID = 'kettle1'

export function findEpisode(uuid: string): Episode | undefined {
  return episodes.find((episode) => episode.uuid === uuid)
}

export function findEdge(uuid: string): EntityEdge | undefined {
  return edges.find((edge) => edge.uuid === uuid)
}

export function findEntity(uuid: string): EntityNode | undefined {
  return entities.find((entity) => entity.uuid === uuid)
}
