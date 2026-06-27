export interface BatchifyOptions<T, R> {
  batchSize?: number
  concurrency?: number
  handler: (batch: T[]) => Promise<R[]>
  onBatch?: (batch: T[], index: number) => void
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

export async function batchify<T, R>(
  items: T[],
  options: BatchifyOptions<T, R>
): Promise<R[]> {
  const { batchSize = 10, concurrency = 1, handler, onBatch } = options

  if (items.length === 0) return []
  if (batchSize < 1) throw new RangeError('batchSize must be at least 1')
  if (concurrency < 1) throw new RangeError('concurrency must be at least 1')

  const batches = chunk(items, batchSize)
  const results: R[][] = new Array(batches.length)

  let index = 0

  async function worker() {
    while (index < batches.length) {
      const current = index++
      const batch = batches[current]
      onBatch?.(batch, current)
      results[current] = await handler(batch)
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, batches.length) }, worker)
  await Promise.all(workers)

  return results.flat()
}
