import { describe, it, expect, vi } from 'vitest'
import { batchify } from '../src/index'

describe('batchify', () => {
  it('returns empty array for empty input', async () => {
    const handler = vi.fn().mockResolvedValue([])
    const result = await batchify([], { handler })
    expect(result).toEqual([])
    expect(handler).not.toHaveBeenCalled()
  })

  it('processes all items and returns results in order', async () => {
    const items = [1, 2, 3, 4, 5]
    const result = await batchify(items, {
      batchSize: 2,
      handler: async (batch) => batch.map((n) => n * 2),
    })
    expect(result).toEqual([2, 4, 6, 8, 10])
  })

  it('splits into correct batch sizes', async () => {
    const batches: number[][] = []
    await batchify([1, 2, 3, 4, 5], {
      batchSize: 2,
      handler: async (batch) => {
        batches.push(batch)
        return batch
      },
    })
    expect(batches).toEqual([[1, 2], [3, 4], [5]])
  })

  it('respects concurrency limit', async () => {
    let active = 0
    let maxActive = 0

    await batchify([1, 2, 3, 4, 5, 6], {
      batchSize: 1,
      concurrency: 2,
      handler: async (batch) => {
        active++
        maxActive = Math.max(maxActive, active)
        await new Promise((r) => setTimeout(r, 10))
        active--
        return batch
      },
    })

    expect(maxActive).toBeLessThanOrEqual(2)
  })

  it('calls onBatch with batch and index', async () => {
    const calls: [number[], number][] = []

    await batchify([1, 2, 3, 4], {
      batchSize: 2,
      handler: async (batch) => batch,
      onBatch: (batch, index) => calls.push([batch, index]),
    })

    expect(calls).toEqual([[[1, 2], 0], [[3, 4], 1]])
  })

  it('handles a single item', async () => {
    const result = await batchify([42], {
      handler: async (batch) => batch.map((n) => n + 1),
    })
    expect(result).toEqual([43])
  })

  it('works when batchSize is larger than items length', async () => {
    const result = await batchify([1, 2, 3], {
      batchSize: 100,
      handler: async (batch) => batch,
    })
    expect(result).toEqual([1, 2, 3])
  })
})
